import { beforeAll, describe, expect, it } from 'vitest';
import { ADMIN } from './config';
import { ACTIONS, Client, HttpResponse } from './lib/client';
import { ShareResult, createBoard, createNote, signIn } from './lib/fixtures';

// Without a Content-Security-Policy any HTML injection (markdown sanitizer bypass, editor bug,
// malicious dependency) ran inline scripts with the victim's session, and pages could be framed.
// Every page must only run scripts that carry the per-request nonce.

function cspOf(res: HttpResponse): Map<string, string[]> {
  const header = res.headers.get('content-security-policy') ?? '';
  return new Map(
    header
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [name, ...sources] = d.split(/\s+/);
        return [name, sources];
      }),
  );
}

function scriptTags(html: string): string[] {
  return html.match(/<script\b[^>]*>/gi) ?? [];
}

describe('Content-Security-Policy', () => {
  let victim: Client;
  let shareToken: string;

  beforeAll(async () => {
    victim = await signIn(ADMIN);
    const boardId = await createBoard(victim, { title: 'CSP board' });
    const noteId = await createNote(victim, boardId, 'CSP note', 'Public content');
    const share = await victim.action<ShareResult>(ACTIONS.createShare, [{ entityType: 'NOTE', entityId: noteId, scope: 'PUBLIC' }], {
      path: '/shared',
    });
    shareToken = share.value.id;
  });

  const pages: [string, () => Promise<HttpResponse>][] = [
    ['login page (anonymous)', () => new Client().get('/login')],
    ['dashboard (authenticated)', () => victim.get('/')],
    ['public share page', () => new Client().get(`/share/${shareToken}`)],
  ];

  it.each(pages)('%s only allows nonce-bearing scripts', async (_label, load) => {
    const res = await load();
    expect(res.status).toBe(200);

    const csp = cspOf(res);
    const scriptSrc = csp.get('script-src') ?? [];
    const nonce = scriptSrc.find((s) => s.startsWith("'nonce-"))?.slice(7, -1);
    expect(nonce).toBeTruthy();
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(csp.get('object-src')).toEqual(["'none'"]);
    expect(csp.get('base-uri')).toEqual(["'self'"]);
    expect(csp.get('frame-ancestors')).toEqual(["'none'"]);

    // Next.js must stamp the nonce on every script it renders, or the app itself breaks.
    const scripts = scriptTags(res.text);
    expect(scripts.length).toBeGreaterThan(0);
    for (const tag of scripts) expect(tag).toContain(`nonce="${nonce}"`);
  });

  it('issues a fresh nonce per request', async () => {
    const anonymous = new Client();
    const first = cspOf(await anonymous.get('/login')).get('script-src');
    const second = cspOf(await anonymous.get('/login')).get('script-src');
    expect(first).not.toEqual(second);
  });
});
