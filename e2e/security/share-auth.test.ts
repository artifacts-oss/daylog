import { beforeAll, describe, expect, it } from 'vitest';
import { ADMIN } from './config';
import { ACTIONS, Client } from './lib/client';
import { db } from './lib/db';
import { PNG_DATA_URL, SECRET_TEXT, ShareResult, createBoard, createNote, noteParams, shareImagePath, signIn } from './lib/fixtures';

// The share_auth_<token> cookie must be an unforgeable proof of the current share password.
describe('password-protected share access', () => {
  let victim: Client;
  let token: string;
  let noteCover: string;
  let boardShare: string;
  let boardCover: string;
  let created: ShareResult;

  beforeAll(async () => {
    victim = await signIn(ADMIN);
    const boardId = await createBoard(victim, { title: 'Shared board' });
    const noteId = await createNote(victim, boardId, 'Shared note', SECRET_TEXT);
    await victim.action(ACTIONS.saveNoteImage, [{ noteId, imageUrl: PNG_DATA_URL }], noteParams(boardId, noteId));
    await victim.action(ACTIONS.saveBoardImage, [{ boardId, imageUrl: PNG_DATA_URL }], { path: '/boards' });
    noteCover = (await db.note.findUniqueOrThrow({ where: { id: noteId } })).imageUrl ?? '';
    boardCover = (await db.board.findUniqueOrThrow({ where: { id: boardId } })).imageUrl ?? '';

    const share = await victim.action<ShareResult>(
      ACTIONS.createShare,
      [{ entityType: 'NOTE', entityId: noteId, password: 'Sh4re-pass', scope: 'PUBLIC' }],
      { path: '/shared' },
    );
    created = share.value;
    token = created.id;
    const other = await victim.action<ShareResult>(
      ACTIONS.createShare,
      [{ entityType: 'BOARD', entityId: boardId, password: 'Other-pass1', scope: 'PUBLIC' }],
      { path: '/shared' },
    );
    boardShare = other.value.id;
  });

  it('createShare does not return the password hash', () => {
    expect(created.hasPassword).toBe(true);
    expect(created).not.toHaveProperty('password');
  });

  it('shows the password prompt without the content when there is no cookie', async () => {
    const page = await new Client().get(`/share/${token}`);
    expect(page.status).toBe(200);
    expect(page.text).not.toContain(SECRET_TEXT);
  });

  it("rejects a forged 'authorized' cookie", async () => {
    const forger = new Client();
    forger.cookies.set(`share_auth_${token}`, 'authorized');
    expect((await forger.get(`/share/${token}`)).text).not.toContain(SECRET_TEXT);
    expect((await forger.get(shareImagePath(token, noteCover))).status).toBe(403);
  });

  describe('after entering the password', () => {
    const visitor = new Client();
    let issued: string | undefined;

    beforeAll(async () => {
      await visitor.get(`/share/${token}`);
      await visitor.action(ACTIONS.verifySharePassword, [token, 'wrong'], { path: `/share/${token}` });
      expect(visitor.cookies.has(`share_auth_${token}`)).toBe(false);
      await visitor.action(ACTIONS.verifySharePassword, [token, 'Sh4re-pass'], { path: `/share/${token}` });
      issued = visitor.cookies.get(`share_auth_${token}`);
    });

    it('issues an HMAC cookie', () => {
      expect(issued).toMatch(/^[0-9a-f]{64}$/);
    });

    it('shows the content and serves its images, without public caching', async () => {
      expect((await visitor.get(`/share/${token}`)).text).toContain(SECRET_TEXT);
      const image = await visitor.get(shareImagePath(token, noteCover));
      expect(image.status).toBe(200);
      expect(image.headers.get('cache-control')).toBe('private, no-store');
    });

    it('does not accept the cookie on a different share', async () => {
      const replay = new Client();
      replay.cookies.set(`share_auth_${boardShare}`, issued ?? '');
      expect((await replay.get(shareImagePath(boardShare, boardCover))).status).toBe(403);
    });

    it('revokes the cookie when the owner changes the password', async () => {
      await victim.action(ACTIONS.updateSharePassword, [token, 'N3w-pass!'], { path: '/shared' });
      expect((await visitor.get(shareImagePath(token, noteCover))).status).toBe(403);
    });
  });
});
