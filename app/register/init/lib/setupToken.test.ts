import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSetupTokenRequired, isValidSetupToken } from './setupToken';

describe('setupToken', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([undefined, '', '   '])('is not required when SETUP_TOKEN is %j', (value) => {
    vi.stubEnv('SETUP_TOKEN', value);

    expect(isSetupTokenRequired()).toBe(false);
    expect(isValidSetupToken(null)).toBe(true);
  });

  it('is required when SETUP_TOKEN is set', () => {
    vi.stubEnv('SETUP_TOKEN', 'abc123');

    expect(isSetupTokenRequired()).toBe(true);
  });

  it('accepts only the configured token, ignoring surrounding whitespace', () => {
    vi.stubEnv('SETUP_TOKEN', ' abc123 ');

    expect(isValidSetupToken('abc123')).toBe(true);
    expect(isValidSetupToken('  abc123\n')).toBe(true);
    expect(isValidSetupToken('abc1234')).toBe(false);
    expect(isValidSetupToken('ABC123')).toBe(false);
    expect(isValidSetupToken('')).toBe(false);
    expect(isValidSetupToken(null)).toBe(false);
    expect(isValidSetupToken(new File(['abc123'], 'token.txt'))).toBe(false);
  });
});
