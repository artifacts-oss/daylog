import { describe, expect, it } from 'vitest';
import { isValidShareAuth, shareAuthToken } from './crypto';

describe('share auth cookie', () => {
  const share = { id: 'share-id', password: '$2a$12$hash' };

  it('accepts only the value issued for this share and password', () => {
    expect(isValidShareAuth(shareAuthToken(share.id, share.password), share)).toBe(true);
    expect(isValidShareAuth('authorized', share)).toBe(false);
    expect(isValidShareAuth(undefined, share)).toBe(false);
    expect(isValidShareAuth(shareAuthToken('other-id', share.password), share)).toBe(false);
  });

  it('invalidates issued cookies when the password changes', () => {
    const value = shareAuthToken(share.id, share.password);
    expect(isValidShareAuth(value, { ...share, password: '$2a$12$other' })).toBe(false);
  });
});
