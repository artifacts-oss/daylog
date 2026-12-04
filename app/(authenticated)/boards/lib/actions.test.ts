import { Board, Prisma, User } from '@/prisma/generated/client';
import { prismaMock } from '@/prisma/singleton';
import { removeFile } from '@/utils/storage';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createBoard,
  deleteBoard,
  deleteImage,
  getBoard,
  getBoards,
  getBoardsCount,
  renameBoard,
  saveImage,
  setUserBoardsSort,
  updateBoard,
} from './actions';
import getSorting from '@/utils/sorting';

// Mock S3 environment variables for tests
process.env.S3_ENDPOINT = 'https://mock-s3-endpoint';
process.env.S3_REGION = 'mock-region';
process.env.S3_ACCESS_KEY_ID = 'mock-access-key-id';
process.env.S3_SECRET_ACCESS_KEY = 'mock-secret-access-key';
process.env.S3_BUCKET = 'mock-bucket';

const mocks = vi.hoisted(() => ({
  getCurrentSession: vi.fn(),
  removeFile: vi.fn(),
  saveBase64File: vi.fn(),
  getSettings: vi.fn(() => ({
    mfa: false,
    allowReg: false,
    allowUnsplash: false,
    enableS3: false,
  })),
  uploadFileS3: vi.fn(),
  revalidatePath: vi.fn(),
  getCurrentSessionKey: vi.fn(),
}));

vi.mock('@/app/(authenticated)/lib/encryptionKey', () => ({
  getCurrentSessionKey: mocks.getCurrentSessionKey,
}));

