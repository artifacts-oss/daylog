import fs from 'fs';
import path from 'path';
import { beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, STORAGE_PATH } from './config';
import { ACTIONS, Client } from './lib/client';
import { db } from './lib/db';
import { PNG_BASE64, PNG_DATA_URL, ShareResult, createBoard, createNote, noteParams, shareImagePath, signIn } from './lib/fixtures';

// The public share image route checked `resolved.startsWith(storageRoot)` without a separator,
// so a sibling directory such as "<storage>-evil/" passed the traversal guard.
describe('public share image route path guard', () => {
  let noteId: number;
  let token: string;
  let cover: string;
  let sibling: string;

  beforeAll(async () => {
    const victim = await signIn(ADMIN);
    const boardId = await createBoard(victim, { title: 'Path board' });
    noteId = await createNote(victim, boardId, 'Path note', 'x');
    await victim.action(ACTIONS.saveNoteImage, [{ noteId, imageUrl: PNG_DATA_URL }], noteParams(boardId, noteId));
    cover = (await db.note.findUniqueOrThrow({ where: { id: noteId } })).imageUrl ?? '';
    const share = await victim.action<ShareResult>(ACTIONS.createShare, [{ entityType: 'NOTE', entityId: noteId, scope: 'PUBLIC' }], {
      path: '/shared',
    });
    token = share.value.id;

    sibling = path.join(`${STORAGE_PATH}-evil`, 'secret.png');
    fs.mkdirSync(path.dirname(sibling), { recursive: true });
    fs.writeFileSync(sibling, Buffer.from(PNG_BASE64, 'base64'));
  });

  it('refuses a file in a sibling directory of STORAGE_PATH', async () => {
    await db.note.update({ where: { id: noteId }, data: { imageUrl: sibling } });
    try {
      const res = await new Client().get(shareImagePath(token, sibling));
      expect(res.status).toBe(403);
    } finally {
      await db.note.update({ where: { id: noteId }, data: { imageUrl: cover } });
    }
  });

  it('still serves files inside STORAGE_PATH', async () => {
    const res = await new Client().get(shareImagePath(token, cover));
    expect(res.status).toBe(200);
  });
});
