import { describe, expect, it } from 'vitest';
import { createSignupFormSchema, getRegisterMessages } from './definitions';

const messages = getRegisterMessages('en');
const valid = { name: 'Alice', email: 'alice@example.com', password: 'Passw0rd!', terms: 'on' };

describe('createSignupFormSchema', () => {
  const schema = createSignupFormSchema('en');

  it('accepts a password that meets the policy', () => {
    expect(schema.safeParse(valid).success).toBe(true);
  });

  // Checks run in order: a trailing trim() validated the padded value, then stored "A1".
  it('rejects a short password padded with spaces to reach the length policy', () => {
    const result = schema.safeParse({ ...valid, password: 'A1      ' });
    expect(result.success).toBe(false);
    expect(result.error?.flatten().fieldErrors.password).toContain(messages.passwordMin);
  });

  it('does not count padding spaces as the required special character', () => {
    const result = schema.safeParse({ ...valid, password: ' Passw0rd ' });
    expect(result.success).toBe(false);
    expect(result.error?.flatten().fieldErrors.password).toContain(messages.passwordSpecial);
  });

  it('stores the trimmed password once it passes the policy', () => {
    const result = schema.safeParse({ ...valid, password: '  Passw0rd!  ' });
    expect(result.success).toBe(true);
    expect(result.data?.password).toBe('Passw0rd!');
  });

  it('rejects a name that is only long enough because of spaces', () => {
    const result = schema.safeParse({ ...valid, name: '  A  ' });
    expect(result.success).toBe(false);
    expect(result.error?.flatten().fieldErrors.name).toContain(messages.nameMin);
  });

  it('accepts and trims an email with surrounding spaces', () => {
    const result = schema.safeParse({ ...valid, email: '  alice@example.com  ' });
    expect(result.success).toBe(true);
    expect(result.data?.email).toBe('alice@example.com');
  });
});
