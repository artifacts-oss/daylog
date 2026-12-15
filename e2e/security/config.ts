import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

// Shared settings for the security E2E suite (see e2e/security/README.md).

export const ROOT = fileURLToPath(new URL('../..', import.meta.url));

export const PORT = Number(process.env.SECURITY_E2E_PORT ?? 3100);
export const BASE_URL = `http://localhost:${PORT}`;

// Never DATABASE_URL: the suite wipes this database, so it must be named explicitly.
export const DATABASE_URL =
  process.env.SECURITY_E2E_DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/daylog_security_test?schema=public';

// Separate build dir so the suite can run next to a regular `npm run dev`.
export const DIST_DIR = '.next-security-e2e';

export const WORK_DIR = path.join(os.tmpdir(), 'daylog-security-e2e');
export const STORAGE_PATH = path.join(WORK_DIR, 'storage');
// Files the app must never read, serve or delete.
export const OUTSIDE_DIR = path.join(WORK_DIR, 'outside');
export const SERVER_LOG = process.env.SECURITY_E2E_LOG ?? path.join(WORK_DIR, 'server.log');

// The server runs with SETUP_TOKEN set, as the Coolify/Dokploy templates deploy it.
export const SETUP_TOKEN = 'security-e2e-setup-token';

export interface TestUser {
  name: string;
  email: string;
  password: string;
}

export const ADMIN: TestUser = {
  name: 'Security Admin',
  email: 'admin@security-e2e.test',
  password: 'Adm1n!Passw0rd',
};

export const ATTACKER: TestUser = {
  name: 'Mallory',
  email: 'attacker@security-e2e.test',
  password: 'Att4cker!Passw0rd',
};

export function assertDisposableDatabase(url: string): void {
  const name = new URL(url).pathname.replace(/^\//, '');
  if (!name.endsWith('_test')) {
    throw new Error(
      `Refusing to run: the security E2E suite wipes its database and "${name}" does not end in "_test". ` +
        'Set SECURITY_E2E_DATABASE_URL to a disposable database.',
    );
  }
}
