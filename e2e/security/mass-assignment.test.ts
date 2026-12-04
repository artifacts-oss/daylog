import { beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, ATTACKER } from './config';
import { ACTIONS, Client } from './lib/client';
import { db } from './lib/db';
import { PNG_DATA_URL, createBoard, createNote, imagesPath, noteParams, signIn } from './lib/fixtures';

// Clients must not set server-owned columns (imageUrl, userId, boardsId): canAccessFile
// trusts those rows, so a forged imageUrl turned into an arbitrary file read.
describe('mass assignment on board and note actions', () => {
  let victim: Client;
  let attacker: Client;
  let attackerId: number;
  let victimId: number;
  let victimBoardId: number;
  let victimNoteCover: string;
  let victimBoardCover: string;
  let attackerBoardId: number;
  let attackerNoteBoardId: number;
  let attackerNoteId: number;

  beforeAll(async () => {
    victim = await signIn(ADMIN);
    attacker = await signIn(ATTACKER);
    victimId = (await db.user.findUniqueOrThrow({ where: { email: ADMIN.email } })).id;
    attackerId = (await db.user.findUniqueOrThrow({ where: { email: ATTACKER.email } })).id;

    victimBoardId = await createBoard(victim, { title: 'Victim board' });
    const victimNoteId = await createNote(victim, victimBoardId, 'Victim note', 'private');
    await victim.action(ACTIONS.saveNoteImage, [{ noteId: victimNoteId, imageUrl: PNG_DATA_URL }], noteParams(victimBoardId, victimNoteId));
    await victim.action(ACTIONS.saveBoardImage, [{ boardId: victimBoardId, imageUrl: PNG_DATA_URL }], { path: '/boards' });
    victimNoteCover = (await db.note.findUniqueOrThrow({ where: { id: victimNoteId } })).imageUrl ?? '';
    victimBoardCover = (await db.board.findUniqueOrThrow({ where: { id: victimBoardId } })).imageUrl ?? '';
    expect(victimNoteCover).not.toBe('');
    expect(victimBoardCover).not.toBe('');

    attackerBoardId = await createBoard(attacker, { title: 'Mallory board', imageUrl: victimBoardCover });
    // Own board for the note: a successful updateBoard attack would move attackerBoardId to the victim.
    attackerNoteBoardId = await createBoard(attacker, { title: 'Mallory notes' });
    attackerNoteId = await createNote(attacker, attackerNoteBoardId, 'Mallory note', 'x');
  });

  it('createBoard ignores a client-supplied imageUrl', async () => {
    const board = await db.board.findUniqueOrThrow({ where: { id: attackerBoardId } });
    expect(board.imageUrl).toBeNull();
  });

  it('updateBoard ignores client-supplied imageUrl and userId', async () => {
    await attacker.action(
      ACTIONS.updateBoard,
      [{ id: attackerBoardId, title: 'Mallory board', description: null, favorite: false, imageUrl: victimBoardCover, userId: victimId }],
      { path: '/boards' },
    );
    const board = await db.board.findUniqueOrThrow({ where: { id: attackerBoardId } });
    expect(board.imageUrl).toBeNull();
    expect(board.userId).toBe(attackerId);
  });

  it('updateNote ignores client-supplied imageUrl and boardsId', async () => {
    await attacker.action(
      ACTIONS.updateNote,
      [{ id: attackerNoteId, title: 'Mallory note', content: 'x', favorite: false, imageUrl: victimNoteCover, boardsId: victimBoardId }],
      noteParams(attackerNoteBoardId, attackerNoteId),
    );
    const note = await db.note.findUniqueOrThrow({ where: { id: attackerNoteId } });
    expect(note.imageUrl).toBeNull();
    expect(note.boardsId).toBe(attackerNoteBoardId);
  });

  it("does not let the attacker read the victim's cover", async () => {
    const res = await attacker.get(imagesPath(victimNoteCover));
    expect(res.status).toBe(404);
  });

  it('still serves the cover to its owner', async () => {
    const res = await victim.get(imagesPath(victimNoteCover));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/webp');
  });
});
