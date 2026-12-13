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

    if (await prisma.user.findUnique({ where: { email: parsed.data.email } })) {
      console.error('[daylog] Admin bootstrap skipped: a non-admin user already uses ADMIN_EMAIL.');
      return 'conflict';
    }

    await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: await hashPassword(parsed.data.password),
        terms: 'accept',
        role: 'admin',
      },
    });
    console.info('[daylog] Admin account created from ADMIN_EMAIL / ADMIN_PASSWORD.');
    return 'created';
  } catch (error) {
    // Another instance created the same admin first.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return 'exists';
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
