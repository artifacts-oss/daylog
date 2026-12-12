import { describe, expect, it } from 'vitest';
import { BASE_URL } from './config';

// proxy.ts rejected foreign-origin writes with a 403 built on NextResponse.next()'s headers.
// It still carried x-middleware-next, so Next ignored the status and ran the route handler:
// the cross-site request succeeded (here: it changed the victim's locale cookie).
describe('cross-origin writes', () => {
  async function postLocale(headers: Record<string, string>) {
    return fetch(`${BASE_URL}/api/v1/locale`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ locale: 'de' }),
    });
  }

  it.each([
    ['a foreign Origin', { Origin: 'https://evil.example' }],
    ['an invalid Origin', { Origin: 'not a url' }],
  ])('rejects a POST with %s before it reaches the route', async (_label, headers) => {
    const res = await postLocale(headers);

    expect(res.status).toBe(403);
    expect(res.headers.getSetCookie()).toEqual([]);
    expect(await res.text()).toBe('');
  });

  it('rejects a POST without an Origin header', async () => {
    const res = await postLocale({});

    expect(res.status).toBe(403);
    expect(res.headers.getSetCookie()).toEqual([]);
  });

  it('still accepts a same-origin POST', async () => {
    const res = await postLocale({ Origin: BASE_URL });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ locale: 'de' });
  });
});
