import { describe, expect, it } from 'vitest';
import { buildContentSecurityPolicy, createNonce } from './csp';

function directives(csp: string): Map<string, string[]> {
  return new Map(
    csp.split('; ').map((directive) => {
      const [name, ...sources] = directive.split(' ');
      return [name, sources];
    }),
  );
}

describe('createNonce', () => {
  it('returns a fresh base64 value on every call', () => {
    const a = createNonce();
    const b = createNonce();

    expect(a).toMatch(/^[A-Za-z0-9+/]+=*$/);
    expect(a).not.toBe(b);
  });
});

describe('buildContentSecurityPolicy', () => {
  it('only allows scripts carrying the nonce in production', () => {
    const scriptSrc = directives(buildContentSecurityPolicy('abc', false)).get('script-src');

    expect(scriptSrc).toEqual(["'self'", "'nonce-abc'", "'strict-dynamic'"]);
  });

  it('adds unsafe-eval to script-src in development only', () => {
    const scriptSrc = directives(buildContentSecurityPolicy('abc', true)).get('script-src');

    expect(scriptSrc).toContain("'unsafe-eval'");
    expect(scriptSrc).not.toContain("'unsafe-inline'");
  });

  it('blocks framing, plugins, base hijacking and foreign form targets', () => {
    const csp = directives(buildContentSecurityPolicy('abc', false));

    expect(csp.get('frame-ancestors')).toEqual(["'none'"]);
    expect(csp.get('object-src')).toEqual(["'none'"]);
    expect(csp.get('base-uri')).toEqual(["'self'"]);
    expect(csp.get('form-action')).toEqual(["'self'"]);
    expect(csp.get('connect-src')).toEqual(["'self'"]);
  });

  it('does not force HTTPS on plain-HTTP self-hosted instances', () => {
    const csp = buildContentSecurityPolicy('abc', false);

    expect(csp).not.toContain('upgrade-insecure-requests');
    expect(directives(csp).get('img-src')).toContain('http:');
    expect(directives(csp).get('media-src')).toContain('http:');
  });
});
