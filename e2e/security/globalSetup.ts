import { ChildProcess, execFileSync, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import {
  ADMIN,
  ATTACKER,
  BASE_URL,
  DATABASE_URL,
  DIST_DIR,
  PORT,
  ROOT,
  SERVER_LOG,
  SETUP_TOKEN,
  STORAGE_PATH,
  WORK_DIR,
  assertDisposableDatabase,
} from './config';
import { ACTIONS, Client, formData } from './lib/client';
import { signIn } from './lib/fixtures';

// Boots an isolated app instance: fresh database, temp STORAGE_PATH, its own dev server.

const READY_TIMEOUT_MS = 180_000;

function serverEnv(): NodeJS.ProcessEnv {
  // Vitest's NODE_ENV=test / VITEST* must not leak into Next.
  const inherited = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('VITEST')));
  return {
    ...inherited,
    NODE_ENV: 'development',
    DATABASE_URL,
    STORAGE_PATH,
    NEXT_DIST_DIR: DIST_DIR,
    INTERNAL_APP_URL: BASE_URL,
    NEXT_PUBLIC_APP_URL: BASE_URL,
    REDIS_URL: process.env.REDIS_URL ?? 'redis://localhost:6379',
    // /api/v1/storage checks the bucket is configured before validating the key.
    S3_BUCKET: 'security-e2e-unused',
    SETUP_TOKEN,
    // The admin is created through signupInit below, never from the environment.
    ADMIN_EMAIL: '',
    ADMIN_PASSWORD: '',
    NEXT_TELEMETRY_DISABLED: '1',
  };
}

async function isUp(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/api/v1/auth/admin`);
    return res.ok;
  } catch {
    return false;
  }
}

function startServer(): ChildProcess {
  const log = fs.openSync(SERVER_LOG, 'a');
  const nextBin = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
  return spawn(process.execPath, [nextBin, 'dev', '--webpack', '-p', String(PORT)], {
    cwd: ROOT,
    env: serverEnv(),
    stdio: ['ignore', log, log],
    detached: true,
  });
}

// Resolves when the server answers; resolves false if the process exits first.
async function waitForServer(child: ChildProcess): Promise<boolean> {
  let exited = false;
  child.once('exit', () => (exited = true));
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (exited) return false;
    if (await isUp()) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server not ready after ${READY_TIMEOUT_MS / 1000}s, see ${SERVER_LOG}`);
}

function waitForExit(child: ChildProcess, timeoutMs: number): Promise<boolean> {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve(true);
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), timeoutMs);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve(true);
    });
  });
}

function stopServer(child: ChildProcess | null): void {
  if (!child?.pid || child.exitCode !== null) return;
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    child.kill('SIGTERM');
  }
}

async function seedUsers(): Promise<void> {
  const anonymous = new Client();
  await anonymous.get('/register/init');
  const init = await anonymous.action<{ success: boolean }>(
    ACTIONS.signupInit,
    [undefined, formData({ name: ADMIN.name, email: ADMIN.email, password: ADMIN.password, setupToken: SETUP_TOKEN })],
    { path: '/register/init' },
  );
  if (!init.value?.success) throw new Error(`Admin creation failed: ${JSON.stringify(init.value)}`);

  await anonymous.get('/login');
  const admin = await signIn(ADMIN);
  await admin.get('/admin');

  // Open registration just long enough to create the attacker account.
  await admin.action(ACTIONS.saveSettings, [undefined, formData({ settings: 'allowReg' })], { path: '/admin' });
  await anonymous.get('/register');
  const signup = await anonymous.action<{ success: boolean }>(
    ACTIONS.signup,
    [undefined, formData({ name: ATTACKER.name, email: ATTACKER.email, password: ATTACKER.password, terms: 'on' })],
    { path: '/register' },
  );
  await admin.action(ACTIONS.saveSettings, [undefined, formData({})], { path: '/admin' });
  if (!signup.value?.success) throw new Error(`Attacker sign-up failed: ${JSON.stringify(signup.value)}`);

  // Compile the pages whose bundles carry the server actions the tests call.
  for (const page of ['/', '/boards', '/boards/1/notes', '/boards/1/notes/1', '/shared', '/share/warm-up']) {
    await admin.get(page);
  }
}

function resetDatabase(): void {
  execFileSync(path.join(ROOT, 'node_modules', '.bin', 'prisma'), ['migrate', 'reset', '--force', '--skip-generate', '--skip-seed'], {
    cwd: ROOT,
    env: { ...process.env, DATABASE_URL },
    stdio: 'inherit',
  });
}

// Fresh database + server + seeded users. Returns null if the server died on the way.
async function boot(): Promise<ChildProcess | null> {
  resetDatabase();
  const server = startServer();
  try {
    if (!(await waitForServer(server))) return null;
    await seedUsers();
    return server;
  } catch (error) {
    // A dropped connection usually means the server is on its way out: let it finish exiting
    // before deciding, or a server that is merely slow to exit is treated as a real failure.
    if (await waitForExit(server, 10_000)) return null;
    stopServer(server);
    throw error;
  }
}

export default async function setup(): Promise<() => Promise<void>> {
  assertDisposableDatabase(DATABASE_URL);
  if (await isUp()) {
    throw new Error(`Port ${PORT} is already in use: stop that server or set SECURITY_E2E_PORT.`);
  }

  fs.rmSync(WORK_DIR, { recursive: true, force: true });
  fs.mkdirSync(STORAGE_PATH, { recursive: true });
  fs.mkdirSync(path.dirname(SERVER_LOG), { recursive: true });

  // `next dev` may exit once, right after start-up, to print an upgrade notice when it
  // detects a coding agent; it continues on the next start, so boot a second time.
  const server = (await boot()) ?? (await boot());
  if (!server) throw new Error(`Server exited during start-up, see ${SERVER_LOG}`);

  return async () => {
    stopServer(server);
    fs.rmSync(STORAGE_PATH, { recursive: true, force: true });
  };
}
