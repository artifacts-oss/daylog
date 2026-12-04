import fs from 'fs';
import path from 'path';
import { beforeAll, describe, expect, it } from 'vitest';
import { ADMIN, ATTACKER, ROOT, STORAGE_PATH } from './config';
import { ACTIONS, Client } from './lib/client';
import { db } from './lib/db';
import { PNG_DATA_URL, createBoard, createSentinel, imagesPath, signIn } from './lib/fixtures';

// File paths must come from the server (DB rows), never from the client, and stay inside STORAGE_PATH.
describe('arbitrary file delete and read', () => {
  let victim: Client;
  let attacker: Client;
  let victimBoardId: number;
  let victimBoardCover: string;
  let attackerBoardId: number;
  let sentinel: string;

  beforeAll(async () => {
    victim = await signIn(ADMIN);
    attacker = await signIn(ATTACKER);
    sentinel = createSentinel('arbitrary-file.txt');

    victimBoardId = await createBoard(victim, { title: 'Victim board' });
    await victim.action(ACTIONS.saveBoardImage, [{ boardId: victimBoardId, imageUrl: PNG_DATA_URL }], { path: '/boards' });
    victimBoardCover = (await db.board.findUniqueOrThrow({ where: { id: victimBoardId } })).imageUrl ?? '';
    attackerBoardId = await createBoard(attacker, { title: 'Mallory board' });
  });

  it('board saveImage ignores a client-supplied existentFileName', async () => {
    await attacker.action(ACTIONS.saveBoardImage, [{ boardId: attackerBoardId, imageUrl: PNG_DATA_URL, existentFileName: sentinel }], {
      path: '/boards',
    });
    expect(fs.existsSync(sentinel)).toBe(true);
  });

  it('board deleteImage ignores a client-supplied file path', async () => {
    await attacker.action(ACTIONS.deleteBoardImage, [attackerBoardId, sentinel], { path: '/boards' });
    expect(fs.existsSync(sentinel)).toBe(true);
  });

  it("does not let the attacker delete the victim's board cover", async () => {
    await attacker.action(ACTIONS.deleteBoardImage, [victimBoardId], { path: '/boards' });
    const board = await db.board.findUniqueOrThrow({ where: { id: victimBoardId } });
    expect(board.imageUrl).toBe(victimBoardCover);
    expect(fs.existsSync(victimBoardCover)).toBe(true);
  });

  it.each([
    ['an absolute system path', '/etc/passwd'],
    ['a traversal out of storage', path.join(STORAGE_PATH, '..', '..', 'package.json')],
    ['an app file', path.join(ROOT, 'package.json')],
    ['a file next to storage', path.join(STORAGE_PATH, '..', 'outside', 'arbitrary-file.txt')],
  ])('/api/v1/images rejects %s', async (_label, filePath) => {
    const res = await attacker.get(imagesPath(filePath));
    expect(res.status).toBe(400);
  });

  it.each(['../package.json', 'other-tenant/file.png'])('/api/v1/storage rejects the non S3- key %s', async (key) => {
    const res = await attacker.get(`/api/v1/storage?key=${encodeURIComponent(key)}`);
    expect(res.status).toBe(400);
  });
});
