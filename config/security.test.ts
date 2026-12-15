import { afterEach, describe, expect, it, vi } from 'vitest';
import { secureCookiesEnabled } from './security';

describe('secureCookiesEnabled', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['production', 'https://notes.example.com', true],
    ['production', undefined, true],
    ['production', '', true],
    ['production', 'http://daylog.203.0.113.7.sslip.io', false],
    ['production', ' http://daylog.traefik.me', false],
    ['development', 'https://notes.example.com', false],
    ['test', undefined, false],
  ])('NODE_ENV=%s NEXT_PUBLIC_APP_URL=%j -> %s', (nodeEnv, appUrl, expected) => {
    vi.stubEnv('NODE_ENV', nodeEnv);
    vi.stubEnv('NEXT_PUBLIC_APP_URL', appUrl);

    expect(secureCookiesEnabled()).toBe(expected);
  });
});
