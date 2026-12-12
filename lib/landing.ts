export const LANDING_PATH = '/landing';

// Opt-in public landing page: LANDING_PAGE_ENABLED='true' in .env. Read per request, not at build time.
export function isLandingPageEnabled(): boolean {
  return process.env.LANDING_PAGE_ENABLED === 'true';
}

export const REPOSITORY_URL = 'https://github.com/artifacts-oss/daylog';
