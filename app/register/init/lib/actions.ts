'use server';

import { defaultLocale, isValidLocale, localeCookieName } from '@/i18n/config';
import { prisma } from '@/prisma/client';
import { hashPassword } from '@/utils/crypto';
import { revalidatePath } from 'next/cache';
import {
  createInitSignupFormSchema,
  getInitRegisterMessages,
  InitFormState,
} from './definitions';
import { cookies } from 'next/headers';
import { bootstrapAdminFromEnv, isAdminBootstrapConfigured, withFirstAdminLock } from '@/lib/adminBootstrap';
import { isValidSetupToken } from './setupToken';

async function getCurrentLocale() {
  try {
    const cookieStore = await cookies();
    const requestedLocale = cookieStore.get(localeCookieName)?.value;

    if (requestedLocale && isValidLocale(requestedLocale)) {
      return requestedLocale;
    }
  } catch {
    // Fallback for tests or non-request contexts.
  }

  return defaultLocale;
}

async function adminExists(): Promise<boolean> {
  const admin = await prisma.user.findFirst({ where: { role: 'admin' } });
  return admin !== null;
}

export async function validateAdminUserExists(): Promise<boolean> {
  if (await adminExists()) return true;
  // ADMIN_EMAIL / ADMIN_PASSWORD set: create that admin instead of sending anyone to /register/init.
  if (isAdminBootstrapConfigured()) {
    const result = await bootstrapAdminFromEnv();
    return result === 'created' || result === 'exists';
  }
  return false;
}

export async function signupInit(state: InitFormState, formData: FormData): Promise<InitFormState> {
  const locale = await getCurrentLocale();
  const messages = getInitRegisterMessages(locale);
  const data = {
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
  };

  const result = createInitSignupFormSchema(locale).safeParse(data);

  if (!result.success) {
    return {
      errors: result.error.flatten().fieldErrors,
      data: data,
      success: false,
    };
  }

  if (!isValidSetupToken(formData.get('setupToken'))) {
    return {
      errors: { setupToken: [messages.invalidSetupToken] },
      data: data,
      success: false,
    };
  }

  try {
    // The first admin can only be created once: any existing admin closes this action.
    if (await adminExists()) {
      return {
        message: messages.adminExists,
        success: false,
      };
    }

    const hashedPassword = await hashPassword(result.data.password);

    // Re-check under the lock: two concurrent submissions must not both create an admin.
    const created = await withFirstAdminLock(async (tx) => {
      if (await tx.user.findFirst({ where: { role: 'admin' } })) return false;
      await tx.user.create({
        data: {
          name: result.data.name,
          email: result.data.email,
          password: hashedPassword,
          terms: 'accept',
          role: 'admin',
        },
      });
      return true;
    });
    if (!created) {
      return {
        message: messages.adminExists,
        success: false,
      };
    }

    revalidatePath('/login', 'layout');

    return {
      success: true,
    };
  } catch (e) {
    console.error(e);
    return {
      success: false,
      data: result.data,
      message: messages.unexpectedError,
    };
  }
}
