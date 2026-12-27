import { prisma } from '@/prisma/client';
import { Board, Note, Picture, Share } from '@/prisma/generated/client';
import { prismaMock } from '@/prisma/singleton';
import { removeFile, saveBase64File } from '@/utils/storage';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createNote,
  deleteImage,
  deleteNote,
  deletePicture,
  getNote,
  getNotes,
  getNotesCount,
  getPictures,
  moveNote,
  renameNote,
  saveAttachment,
  saveImage,
  savePicture,
  updateNote,
} from './actions';
import getSorting from '@/utils/sorting';

// Mock S3 environment variables for tests
process.env.S3_ENDPOINT = 'https://mock-s3-endpoint';
process.env.S3_REGION = 'mock-region';
process.env.S3_ACCESS_KEY_ID = 'mock-access-key-id';
process.env.S3_SECRET_ACCESS_KEY = 'mock-secret-access-key';
process.env.S3_BUCKET = 'mock-bucket';

const mocks = vi.hoisted(() => ({
  removeFile: vi.fn(),
  saveBase64File: vi.fn(),
  getCurrentSession: vi.fn(),
  getSettings: vi.fn(() => ({
    mfa: false,
    allowReg: false,
    allowUnsplash: false,
    enableS3: false,
  })),
  uploadFileS3: vi.fn(),
  existsSync: vi.fn(),
  revalidatePath: vi.fn(),
  getCurrentSessionKey: vi.fn(),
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

vi.mock('@/app/(authenticated)/lib/encryptionKey', () => ({
  getCurrentSessionKey: mocks.getCurrentSessionKey,
}));

vi.mock('next/cache', () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock('fs', () => {
  return {
    __esModule: true,
    default: {
      existsSync: mocks.existsSync,
    },
  };
});

describe('Note Actions', () => {
  let user: { id: number };

  beforeEach(() => {
    user = { id: 1 };
    vi.clearAllMocks();
    mocks.getCurrentSession.mockResolvedValue({ user });
  });

  it('should create a note', async () => {
    const data = { title: 'Test Note', content: 'Test Content' };
    const boardId = 1;
    const noteId = 1;

    prismaMock.note.create.mockResolvedValue({ id: noteId } as Note);

    const result = await createNote(data, boardId);

    expect(result).toBe(noteId);
    expect(prisma.note.create).toHaveBeenCalledWith({
      data: {
        title: data.title,
        content: data.content,
        boards: { connect: { id: boardId, userId: user.id } },
      },
    });
  });

  it('should update a note', async () => {
    const note: Partial<Note> = {
      id: 1,
      title: 'Updated Note',
      content: 'Updated Content',
    };

    prismaMock.note.findFirst.mockResolvedValue({ id: 1 } as Note);
    prismaMock.note.findUnique.mockResolvedValue(note as Note);
    prismaMock.note.update.mockResolvedValue(note as Note);

    const result = await updateNote(note as Note);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, ...updatedNote } = note;
    expect(result).toEqual(note);
    expect(prisma.note.update).toHaveBeenCalledWith({
      where: { id: note.id },
      data: { ...updatedNote },
    });
  });

  it('should not let the client set imageUrl or boardsId on update', async () => {
    prismaMock.note.findFirst.mockResolvedValue({ id: 1 } as Note);
    prismaMock.note.findUnique.mockResolvedValue({ id: 1 } as Note);
    prismaMock.note.update.mockResolvedValue({ id: 1 } as Note);

    await updateNote({ id: 1, title: 'T', imageUrl: '/etc/passwd', boardsId: 9 } as Note);

    const data = prismaMock.note.update.mock.calls[0][0].data;
    expect(data).not.toHaveProperty('imageUrl');
    expect(data).not.toHaveProperty('boardsId');
  });

  it('should revalidate notes routes on update', async () => {
    const note: Partial<Note> = {
      id: 1,
      title: 'Updated Note',
      content: 'Updated Content',
      boardsId: 1,
    };

    prismaMock.note.findFirst.mockResolvedValue({ id: 1 } as Note);
    prismaMock.note.findUnique.mockResolvedValue(note as Note);
    prismaMock.note.update.mockResolvedValue(note as Note);

    await updateNote(note as Note);

    expect(mocks.revalidatePath).toHaveBeenCalledWith(
      `/boards/${note.boardsId}/notes`,
    );
  });

  it('should move a note to another board owned by the user', async () => {
    prismaMock.note.findFirst.mockResolvedValue({ id: 1, boardsId: 1 } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 2 } as Board);

    expect(await moveNote(1, 2)).toBe(true);
    expect(prisma.note.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { boardsId: 2 },
    });
  });

  it('should not move a note to a board the user does not own', async () => {
    prismaMock.note.findFirst.mockResolvedValue({ id: 1, boardsId: 1 } as Note);
    prismaMock.board.findFirst.mockResolvedValue(null);

    expect(await moveNote(1, 99)).toBe(false);
    expect(prisma.note.update).not.toHaveBeenCalled();
  });

  it('should rename an owned note and reject empty titles', async () => {
    prismaMock.note.findFirst.mockResolvedValue({ id: 1, boardsId: 1 } as Note);

    expect(await renameNote(1, '  New  ')).toBe(true);
    expect(prisma.note.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { title: 'New' },
    });
    expect(await renameNote(1, '   ')).toBe(false);
  });

  it('should not rename a note in plaintext when the encryption key is unavailable', async () => {
    mocks.getCurrentSession.mockResolvedValue({ user: { ...user, encryptionEnabled: true } });
    mocks.getCurrentSessionKey.mockResolvedValue(null);
    prismaMock.note.findFirst.mockResolvedValue({ id: 1, boardsId: 1 } as Note);

    expect(await renameNote(1, 'New')).toBe(false);
    expect(prisma.note.update).not.toHaveBeenCalled();
  });

  it('should not rename a note the user does not own', async () => {
    prismaMock.note.findFirst.mockResolvedValue(null);

    expect(await renameNote(1, 'New')).toBe(false);
    expect(prisma.note.update).not.toHaveBeenCalled();
  });

  it('should delete a note', async () => {
    const note: Partial<Note> = { id: 1 };

    prismaMock.note.findFirst.mockResolvedValue(note as Note);
    prismaMock.note.delete.mockResolvedValue(note as Note);

    const result = await deleteNote(note as Note);

    expect(result).toEqual(note);
    expect(prismaMock.share.deleteMany).toHaveBeenCalledWith({
      where: { entityType: 'NOTE', entityId: note.id },
    });
    expect(prisma.note.delete).toHaveBeenCalledWith({
      where: { id: note.id, boards: { userId: user.id } },
    });
  });

  it('should reject a note without an id before querying', async () => {
    expect(await deleteNote({} as Note)).toBeNull();
    expect(prismaMock.note.findFirst).not.toHaveBeenCalled();
    expect(prismaMock.share.deleteMany).not.toHaveBeenCalled();
  });

  it('should not delete shares or the note when the user does not own it', async () => {
    prismaMock.note.findFirst.mockResolvedValue(null);

    expect(await deleteNote({ id: 99 } as Note)).toBeNull();
    expect(prismaMock.note.findFirst).toHaveBeenCalledWith({
      where: { id: 99, boards: { userId: user.id } },
      select: { id: true },
    });
    expect(prismaMock.share.deleteMany).not.toHaveBeenCalled();
    expect(prismaMock.note.delete).not.toHaveBeenCalled();
  });

  it('should get notes with boards', async () => {
    const boardId = 1;
    const notes: Partial<Note>[] = [
      { id: 1, title: 'Note 1', createdAt: new Date() },
      { id: 2, title: 'Note 2', createdAt: new Date() },
    ];

    prismaMock.note.findMany.mockResolvedValue(notes as Note[]);

    const result = await getNotes('created_desc', 10, boardId);

    expect(result).toEqual(notes);
    expect(prismaMock.note.findMany).toHaveBeenCalledWith({
      where: { boards: { id: boardId, userId: user.id } },
      include: { boards: true },
      orderBy: getSorting('created_desc'),
      take: 10,
    });
  });

  it('should get a note', async () => {
    const noteId = 1;
    const note: Partial<Note> = { id: noteId, title: 'Note 1' };

    prismaMock.note.findFirst.mockResolvedValue(note as Note);

    const result = await getNote(noteId);

    expect(result).toEqual(note);
    expect(prisma.note.findFirst).toHaveBeenCalledWith({
      where: { id: noteId, boards: { userId: user.id } },
    });
  });

  it('returns null from getNote when unauthenticated or noteId is not an integer', async () => {
    mocks.getCurrentSession.mockResolvedValue({ user: null });
    expect(await getNote(1)).toBeNull();

    mocks.getCurrentSession.mockResolvedValue({ user });
    expect(await getNote(undefined as unknown as number)).toBeNull();
    expect(await getNote(1.5)).toBeNull();
    expect(prismaMock.note.findFirst).not.toHaveBeenCalled();
  });

  it('returns 0 from getNotesCount when unauthenticated', async () => {
    mocks.getCurrentSession.mockResolvedValue({ user: null });
    expect(await getNotesCount(null)).toBe(0);
    expect(prismaMock.note.count).not.toHaveBeenCalled();
  });

  it('should get notes count', async () => {
    const boardId = 1;
    const notesCount = 2;

    prismaMock.note.count.mockResolvedValue(notesCount);

    const result = await getNotesCount(boardId);

    expect(result).toBe(notesCount);
    expect(prismaMock.note.count).toHaveBeenCalledWith({
      where: { boards: { id: boardId, userId: user.id } },
    });
  });

  it('should get user notes sorted', async () => {
    const boardId = 1;
    const notes: Partial<Note>[] = [
      { id: 1, title: 'Note 1', createdAt: new Date() },
      { id: 2, title: 'Note 2', createdAt: new Date() },
    ];

    prismaMock.note.findMany.mockResolvedValue(notes as Note[]);

    const result = await getNotes('created_desc', 10, boardId);

    expect(result).toEqual(notes);
    expect(prismaMock.note.findMany).toHaveBeenCalledWith({
      where: { boards: { id: boardId, userId: user.id } },
      include: { boards: true },
      orderBy: getSorting('created_desc'),
      take: 10,
    });
  });

  it('should save an image from file', async () => {
    const noteId = 1;
    const imageBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA';
    const filepath = 'path/to/image';

    mocks.saveBase64File.mockReturnValue(filepath);
    prismaMock.note.findUnique.mockResolvedValue({ id: noteId, boardsId: 1 } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);
    prismaMock.note.update.mockResolvedValue({} as Note);

    const result = await saveImage({ noteId, imageUrl: imageBase64 });

    expect(result).toEqual({});
    expect(saveBase64File).toHaveBeenCalledWith(imageBase64);
    expect(prisma.note.update).toHaveBeenCalledWith({
      where: { id: noteId },
      data: { imageUrl: filepath },
    });
  });

  it('should not save image if is not an url or base64', async () => {
    const noteId = 1;
    const fileurl = 'bad-url-or-base64';
    const result = await saveImage({ noteId, imageUrl: fileurl });
    expect(result).toEqual({ error: 'invalidFormat' });
  });

  it('rejects saving a cover without access to the note', async () => {
    prismaMock.note.findUnique.mockResolvedValue(null);
    const result = await saveImage({ noteId: 1, imageUrl: 'http://example.com/image.jpg' });
    expect(result).toEqual({ error: 'unauthorized' });
    expect(prisma.note.update).not.toHaveBeenCalled();
  });

  it('keeps the current cover when storing the new one fails', async () => {
    mocks.saveBase64File.mockReturnValue(null);
    prismaMock.note.findUnique.mockResolvedValue({ id: 1, boardsId: 1, imageUrl: 'old.png' } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);

    const result = await saveImage({ noteId: 1, imageUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA' });

    expect(result).toEqual({ error: 'storage' });
    expect(prisma.note.update).not.toHaveBeenCalled();
    expect(removeFile).not.toHaveBeenCalled();
  });

  it('should remove the stored previous image after updating the cover', async () => {
    const noteId = 1;
    const filepath = 'http://example.com/image.jpg';
    const existentFilePath = 'path/to/existent/image.jpg';
    prismaMock.note.findUnique.mockResolvedValue({ id: noteId, boardsId: 1, imageUrl: existentFilePath } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);
    prismaMock.note.update.mockResolvedValue({} as Note);
    const result = await saveImage({ noteId, imageUrl: filepath });
    expect(result).toEqual({});
    expect(mocks.removeFile).toHaveBeenCalledWith(existentFilePath);
  });

  it('should save an image from url', async () => {
    const noteId = 1;
    const fileurl = 'http://example.com/image.jpg';

    prismaMock.note.findUnique.mockResolvedValue({ id: noteId, boardsId: 1 } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);
    prismaMock.note.update.mockResolvedValue({} as Note);

    const result = await saveImage({ noteId, imageUrl: fileurl });

    expect(result).toEqual({});
    expect(prisma.note.update).toHaveBeenCalledWith({
      where: { id: noteId },
      data: { imageUrl: fileurl },
    });
  });

  it('should upload image to S3', async () => {
    const noteId = 1;
    const imageBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA';

    mocks.getSettings.mockResolvedValue({
      mfa: false,
      allowReg: false,
      allowUnsplash: false,
      enableS3: true,
    });
    prismaMock.note.findUnique.mockResolvedValue({ id: noteId, boardsId: 1 } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);
    prismaMock.note.update.mockResolvedValue({} as Note);

    const result = await saveImage({ noteId, imageUrl: imageBase64 });

    expect(mocks.uploadFileS3).toHaveBeenCalled();
    expect(result).toEqual({});
  });

  it('should delete an image', async () => {
    const noteId = 1;
    const filePath = 'path/to/image';

    mocks.removeFile.mockReturnValue(true);
    prismaMock.note.findUnique.mockResolvedValue({ id: noteId, boardsId: 1, imageUrl: filePath } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);
    prismaMock.note.update.mockResolvedValue({} as Note);

    await deleteImage(noteId);

    expect(removeFile).toHaveBeenCalledWith(filePath);
    expect(prisma.note.update).toHaveBeenCalledWith({
      where: { id: noteId },
      data: { imageUrl: null },
    });
  });

  it('should save picture', async () => {
    const noteId = 1;
    const picture = {
      id: 1,
      notesId: noteId,
      imageUrl: 'https://example.com/image.jpg',
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Picture;

    prismaMock.note.findUnique.mockResolvedValue({ id: noteId, boardsId: 1 } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);
    prismaMock.picture.create.mockResolvedValue(picture);

    const result = await savePicture({ noteId, imageUrl: picture.imageUrl });

    expect(result).toEqual(picture.imageUrl);
    expect(prisma.picture.create).toHaveBeenCalledWith({
      data: {
        notesId: noteId,
        imageUrl: picture.imageUrl,
      },
    });
  });

  it('should delete picture', async () => {
    const noteId = 1;
    const picture = {
      id: 1,
      notesId: noteId,
      imageUrl: 'https://example.com/image.jpg',
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Picture;

    mocks.removeFile.mockReturnValue(true);
    prismaMock.note.findUnique.mockResolvedValue({ id: noteId, boardsId: 1 } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);
    prismaMock.picture.findFirst.mockResolvedValue(picture);

    await deletePicture(noteId, picture.id);

    expect(mocks.removeFile).toHaveBeenCalledWith(picture.imageUrl);
    expect(prisma.picture.delete).toHaveBeenCalledWith({
      where: { id: picture.id },
    });
  });

  it('if picture is not removed should not delete picture', async () => {
    const noteId = 1;
    const picture = {
      id: 1,
      notesId: noteId,
      imageUrl: 'https://example.com/image.jpg',
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Picture;

    mocks.removeFile.mockReturnValue(false);
    prismaMock.note.findUnique.mockResolvedValue({ id: noteId, boardsId: 1 } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);
    prismaMock.picture.findFirst.mockResolvedValue(picture);

    await deletePicture(noteId, picture.id);

    expect(mocks.removeFile).toHaveBeenCalledWith(picture.imageUrl);
    expect(prisma.picture.delete).not.toHaveBeenCalled();
  });

  it('should get pictures', async () => {
    const noteId = 1;
    const picture = {
      id: 1,
      notesId: noteId,
      imageUrl: 'https://example.com/image.jpg',
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Picture;

    prismaMock.note.findUnique.mockResolvedValue({ id: noteId, boardsId: 1 } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);
    prismaMock.picture.findMany.mockResolvedValue([picture]);

    const result = await getPictures(noteId);

    expect(result).toEqual([picture]);
    expect(prisma.picture.findMany).toHaveBeenCalledWith({
      where: { notesId: noteId },
    });
  });

  it('does not treat a board-less note as owned by any board of the user', async () => {
    prismaMock.note.findUnique.mockResolvedValue({ id: 7, boardsId: null } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);
    prismaMock.share.findFirst.mockResolvedValue(null);

    const result = await getPictures(7);

    expect(result).toEqual([]);
    expect(prisma.board.findFirst).not.toHaveBeenCalled();
    expect(prisma.picture.findMany).not.toHaveBeenCalled();
  });

  it('rejects attachments whose data URL MIME type is not whitelisted', async () => {
    prismaMock.note.findUnique.mockResolvedValue({ id: 1, boardsId: 1 } as Note);
    prismaMock.board.findFirst.mockResolvedValue({ id: 1 } as Board);
    prismaMock.share.findFirst.mockResolvedValue({ id: 's' } as Share);

    const result = await saveAttachment({
      noteId: 1,
      fileName: 'report.pdf',
      fileDataUrl: 'data:text/html;base64,PHNjcmlwdD48L3NjcmlwdD4=',
    });

    expect(result).toEqual({ success: false, error: 'File type "text/html" is not allowed.' });
    expect(mocks.saveBase64File).not.toHaveBeenCalled();
    expect(prisma.attachment.create).not.toHaveBeenCalled();
  });
});
