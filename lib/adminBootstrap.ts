import { createInitSignupFormSchema } from '@/app/register/init/lib/definitions';
import { defaultLocale } from '@/i18n/config';
import { Prisma } from '@/prisma/generated/client';
import { prisma } from '@/prisma/client';
import { hashPassword } from '@/utils/crypto';

// Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD (ADMIN_NAME optional) so a deployment
// can skip /register/init. Runs at server start (instrumentation.ts) and again whenever the app
// checks for an admin, and only ever acts while no admin exists: later password or e-mail
// changes made in the app are never overwritten by the environment.

export type AdminBootstrapResult =
  | 'disabled' // ADMIN_EMAIL and ADMIN_PASSWORD are not set
  | 'exists' // an admin already exists
  | 'created'
  | 'invalid' // credentials incomplete or rejected by the admin password policy
  | 'conflict' // a non-admin user already has ADMIN_EMAIL
  | 'error';

const DEFAULT_ADMIN_NAME = 'Admin';

// Arbitrary constant key for pg_advisory_xact_lock, shared by every path that creates the first admin.
const FIRST_ADMIN_LOCK_KEY = 731250001;

/**
 * Runs fn in a transaction holding a database-wide lock, so the "no admin yet" check and the insert
 * cannot interleave across server instances (bootstrap on several replicas, concurrent signupInit).
 */
export function withFirstAdminLock<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${FIRST_ADMIN_LOCK_KEY})`;
    return fn(tx);
  });
}

interface BootstrapCredentials {
  name: string;
  email: string;
  password: string;
}

function readCredentials(): BootstrapCredentials | 'disabled' | 'incomplete' {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!email && !password) return 'disabled';
  if (!email || !password) return 'incomplete';
  return { name: process.env.ADMIN_NAME?.trim() || DEFAULT_ADMIN_NAME, email, password };
}

export function isAdminBootstrapConfigured(): boolean {
  return readCredentials() !== 'disabled';
}

async function runBootstrap(): Promise<AdminBootstrapResult> {
  const credentials = readCredentials();
  if (credentials === 'disabled') return 'disabled';
  if (credentials === 'incomplete') {
    console.error('[daylog] Admin bootstrap skipped: set both ADMIN_EMAIL and ADMIN_PASSWORD.');
    return 'invalid';
  }

  try {
    // Cheap check first: on every start after the first one an admin already exists.
    if (await prisma.user.findFirst({ where: { role: 'admin' } })) return 'exists';

    const parsed = createInitSignupFormSchema(defaultLocale).safeParse(credentials);
    if (!parsed.success) {
      // Never log the values: only which variables were rejected and why.
      const problems = Object.entries(parsed.error.flatten().fieldErrors)
        .map(([field, errors]) => `ADMIN_${field.toUpperCase()}: ${errors?.join(' ')}`)
        .join('; ');
      console.error(`[daylog] Admin bootstrap skipped, invalid credentials. ${problems}`);
      return 'invalid';
    }
    const { name, email, password } = parsed.data;

    const hashedPassword = await hashPassword(password);
    const result = await withFirstAdminLock(async (tx): Promise<AdminBootstrapResult> => {
      if (await tx.user.findFirst({ where: { role: 'admin' } })) return 'exists';
      if (await tx.user.findUnique({ where: { email } })) return 'conflict';
      await tx.user.create({
        data: { name, email, password: hashedPassword, terms: 'accept', role: 'admin' },
      });
      return 'created';
    });

    if (result === 'conflict') {
      console.error('[daylog] Admin bootstrap skipped: a non-admin user already uses ADMIN_EMAIL.');
    } else if (result === 'created') {
      console.info('[daylog] Admin account created from ADMIN_EMAIL / ADMIN_PASSWORD.');
    }
    return result;
  } catch (error) {
    // The e-mail was taken between the check and the insert: by an admin (another instance won the
    // race) or by a regular sign-up, which must not count as an initialized instance.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return (await prisma.user.findFirst({ where: { role: 'admin' } })) ? 'exists' : 'conflict';
    }
    console.error('[daylog] Admin bootstrap failed:', error);
    return 'error';
  }
}

let pending: Promise<AdminBootstrapResult> | null = null;

/** Creates the environment-configured admin if none exists. Concurrent calls share one run. */
export function bootstrapAdminFromEnv(): Promise<AdminBootstrapResult> {
  if (!pending) {
    pending = runBootstrap().finally(() => {
      pending = null;
    });
  }
  return pending;
}
