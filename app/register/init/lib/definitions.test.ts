import { describe, expect, it } from 'vitest';
import { createInitSignupFormSchema, getInitRegisterMessages } from './definitions';

const messages = getInitRegisterMessages('en');
const valid = { name: 'Admin', email: 'admin@example.com', password: 'Passw0rd!' };

describe('createInitSignupFormSchema', () => {
  const schema = createInitSignupFormSchema('en');

  it('accepts a password that meets the policy', () => {
    expect(schema.safeParse(valid).success).toBe(true);
  });

  it('rejects a short password padded with spaces to reach the length policy', () => {
    const result = schema.safeParse({ ...valid, password: 'A1      ' });
    expect(result.success).toBe(false);
    expect(result.error?.flatten().fieldErrors.password).toContain(messages.passwordMin);
  });

  it('stores the trimmed password once it passes the policy', () => {
    const result = schema.safeParse({ ...valid, password: ' Passw0rd! ' });
    expect(result.data?.password).toBe('Passw0rd!');
  });

  it('rejects a name that is only long enough because of spaces', () => {
    const result = schema.safeParse({ ...valid, name: ' A ' });
    expect(result.error?.flatten().fieldErrors.name).toContain(messages.nameMin);
  });
});
