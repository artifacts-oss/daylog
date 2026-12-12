import { SECURITY_CONFIG } from '@/config/security';

// TOTP enrollment helpers used in the browser (MFA setup). No Node built-ins: importing
// `crypto` here would bundle crypto-browserify, whose asn1.js calls eval and trips the CSP.

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Converts bytes to a Base32 encoded string.
 */
export function toBase32(bytes: Uint8Array): string {
  let bits = 0,
    value = 0,
    output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

/**
 * Generates a Time-based One-Time Password (TOTP) secret.
 */
export function generateTOTPSecret(length: number = 20): string {
  return toBase32(globalThis.crypto.getRandomValues(new Uint8Array(length)));
}

/**
 * Generates a TOTP URL for use with authenticator apps.
 */
export function generateTOTPUrl(
  secret: string,
  accountName: string,
  issuer: string
): string {
  // Same encoding as querystring.stringify (spaces as %20, not "+").
  const params = Object.entries({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: SECURITY_CONFIG.MFA.DIGITS.toString(),
    period: SECURITY_CONFIG.MFA.TIME_STEP.toString(),
  })
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');

  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(
    accountName
  )}?${params}`;
}
