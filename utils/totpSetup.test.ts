import querystring from 'querystring';
import { describe, expect, it } from 'vitest';
import { fromBase32, generateTOTP, validateTOTP } from './totp';
import { generateTOTPSecret, generateTOTPUrl, toBase32 } from './totpSetup';

describe('totpSetup', () => {
  it('encodes bytes as Base32 that fromBase32 decodes back', () => {
    const bytes = Uint8Array.from([0, 1, 2, 250, 251, 252, 253, 254, 255, 42, 7]);

    expect([...fromBase32(toBase32(bytes))]).toEqual([...bytes]);
    expect(toBase32(new TextEncoder().encode('foobar'))).toBe('MZXW6YTBOI');
  });

  it('generates random 160-bit secrets usable by the server-side validator', () => {
    const secret = generateTOTPSecret();

    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(generateTOTPSecret()).not.toBe(secret);
    expect(validateTOTP(secret, generateTOTP(secret))).toBe(true);
  });

  it('builds the same otpauth URL as querystring.stringify', () => {
    const url = generateTOTPUrl('JBSWY3DPEHPK3PXP', 'jane doe+x@example.com', 'day log');
    const expected = querystring.stringify({
      secret: 'JBSWY3DPEHPK3PXP',
      issuer: 'day log',
      algorithm: 'SHA1',
      digits: '6',
      period: '30',
    });

    expect(url).toBe(`otpauth://totp/day%20log:jane%20doe%2Bx%40example.com?${expected}`);
  });
});