vi.mock('next/cache', () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock('@/app/api/v1/storage/lib/s3Storage', () => ({
  uploadFileS3: mocks.uploadFileS3,
}));

vi.mock('@/app/(authenticated)/admin/lib/actions', () => ({
  getSettings: mocks.getSettings,
}));

vi.mock('@/app/login/lib/actions', () => ({
  getCurrentSession: mocks.getCurrentSession,
}));

vi.mock('@/utils/storage', () => ({
  removeFile: mocks.removeFile,
  saveBase64File: mocks.saveBase64File,
  generateFileFromBase64: vi.fn().mockReturnValue({
    fileName: 'mocked.jpg',
    buffer: Buffer.from('mocked'),
    ext: 'jpg',
    contentLength: 6,
  }),
}));

describe('Board Actions', () => {
  const user: Partial<User> = { id: 1 };
  const board: Partial<Board> = { id: 1, title: 'Test Board', userId: user.id };

  beforeEach(() => {
    mocks.getCurrentSession.mockResolvedValue({ user });
  });

  it('should create a board', async () => {
    prismaMock.board.create.mockResolvedValue({ id: 1 } as Board);
    const newBoard = { title: 'Test Board' };
    const result = await createBoard(newBoard as Prisma.BoardCreateInput);
    expect(result).toBe(1);
    expect(prismaMock.board.create).toHaveBeenCalledWith({
      data: { title: 'Test Board', user: { connect: { id: user.id } } },
      select: { id: true },
    });
  });

  it('should update a board', async () => {
    prismaMock.board.update.mockResolvedValue(board as Board);
    const result = await updateBoard(board as Board);
    expect(result).toEqual(board);
    expect(prismaMock.board.update).toHaveBeenCalledWith({
      where: { id: board.id, userId: user.id },
      data: { title: board.title },
    });
  });

  it('should not let the client set imageUrl or userId on create/update', async () => {
    prismaMock.board.create.mockResolvedValue({ id: 1 } as Board);
    prismaMock.board.update.mockResolvedValue(board as Board);

    await createBoard({ title: 'T', imageUrl: '/etc/passwd' } as Prisma.BoardCreateInput);
    await updateBoard({ ...board, imageUrl: '/etc/passwd', userId: 2 } as Board);

    const created = prismaMock.board.create.mock.calls[0][0].data;
    const updated = prismaMock.board.update.mock.calls[0][0].data;
    expect(created).not.toHaveProperty('imageUrl');
    expect(updated).not.toHaveProperty('imageUrl');
    expect(updated).not.toHaveProperty('userId');
  });

  it('should rename an owned board and reject empty titles', async () => {
    prismaMock.board.updateMany.mockResolvedValue({ count: 1 });

    expect(await renameBoard(1, '  New  ')).toBe(true);
    expect(prismaMock.board.updateMany).toHaveBeenCalledWith({
      where: { id: 1, userId: user.id },
      data: { title: 'New' },
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/boards/1/notes');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/boards');
    expect(await renameBoard(1, '   ')).toBe(false);

    mocks.revalidatePath.mockClear();
    prismaMock.board.updateMany.mockResolvedValue({ count: 0 });
    expect(await renameBoard(2, 'New')).toBe(false);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it('should not rename a board in plaintext when the encryption key is unavailable', async () => {
    mocks.getCurrentSession.mockResolvedValue({ user: { ...user, encryptionEnabled: true } });
    mocks.getCurrentSessionKey.mockResolvedValue(null);

    expect(await renameBoard(1, 'New')).toBe(false);
    expect(prismaMock.board.updateMany).not.toHaveBeenCalled();
  });

  it('should delete a board', async () => {
    prismaMock.board.findFirst.mockResolvedValue(board as Board);
    prismaMock.note.findMany.mockResolvedValue([]);
    prismaMock.share.deleteMany.mockResolvedValue({ count: 0 });
    prismaMock.board.delete.mockResolvedValue(board as Board);
    const result = await deleteBoard(board as Board);
    expect(result).toEqual(board);
    expect(prismaMock.board.delete).toHaveBeenCalledWith({
      where: { id: board.id, userId: user.id },
    });
  });

  it('should reject a board without an id before querying', async () => {
    expect(await deleteBoard({} as Board)).toBeNull();
    expect(prismaMock.board.findFirst).not.toHaveBeenCalled();
    expect(prismaMock.share.deleteMany).not.toHaveBeenCalled();
  });

  it('should not delete shares or the board when the user does not own it', async () => {
    prismaMock.board.findFirst.mockResolvedValue(null);

    expect(await deleteBoard({ id: 99 } as Board)).toBeNull();
    expect(prismaMock.board.findFirst).toHaveBeenCalledWith({
      where: { id: 99, userId: user.id },
      select: { id: true },
    });
    expect(prismaMock.share.deleteMany).not.toHaveBeenCalled();
    expect(prismaMock.board.delete).not.toHaveBeenCalled();
  });

  it('should get boards count', async () => {
    prismaMock.board.count.mockResolvedValue(1);
    const result = await getBoardsCount();
    expect(result).toBe(1);
    expect(prismaMock.board.count).toHaveBeenCalledWith({
      where: { userId: user.id },
    });
  });

  it('should set user boards sort', async () => {
    prismaMock.user.update.mockResolvedValue(user as User);
    const result = await setUserBoardsSort('created_desc');
    expect(result).toBeUndefined();
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: user.id },
      data: { sortBoardsBy: 'created_desc' },
    });
  });

  it('should get all boards', async () => {
    prismaMock.board.findMany.mockResolvedValue([board as Board]);
    const result = await getBoards('created_desc');
    expect(result).toEqual([board]);
    expect(prismaMock.board.findMany).toHaveBeenCalledWith({
      where: { userId: user.id },
      take: 10,
      skip: 0,
      orderBy: getSorting('created_desc'),
    });
  });

  it('should skip boards already loaded', async () => {
    prismaMock.board.findMany.mockResolvedValue([board as Board]);
    await getBoards('title_asc', 100, false, 100);
    expect(prismaMock.board.findMany).toHaveBeenCalledWith({
      where: { userId: user.id },
      take: 100,
      skip: 100,
      orderBy: getSorting('title_asc'),
    });
  });

  it('should get every favorite board without paginating', async () => {
    prismaMock.board.findMany.mockResolvedValue([board as Board]);
    const result = await getBoards('created_desc', 7, true);
    expect(result).toEqual([board]);
    expect(prismaMock.board.findMany).toHaveBeenCalledWith({
      where: { userId: user.id, favorite: true },
      take: undefined,
      skip: undefined,
      orderBy: getSorting('created_desc'),
    });
  });

  it('should get a board by id', async () => {
    prismaMock.board.findFirst.mockResolvedValue(board as Board);
    const result = await getBoard(board.id!);
    expect(result).toEqual(board);
    expect(prismaMock.board.findFirst).toHaveBeenCalledWith({
      where: { id: board.id, userId: user.id },
    });
  });

  it('should save an image from file', async () => {
    const imageBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA...';
    const filepath = 'path/to/image';
    mocks.saveBase64File.mockReturnValue(filepath);
    prismaMock.board.findFirst.mockResolvedValue({ imageUrl: 'storage/old.png' } as Board);
    prismaMock.board.update.mockResolvedValue(board as Board);

    const result = await saveImage({
      boardId: board.id!,
      imageUrl: imageBase64,
    });
    expect(result).toBe(imageBase64);
    expect(mocks.saveBase64File).toHaveBeenCalledWith(imageBase64);
    expect(prismaMock.board.update).toHaveBeenCalledWith({
      where: { id: board.id, userId: user.id },
      data: { imageUrl: filepath },
    });
    expect(removeFile).toHaveBeenCalledWith('storage/old.png');
  });

  it('should upload image to S3', async () => {
    const boardId = 1;
    const imageBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA';

    mocks.getSettings.mockResolvedValue({
      mfa: false,
      allowReg: false,
      allowUnsplash: false,
      enableS3: true,
    });

    prismaMock.board.findFirst.mockResolvedValue({ imageUrl: null } as Board);
    const key = await saveImage({ boardId, imageUrl: imageBase64 });

    expect(mocks.uploadFileS3).toHaveBeenCalled();
    expect(key).not.toBeNull();
  });

  it('should save an image from url', async () => {
    const fileurl = 'http://example.com/image.jpg';
    prismaMock.board.findFirst.mockResolvedValue({ imageUrl: null } as Board);
    prismaMock.board.update.mockResolvedValue(board as Board);

    const result = await saveImage({ boardId: board.id!, imageUrl: fileurl });
    expect(result).toBe(fileurl);
    expect(prismaMock.board.update).toHaveBeenCalledWith({
      where: { id: board.id, userId: user.id },
      data: { imageUrl: fileurl },
    });
  });

  it('should delete an image using the path stored on the owned board', async () => {
    const filePath = 'storage/image.png';
    mocks.removeFile.mockReturnValue(true);
    prismaMock.board.findFirst.mockResolvedValue({ imageUrl: filePath } as Board);
    prismaMock.board.update.mockResolvedValue(board as Board);

    await deleteImage(board.id!);
    expect(prismaMock.board.findFirst).toHaveBeenCalledWith({
      where: { id: board.id, userId: user.id },
      select: { imageUrl: true },
    });
    expect(removeFile).toHaveBeenCalledWith(filePath);
    expect(prismaMock.board.update).toHaveBeenCalledWith({
      where: { id: board.id, userId: user.id },
      data: { imageUrl: null },
    });
  });

  it('should keep the current cover when storage returns no file', async () => {
    mocks.removeFile.mockClear();
    mocks.getSettings.mockResolvedValue({ mfa: false, allowReg: false, allowUnsplash: false, enableS3: false });
    mocks.saveBase64File.mockReturnValue(null);
    prismaMock.board.findFirst.mockResolvedValue({ imageUrl: 'storage/current.png' } as Board);

    const result = await saveImage({ boardId: board.id!, imageUrl: 'data:image/png;base64,iVBORw0KGgo=' });

    expect(result).toBeNull();
    expect(prismaMock.board.update).not.toHaveBeenCalled();
    expect(removeFile).not.toHaveBeenCalled();
  });

  it('should ignore image actions without a valid board id', async () => {
    mocks.removeFile.mockClear();
    // Prisma drops an undefined id filter, which would match any board of the caller.
    const missingId = undefined as unknown as number;

    await deleteImage(missingId);
    expect(await saveImage({ boardId: missingId, imageUrl: 'http://example.com/a.jpg' })).toBeNull();
    expect(prismaMock.board.findFirst).not.toHaveBeenCalled();
    expect(removeFile).not.toHaveBeenCalled();
    expect(prismaMock.board.update).not.toHaveBeenCalled();
  });

  it('should not touch any file for a board the user does not own', async () => {
    mocks.removeFile.mockClear();
    prismaMock.board.findFirst.mockResolvedValue(null);

    await deleteImage(99);
    expect(await saveImage({ boardId: 99, imageUrl: 'http://example.com/a.jpg' })).toBeNull();
    expect(removeFile).not.toHaveBeenCalled();
    expect(prismaMock.board.update).not.toHaveBeenCalled();
  });
});
