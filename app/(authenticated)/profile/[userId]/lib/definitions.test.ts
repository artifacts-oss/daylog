import { describe, expect, it } from 'vitest';
import {
  AdminPasswordFormSchema,
  DeleteAccountFormSchema,
  EncryptionFormSchema,
  PasswordFormSchema,
  ProfileFormSchema,
  RecoverEncryptionFormSchema,
} from './definitions';

// Each chain trims before its checks: a trailing trim() let whitespace-only values through as ''.
describe('profile schemas', () => {
  it('PasswordFormSchema rejects a whitespace-only new password', () => {
    const result = PasswordFormSchema.safeParse({ current: 'Passw0rd!', password: '   ', confirm: '   ' });
    expect(result.success).toBe(false);
    const errors = result.error?.flatten().fieldErrors;
    expect(errors?.password).toContain('New password is required.');
    expect(errors?.confirm).toContain('Password confirmation is required.');
  });

  it('PasswordFormSchema rejects a whitespace-only current password', () => {
    const result = PasswordFormSchema.safeParse({ current: '  ', password: 'Passw0rd!', confirm: 'Passw0rd!' });
    expect(result.error?.flatten().fieldErrors.current).toContain('Current password is required.');
  });

  it('PasswordFormSchema trims valid values', () => {
    const result = PasswordFormSchema.safeParse({ current: ' old ', password: ' New1! ', confirm: ' New1! ' });
    expect(result.data).toEqual({ current: 'old', password: 'New1!', confirm: 'New1!' });
  });

  it('AdminPasswordFormSchema rejects a whitespace-only new password', () => {
    const result = AdminPasswordFormSchema.safeParse({ current: null, password: ' ', confirm: ' ' });
    expect(result.error?.flatten().fieldErrors.password).toContain('New password is required.');
  });

  it('DeleteAccountFormSchema rejects a whitespace-only password', () => {
    const result = DeleteAccountFormSchema.safeParse({ userId: 1, password: '  ' });
    expect(result.error?.flatten().fieldErrors.password).toContain('Your password is required.');
  });

  it('EncryptionFormSchema rejects a whitespace-only password', () => {
    const result = EncryptionFormSchema.safeParse({ password: '  ' });
    expect(result.error?.flatten().fieldErrors.password).toContain('Password is required.');
  });

  it('RecoverEncryptionFormSchema rejects a whitespace-only old password', () => {
    const result = RecoverEncryptionFormSchema.safeParse({ oldPassword: '  ' });
    expect(result.error?.flatten().fieldErrors.oldPassword).toContain('Old password is required.');
  });

  it('ProfileFormSchema rejects a name that is only long enough because of spaces', () => {
    const result = ProfileFormSchema.safeParse({ name: ' A ', email: 'a@example.com', profileImage: null });
    expect(result.error?.flatten().fieldErrors.name).toContain('Name must be at least 2 characters long.');
  });
});
