import JSZip from 'jszip';
import { beforeAll, describe, expect, it } from 'vitest';
import { ATTACKER } from './config';
import { ACTIONS, Client } from './lib/client';
import { db } from './lib/db';
import { PNG_DATA_URL, SENTINEL_TEXT, createBoard, createNote, createSentinel, noteParams, signIn } from './lib/fixtures';

// The backup read every non-URL, non-S3 image reference with fs.readFileSync; a row pointing
// outside STORAGE_PATH (legacy mass-assignment data) leaked that file into the zip.
describe('backup export', () => {
  let user: Client;
  let zip: JSZip;

  beforeAll(async () => {
    user = await signIn(ATTACKER);
    const boardId = await createBoard(user, { title: 'Backup board' });
    const noteId = await createNote(user, boardId, 'Backup note', 'x');
    await user.action(ACTIONS.saveNoteImage, [{ noteId, imageUrl: PNG_DATA_URL }], noteParams(boardId, noteId));
    await db.board.update({ where: { id: boardId }, data: { imageUrl: createSentinel('backup.txt') } });

    const res = await user.get('/api/v1/backup');
    expect(res.status).toBe(200);
    zip = await JSZip.loadAsync(res.body);
  });

  it('does not include files outside STORAGE_PATH', async () => {
    const files = Object.values(zip.files).filter((f) => !f.dir);
    const contents = await Promise.all(files.map((f) => f.async('string')));
    expect(contents.some((c) => c.includes(SENTINEL_TEXT))).toBe(false);
  });

  it('still includes images stored in STORAGE_PATH', () => {
    expect(Object.keys(zip.files).some((name) => /^images\/notes\/\d+\/cover\.png$/.test(name))).toBe(true);
  });
});
