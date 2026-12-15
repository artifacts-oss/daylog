import { describe, expect, it } from 'vitest';
import { createSigninFormSchema, createValidateMFAFormSchema, getLoginActionMessages } from './definitions';

const messages = getLoginActionMessages('en');

describe('createSigninFormSchema', () => {
  const schema = createSigninFormSchema('en');

  it('rejects a whitespace-only password', () => {
    const result = schema.safeParse({ email: 'a@example.com', password: '   ' });
    expect(result.success).toBe(false);
    expect(result.error?.flatten().fieldErrors.password).toContain(messages.passwordRequired);
  });

  it('trims email and password', () => {
    const result = schema.safeParse({ email: ' a@example.com ', password: ' Passw0rd! ' });
    expect(result.data).toEqual({ email: 'a@example.com', password: 'Passw0rd!' });
  });
});

describe('createValidateMFAFormSchema', () => {
  it('rejects a whitespace-only code', () => {
    const result = createValidateMFAFormSchema('en').safeParse({ password: '   ' });
    expect(result.error?.flatten().fieldErrors.password).toContain(messages.passwordRequired);
  });
});
