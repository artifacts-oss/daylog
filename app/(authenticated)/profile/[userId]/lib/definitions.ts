import { z } from 'zod';

// trim() first in every chain: checks run in order, so a trailing trim would accept
// whitespace-only values and store them as ''.
export const ProfileFormSchema = z.object({
  name: z.string().trim().min(2, { message: 'Name must be at least 2 characters long.' }),
  email: z.string().trim().email({ message: 'Please enter a valid email.' }),
  profileImage: z.string().refine(
    (value) => !value || Math.floor((value.slice(value.indexOf(',') + 1).length * 3) / 4) <= 1_000_000,
    { message: 'Profile image is too large.' },
  ).refine(
    (value) => !value || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value),
    { message: 'Please select a valid image.' },
  ).nullable(),
});

export const PasswordFormSchema = z.object({
  current: z.string().trim().min(1, { message: 'Current password is required.' }),
  password: z.string().trim().min(1, { message: 'New password is required.' }),
  confirm: z.string().trim().min(1, { message: 'Password confirmation is required.' }),
});

export const AdminPasswordFormSchema = z.object({
  current: z.string().nullable(),
  password: z.string().trim().min(1, { message: 'New password is required.' }),
  confirm: z.string().trim().min(1, { message: 'Password confirmation is required.' }),
});

export const UpdateMFAFormSchema = z.object({
  secret: z
    .string()
    .trim()
    .min(1, { message: 'Secret has not been generated.' }),
  password: z.string().trim().min(1, { message: 'TOTP is required.' }),
});

export const DeleteMFAFormSchema = z.object({
  password: z.string().trim().min(1, { message: 'TOTP is required.' }),
});

export const BackupFormSchema = z.object({ userId: z.number() });

export const DeleteAccountFormSchema = z.object({
  userId: z.number(),
  password: z.string().trim().min(1, { message: 'Your password is required.' }),
});

export type PasswordFormState =
  | {
      errors?: {
        current?: string[];
        password?: string[];
        confirm?: string[];
      };
      message?: string;
    }
  | undefined;

export type ProfileFormState =
  | {
      errors?: {
        name?: string[];
        email?: string[];
        profileImage?: string[];
      };
      message?: string;
    }
  | undefined;

export type BackupFormState =
  | {
      errors?: {
        userId?: string[];
      };
      message?: string;
      success?: boolean;
      data?: string | { userId: number };
    }
  | undefined;

export type DeleteAccountFormState =
  | {
      errors?: {
        userId?: string[];
        password?: string[];
      };
      message?: string;
    }
  | undefined;

export type MFAFormState =
  | {
      errors?: {
        secret?: string[];
        password?: string[];
      };
      message?: string;
    }
  | undefined;

export type MFAValidationFormState =
  | {
      errors?: {
        password?: string[];
      };
      message?: string;
    }
  | undefined;

export const EncryptionFormSchema = z.object({
  password: z.string().trim().min(1, { message: 'Password is required.' }),
});

export const RecoverEncryptionFormSchema = z.object({
  oldPassword: z.string().trim().min(1, { message: 'Old password is required.' }),
});

export type EncryptionFormState =
  | {
      errors?: {
        password?: string[];
      };
      message?: string;
      success?: boolean;
    }
  | undefined;

export type RecoverEncryptionFormState =
  | {
      errors?: {
        oldPassword?: string[];
      };
      message?: string;
      success?: boolean;
    }
  | undefined;
