import { describe, expect, it } from 'vitest';
import { createResetFormSchema, createSetPasswordFormSchema, getResetMessages } from './definitions';

const messages = getResetMessages('en');

describe('createSetPasswordFormSchema', () => {
  const schema = createSetPasswordFormSchema('en');

  it('rejects eight spaces as a password', () => {
    const result = schema.safeParse({ token: 't', password: '        ', confirmPassword: '        ' });
    expect(result.success).toBe(false);
    expect(result.error?.flatten().fieldErrors.password).toContain(messages.passwordTooShort);
  });

  it('rejects a short password padded with spaces to reach the minimum length', () => {
    const result = schema.safeParse({ token: 't', password: 'A1      ', confirmPassword: 'A1      ' });
    expect(result.error?.flatten().fieldErrors.password).toContain(messages.passwordTooShort);
  });

  // Sign-in trims the password, so the stored one must be trimmed as well.
  it('stores the trimmed password and compares trimmed values', () => {
    const result = schema.safeParse({ token: 't', password: ' Passw0rd! ', confirmPassword: 'Passw0rd!' });
    expect(result.success).toBe(true);
    expect(result.data?.password).toBe('Passw0rd!');
  });
});

describe('createResetFormSchema', () => {
  it('accepts and trims an email with surrounding spaces', () => {
    const result = createResetFormSchema('en').safeParse({ email: ' a@example.com ' });
    expect(result.data?.email).toBe('a@example.com');
  });
});
