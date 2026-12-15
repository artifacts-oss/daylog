import { z } from 'zod';
import type { AppLocale } from '@/i18n/config';
import enMessages from '@/messages/en.json';
import esMessages from '@/messages/es.json';
import deMessages from '@/messages/de.json';
import frMessages from '@/messages/fr.json';

type InitRegisterMessages = {
  nameMin: string;
  invalidEmail: string;
  passwordMin: string;
  passwordLetter: string;
  passwordNumber: string;
  passwordSpecial: string;
  adminExists: string;
  invalidSetupToken: string;
  unexpectedError: string;
};

const initRegisterMessagesByLocale: Record<AppLocale, InitRegisterMessages> = {
  en: enMessages.InitRegisterPage.messages,
  es: esMessages.InitRegisterPage.messages,
  de: deMessages.InitRegisterPage.messages,
  fr: frMessages.InitRegisterPage.messages,
};

export function getInitRegisterMessages(locale: AppLocale): InitRegisterMessages {
  return initRegisterMessagesByLocale[locale] ?? initRegisterMessagesByLocale.en;
}

export function createInitSignupFormSchema(locale: AppLocale) {
  const messages = getInitRegisterMessages(locale);

  return z.object({
    // trim() first: checks run in order, so a trailing trim would accept "A1" padded with spaces.
    name: z.string().trim().min(2, { message: messages.nameMin }),
    email: z.string().trim().email({ message: messages.invalidEmail }),
    password: z
      .string()
      .trim()
      .min(8, { message: messages.passwordMin })
      .regex(/[a-zA-Z]/, { message: messages.passwordLetter })
      .regex(/[0-9]/, { message: messages.passwordNumber })
      .regex(/[^a-zA-Z0-9]/, {
        message: messages.passwordSpecial,
      }),
  });
}

export type InitFormState =
  | {
      errors?: {
        name?: string[];
        email?: string[];
        password?: string[];
        setupToken?: string[];
      };
      message?: string;
      success?: boolean;
      data?: {
        name?: FormDataEntryValue | null;
        email?: FormDataEntryValue | null;
        password?: FormDataEntryValue | null;
      };
    }
  | undefined;
