import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { BASE_URL, DIST_DIR, ROOT } from '../config';

// HTTP client that talks to the app the way a (malicious) browser can: plain REST
// requests plus direct server action calls, bypassing every UI-side check.

interface FlightClient {
  encodeReply(value: unknown): Promise<string | FormData>;
}

const require = createRequire(import.meta.url);
const flight = require('next/dist/compiled/react-server-dom-webpack/client.node.js') as FlightClient;

const MANIFEST = path.join(ROOT, DIST_DIR, 'dev', 'server', 'server-reference-manifest.json');

// Server actions are addressed as "<file>#<export>", e.g. "app/login/lib/actions.ts#signin".
export const ACTIONS = {
  signupInit: 'app/register/init/lib/actions.ts#signupInit',
  signup: 'app/register/lib/actions.ts#signup',
  signin: 'app/login/lib/actions.ts#signin',
  setPassword: 'app/login/reset/lib/actions.ts#setPassword',
  updatePassword: 'app/(authenticated)/profile/[userId]/lib/actions.ts#updatePassword',
  saveSettings: 'app/(authenticated)/admin/lib/actions.ts#saveSettings',
  createBoard: 'app/(authenticated)/boards/lib/actions.ts#createBoard',
  updateBoard: 'app/(authenticated)/boards/lib/actions.ts#updateBoard',
  saveBoardImage: 'app/(authenticated)/boards/lib/actions.ts#saveImage',
  deleteBoardImage: 'app/(authenticated)/boards/lib/actions.ts#deleteImage',
  createNote: 'app/(authenticated)/boards/[id]/notes/lib/actions.ts#createNote',
  updateNote: 'app/(authenticated)/boards/[id]/notes/lib/actions.ts#updateNote',
  saveNoteImage: 'app/(authenticated)/boards/[id]/notes/lib/actions.ts#saveImage',
  saveAttachment: 'app/(authenticated)/boards/[id]/notes/lib/actions.ts#saveAttachment',
  getPictures: 'app/(authenticated)/boards/[id]/notes/lib/actions.ts#getPictures',
  getAttachments: 'app/(authenticated)/boards/[id]/notes/lib/actions.ts#getAttachments',
  createShare: 'app/(authenticated)/shared/lib/actions.ts#createShare',
  updateSharePassword: 'app/(authenticated)/shared/lib/actions.ts#updateSharePassword',
  getEntityPublicShare: 'app/(authenticated)/shared/lib/actions.ts#getEntityPublicShare',
  verifySharePassword: 'app/share/[token]/lib/actions.ts#verifySharePassword',
} as const;

export type ActionKey = (typeof ACTIONS)[keyof typeof ACTIONS];

interface ActionRef {
  id: string;
  workers: string[];
}

interface ManifestFile {
  node: Record<string, { workers: Record<string, { moduleId: string | number }> }>;
}

interface ActionEntryInfo {
  id: string;
  exportedName: string;
  filename: string;
}

let actionCache = new Map<string, ActionRef>();

// The dev manifest encodes each worker's actions (id, export name, file) in its loader moduleId.
function loadActions(): Map<string, ActionRef> {
  const actions = new Map<string, ActionRef>();
  if (!fs.existsSync(MANIFEST)) return actions;
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) as ManifestFile;
  for (const [id, entry] of Object.entries(manifest.node)) {
    for (const [worker, { moduleId }] of Object.entries(entry.workers)) {
      const query = String(moduleId).split('actions=')[1]?.split('&')[0];
      if (!query) continue;
      const modules = JSON.parse(decodeURIComponent(query)) as [string, ActionEntryInfo[]][];
      for (const [, list] of modules) {
        for (const info of list) {
          if (info.id !== id) continue;
          const key = `${info.filename}#${info.exportedName}`;
          const ref = actions.get(key) ?? { id, workers: [] };
          ref.workers.push(worker);
          actions.set(key, ref);
        }
      }
    }
  }
  return actions;
}

function resolveAction(key: ActionKey): ActionRef {
  let ref = actionCache.get(key);
  if (!ref) {
    actionCache = loadActions();
    ref = actionCache.get(key);
  }
  if (!ref) {
    throw new Error(`Server action ${key} is not compiled yet: request a page that uses it first (see globalSetup warm-up).`);
  }
  return ref;
}

