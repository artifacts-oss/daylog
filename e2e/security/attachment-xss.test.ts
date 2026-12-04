import fs from 'fs';
import path from 'path';
import { beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, STORAGE_PATH } from './config';
import { ACTIONS, Client } from './lib/client';
import { db } from './lib/db';
import {
  AttachmentResult,
  HTML_DOC,
  PDF_DATA_URL,
  SVG_DOC,
  ShareResult,
  createBoard,
  createNote,
  dataUrl,
  imagesPath,
  noteParams,
  shareImagePath,
  signIn,
} from './lib/fixtures';

// The attachment MIME type comes from the uploader's data URL and was echoed as Content-Type
// inline on the app origin: text/html behind a ".pdf" name was a stored XSS, even via public links.
describe('attachment MIME type (stored XSS)', () => {
  let victim: Client;
  let boardId: number;
  let noteId: number;
  let publicShare: string;
  let legacyHtml: string;

  beforeAll(async () => {
    victim = await signIn(ADMIN);
    boardId = await createBoard(victim, { title: 'Attachments board' });
    noteId = await createNote(victim, boardId, 'Attachments note', 'x');
    const share = await victim.action<ShareResult>(ACTIONS.createShare, [{ entityType: 'NOTE', entityId: noteId, scope: 'PUBLIC' }], {
      path: '/shared',
    });
    publicShare = share.value.id;

    // A malicious row stored before the upload whitelist existed.
    legacyHtml = path.join(STORAGE_PATH, 'legacy-xss.html');
    fs.writeFileSync(legacyHtml, HTML_DOC);
    await db.attachment.create({
      data: { notesId: noteId, fileUrl: legacyHtml, fileName: 'legacy.pdf', mimeType: 'text/html', size: HTML_DOC.length },
    });
  });

  it.each([
    ['text/html', 'invoice.pdf', HTML_DOC],
    ['image/svg+xml', 'logo.png', SVG_DOC],
    ['application/xhtml+xml', 'notes.txt', HTML_DOC],
  ])('rejects %s disguised as %s', async (mimeType, fileName, content) => {
    const res = await victim.action<AttachmentResult>(
      ACTIONS.saveAttachment,
      [{ noteId, fileName, fileDataUrl: dataUrl(mimeType, content) }],
      noteParams(boardId, noteId),
    );
    expect(res.value).toEqual({ success: false, error: `File type "${mimeType}" is not allowed.` });
    expect(await db.attachment.count({ where: { fileName } })).toBe(0);
  });

  it('serves a legitimate PDF as application/pdf with nosniff', async () => {
    const res = await victim.action<AttachmentResult>(
      ACTIONS.saveAttachment,
      [{ noteId, fileName: 'report.pdf', fileDataUrl: PDF_DATA_URL }],
      noteParams(boardId, noteId),
    );
    expect(res.value.success).toBe(true);
    const { fileUrl } = await db.attachment.findFirstOrThrow({ where: { notesId: noteId, fileName: 'report.pdf' } });
    const file = await victim.get(imagesPath(fileUrl));
    expect(file.status).toBe(200);
    expect(file.headers.get('content-type')).toBe('application/pdf');
    expect(file.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('serves a legacy text/html row as an opaque download (/api/v1/images)', async () => {
    const res = await victim.get(imagesPath(legacyHtml));
    expect(res.headers.get('content-type')).toBe('application/octet-stream');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('serves a legacy text/html row as an opaque download (public share link)', async () => {
    const res = await new Client().get(shareImagePath(publicShare, legacyHtml));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/octet-stream');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    // Never cacheable by shared caches: the share may become protected or be deleted later.
    expect(res.headers.get('cache-control')).toBe('private, max-age=3600');
  });
});
