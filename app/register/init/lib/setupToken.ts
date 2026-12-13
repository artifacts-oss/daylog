import { createHash, timingSafeEqual } from 'crypto';

// Optional SETUP_TOKEN gate for /register/init: a freshly deployed instance is reachable on a
// public URL before its owner creates the first admin, so whoever knows the token claims it.

function getSetupToken(): string | null {
  const token = process.env.SETUP_TOKEN?.trim();
  return token ? token : null;
}

export function isSetupTokenRequired(): boolean {
  return getSetupToken() !== null;
}

/** True when no SETUP_TOKEN is configured or the candidate matches it (constant time). */
export function isValidSetupToken(candidate: FormDataEntryValue | null): boolean {
  const expected = getSetupToken();
  if (!expected) return true;
  if (typeof candidate !== 'string') return false;

  // Hash both sides so timingSafeEqual gets equal-length buffers whatever the input length.
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(candidate.trim()), digest(expected));
}
