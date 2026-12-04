import fs from 'fs';
import path from 'path';
import { OUTSIDE_DIR, TestUser } from '../config';
import { ACTIONS, Client, formData } from './client';

export const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
export const PNG_DATA_URL = `data:image/png;base64,${PNG_BASE64}`;
export const HTML_DOC = '<html><body><script>alert(document.cookie)</script></body></html>';
export const SVG_DOC = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
export const SECRET_TEXT = 'VICTIM-SECRET-CONTENT-7f3a';
export const SENTINEL_TEXT = 'outside storage: must never be read or deleted';

export function dataUrl(mimeType: string, content: string | Buffer): string {
  return `data:${mimeType};base64,${Buffer.from(content).toString('base64')}`;
}

export const PDF_DATA_URL = dataUrl('application/pdf', '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

// A file outside STORAGE_PATH that attacks try to read or delete.
export function createSentinel(name: string): string {
  fs.mkdirSync(OUTSIDE_DIR, { recursive: true });
  const file = path.join(OUTSIDE_DIR, name);
  fs.writeFileSync(file, SENTINEL_TEXT);
  return file;
}

export async function signIn(user: TestUser): Promise<Client> {
  const client = new Client();
  await client.action(ACTIONS.signin, [undefined, formData({ email: user.email, password: user.password, callbackUrl: '/' })], {
    path: '/login',
  });
  if (!client.cookies.has('session')) throw new Error(`Sign-in failed for ${user.email}`);
  return client;
}

export async function createBoard(client: Client, fields: Record<string, unknown>): Promise<number> {
  const { value } = await client.action<number | null>(ACTIONS.createBoard, [fields], { path: '/boards' });
  if (typeof value !== 'number') throw new Error(`createBoard failed: ${JSON.stringify(value)}`);
  return value;
}

export async function createNote(client: Client, boardId: number, title: string, content: string): Promise<number> {
  const { value } = await client.action<number | null>(ACTIONS.createNote, [{ title, content }, boardId], {
    params: { id: boardId },
  });
  if (typeof value !== 'number') throw new Error(`createNote failed: ${JSON.stringify(value)}`);
  return value;
}

export function noteParams(boardId: number, noteId: number) {
  return { params: { id: boardId, noteId } };
}

export function shareImagePath(token: string, fileRef: string): string {
  return `/api/v1/share/${token}/image/${fileRef.replace(/^\//, '')}`;
}

export function imagesPath(filePath: string): string {
  return `/api/v1/images?filePath=${encodeURIComponent(filePath)}`;
}

export interface ShareResult {
  id: string;
  hasPassword: boolean;
  [key: string]: unknown;
}

export interface AttachmentResult {
  success: boolean;
  error?: string;
}
