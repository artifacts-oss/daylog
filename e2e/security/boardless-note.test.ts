import { beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, ATTACKER } from './config';
import { ACTIONS, Client } from './lib/client';
import { db } from './lib/db';
import { AttachmentResult, PDF_DATA_URL, PNG_DATA_URL, SECRET_TEXT, createBoard, createNote, noteParams, signIn } from './lib/fixtures';

// Note.boardsId is nullable. `where: { id: note.boardsId ?? undefined, userId }` dropped the id
// filter, so anyone owning any board counted as owner of every board-less note.
describe('notes without a board', () => {
  let attacker: Client;
  let ownBoardId: number;
  let ownNoteId: number;
  let orphanId: number;

  beforeAll(async () => {
    const victim = await signIn(ADMIN);
    attacker = await signIn(ATTACKER);
    ownBoardId = await createBoard(attacker, { title: 'Mallory board' });
    ownNoteId = await createNote(attacker, ownBoardId, 'Mallory note', 'x');

    const victimBoard = await createBoard(victim, { title: 'Victim board' });
    const victimNote = await createNote(victim, victimBoard, 'Victim note', 'x');
    await victim.action(ACTIONS.saveNoteImage, [{ noteId: victimNote, imageUrl: PNG_DATA_URL }], noteParams(victimBoard, victimNote));
    const { imageUrl } = await db.note.findUniqueOrThrow({ where: { id: victimNote } });

    const orphan = await db.note.create({ data: { title: 'orphan', content: SECRET_TEXT } });
    orphanId = orphan.id;
    await db.picture.create({ data: { notesId: orphanId, imageUrl: imageUrl ?? '' } });
    await db.attachment.create({
      data: { notesId: orphanId, fileUrl: imageUrl ?? '', fileName: 'victim.pdf', mimeType: 'application/pdf', size: 1 },
    });
  });

  it('getPictures returns nothing', async () => {
    const res = await attacker.action<unknown[]>(ACTIONS.getPictures, [orphanId], noteParams(ownBoardId, ownNoteId));
    expect(res.value).toEqual([]);
  });

  it('getAttachments returns nothing', async () => {
    const res = await attacker.action<unknown[]>(ACTIONS.getAttachments, [orphanId], noteParams(ownBoardId, ownNoteId));
    expect(res.value).toEqual([]);
  });

  it('saveAttachment is denied', async () => {
    const res = await attacker.action<AttachmentResult>(
      ACTIONS.saveAttachment,
      [{ noteId: orphanId, fileName: 'a.pdf', fileDataUrl: PDF_DATA_URL }],
      noteParams(ownBoardId, ownNoteId),
    );
    expect(res.value).toEqual({ success: false, error: 'Note not found' });
  });

  it('note saveImage is denied', async () => {
    const res = await attacker.action<{ error?: string }>(ACTIONS.saveNoteImage, [{ noteId: orphanId, imageUrl: PNG_DATA_URL }], noteParams(ownBoardId, ownNoteId));
    expect(res.value).toEqual({ error: 'unauthorized' });
  });

  it('leaves the note untouched', async () => {
    const note = await db.note.findUniqueOrThrow({ where: { id: orphanId } });
    expect(note.imageUrl).toBeNull();
    expect(await db.attachment.count({ where: { notesId: orphanId, fileName: 'a.pdf' } })).toBe(0);
  });
});