// "app/(authenticated)/boards/[id]/notes/page" -> "/boards/<id>/notes"
function workerToPath(worker: string, params: Record<string, string | number>): string {
  const segments = worker
    .replace(/^app\//, '')
    .replace(/\/?(page|route)$/, '')
    .split('/')
    .filter((s) => s && !/^\(.*\)$/.test(s))
    .map((s) => {
      const param = /^\[(?:\.\.\.)?(.+)\]$/.exec(s)?.[1];
      return param ? String(params[param] ?? 1) : s;
    });
  return '/' + segments.join('/');
}

// Reads the action's return value from the Flight payload without resolving client modules.
function decodeFlightValue(raw: string): unknown {
  const rows = new Map<string, string>();
  for (const line of raw.split('\n')) {
    const match = /^([0-9a-f]+):(.*)$/.exec(line);
    if (match) rows.set(match[1], match[2]);
  }
  const revive = (value: unknown): unknown => {
    if (typeof value === 'string') {
      if (value === '$undefined') return undefined;
      if (value.startsWith('$@')) return parseRow(value.slice(2));
      if (value.startsWith('$D')) return new Date(value.slice(2));
      if (value.startsWith('$$')) return value.slice(1);
      return value;
    }
    if (Array.isArray(value)) return value.map(revive);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, revive(v)]));
    }
    return value;
  };
  const parseRow = (id: string): unknown => {
    const row = rows.get(id);
    if (row === undefined) return undefined;
    try {
      return revive(JSON.parse(row));
    } catch {
      return undefined;
    }
  };
  const root = parseRow('0');
  return root && typeof root === 'object' && 'a' in root ? (root as { a: unknown }).a : root;
}

export interface HttpResponse {
  status: number;
  headers: Headers;
  body: Buffer;
  text: string;
}

export interface ActionResponse<T> {
  status: number;
  redirect: string | null;
  // Response body as received, for diagnosing unexpected answers.
  raw: string;
  value: T;
}

export interface ActionOptions {
  // Page to POST to; defaults to a page whose bundle includes the action.
  path?: string;
  // Values for dynamic segments of the default page, e.g. { id: boardId, noteId }.
  params?: Record<string, string | number>;
  // Accept a non-Flight answer (e.g. a proxy redirect) instead of throwing.
  allowNonFlight?: boolean;
}

export class Client {
  readonly cookies = new Map<string, string>();

  private cookieHeader(): string {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  }

  private absorb(res: Response): void {
    for (const cookie of res.headers.getSetCookie()) {
      const [pair] = cookie.split(';');
      const eq = pair.indexOf('=');
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      if (value === '' || /max-age=0|expires=thu, 01 jan 1970/i.test(cookie)) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }

  async get(pathname: string): Promise<HttpResponse> {
    const res = await fetch(BASE_URL + pathname, {
      redirect: 'manual',
      headers: { cookie: this.cookieHeader() },
    });
    this.absorb(res);
    const body = Buffer.from(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, body, text: body.toString('utf8') };
  }

  async action<T = unknown>(key: ActionKey, args: unknown[], options: ActionOptions = {}): Promise<ActionResponse<T>> {
    const ref = resolveAction(key);
    const worker = ref.workers.find((w) => w.endsWith('/page')) ?? ref.workers[0];
    const target = options.path ?? workerToPath(worker, options.params ?? {});
    const body = await flight.encodeReply(args);
    const headers: Record<string, string> = {
      'Next-Action': ref.id,
      Accept: 'text/x-component',
      Origin: BASE_URL,
      cookie: this.cookieHeader(),
    };
    if (typeof body === 'string') headers['Content-Type'] = 'text/plain;charset=UTF-8';
    const res = await fetch(BASE_URL + target, { method: 'POST', body, headers, redirect: 'manual' });
    this.absorb(res);
    const raw = await res.text();
    const redirect = res.headers.get('x-action-redirect');
    const isFlight = (res.headers.get('content-type') ?? '').includes('text/x-component');
    if (!isFlight && !options.allowNonFlight) {
      throw new Error(`${key} returned HTTP ${res.status} (redirect: ${redirect ?? 'none'}): ${raw.slice(0, 200)}`);
    }
    return {
      status: res.status,
      redirect,
      raw,
      value: (isFlight ? decodeFlightValue(raw) : undefined) as T,
    };
  }
}

export function formData(fields: Record<string, string>): FormData {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  return form;
}
