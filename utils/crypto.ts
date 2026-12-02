import { sha256 } from '@oslojs/crypto/sha2';
import {
  encodeBase32LowerCaseNoPadding,
  encodeHexLowerCase,
} from '@oslojs/encoding';
import bcrypt from 'bcryptjs';
import { createHash, createHmac, timingSafeEqual } from 'crypto';

export function encodeBase32(bytes: Uint8Array) {
  return encodeBase32LowerCaseNoPadding(bytes);
}

export function encodeHex(token: string): string {
  return encodeHexLowerCase(sha256(new TextEncoder().encode(token)));
}

export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  // Legacy SHA256 hash check
  if (hashedPassword.length === 64 && /^[a-f0-9]{64}$/.test(hashedPassword)) {
    return signPasswordLegacy(password) === hashedPassword;
  }
  return await bcrypt.compare(password, hashedPassword);
}

export function signPasswordLegacy(password: string): string {
  return createHash('sha256')
    .update(password, 'utf8')
    .digest('hex');
}

// Share password cookie value: keyed by the stored password hash, so visitors cannot forge it
// and changing the share password invalidates every issued cookie.
export function shareAuthToken(shareId: string, passwordHash: string): string {
  return createHmac('sha256', passwordHash).update(shareId).digest('hex');
}

export function isValidShareAuth(
  cookieValue: string | undefined,
  share: { id: string; password: string | null },
): boolean {
  if (!cookieValue || !share.password) return false;
  const expected = Buffer.from(shareAuthToken(share.id, share.password));
  const actual = Buffer.from(cookieValue);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
