// Browsers drop Secure cookies set over plain HTTP, which would make sign-in impossible. They stay
// Secure in production unless the public URL is declared as http:// (e.g. the sslip.io/traefik.me
// domains Coolify and Dokploy generate before HTTPS is set up).
export function secureCookiesEnabled(): boolean {
  return process.env.NODE_ENV === 'production' && !process.env.NEXT_PUBLIC_APP_URL?.trim().startsWith('http://');
}

// Security Configuration
export const SECURITY_CONFIG = {
  // Password requirements
  PASSWORD: {
    MIN_LENGTH: 8,
    REQUIRE_UPPERCASE: true,
    REQUIRE_LOWERCASE: true,
    REQUIRE_NUMBERS: true,
    REQUIRE_SPECIAL_CHARS: true,
    MAX_LENGTH: 128,
  },

  // Session configuration
  SESSION: {
    EXPIRY_DAYS: 7,
    RENEWAL_THRESHOLD_DAYS: 6.5,
    COOKIE_SECURE: secureCookiesEnabled(),
    COOKIE_HTTP_ONLY: true,
    COOKIE_SAME_SITE: 'lax' as const, // seted in lax to better experience in PWA daylog mode
  },

  // Rate limiting
  RATE_LIMIT: {
    AUTH: {
      WINDOW_MS: 15 * 60 * 1000, // 15 minutes
      MAX_REQUESTS: 5,
    },
    GENERAL: {
      WINDOW_MS: 15 * 60 * 1000, // 15 minutes
      MAX_REQUESTS: 1000,
    },
    UPLOAD: {
      WINDOW_MS: 60 * 1000, // 1 minute
      MAX_REQUESTS: 10,
    },
  },

  // MFA configuration
  MFA: {
    TIME_STEP: 30, // seconds
    WINDOW: 1, // allow 1 window before and after
    DIGITS: 6,
  },

  // Account lockout
  LOCKOUT: {
    MAX_FAILED_ATTEMPTS: 5,
    LOCK_DURATION_MS: 15 * 60 * 1000, // 15 minutes
  },

  // CSRF protection
  CSRF: {
    TOKEN_NAME: 'csrf-token',
    HEADER_NAME: 'x-csrf-token',
    COOKIE_EXPIRY_HOURS: 24,
  },

  // File upload security
  FILE_UPLOAD: {
    MAX_FILE_SIZE: 64 * 1024 * 1024, // 64MB
    ALLOWED_MIME_TYPES: [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/pdf',
      'application/zip',
      'application/x-rar-compressed',
      'application/vnd.rar',
      'application/x-7z-compressed',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/octet-stream',
      'text/plain',
      'text/csv',
      'text/markdown',
      'application/json',
    ],
    ALLOWED_EXTENSIONS: [
      '.jpg',
      '.jpeg',
      '.png',
      '.gif',
      '.webp',
      '.pdf',
      '.zip',
      '.rar',
      '.doc',
      '.docx',
      '.xls',
      '.xlsx',
      '.ppt',
      '.pptx',
      '.txt',
      '.csv',
      '.md',
      '.json',
      '.7z',
    ],
  },

  // CORS configuration
  CORS: {
    ALLOWED_ORIGINS: [
      process.env.NODE_ENV === 'production'
        ? process.env.NEXT_PUBLIC_APP_URL
        : 'http://localhost:3000',
    ].filter(Boolean),
    ALLOWED_METHODS: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    ALLOWED_HEADERS: [
      'X-CSRF-Token',
      'X-Requested-With',
      'Accept',
      'Accept-Version',
      'Content-Length',
      'Content-MD5',
      'Content-Type',
      'Date',
      'X-Api-Version',
      'Authorization',
    ],
    ALLOW_CREDENTIALS: true,
  },

  // Security headers
  HEADERS: {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    // Legacy XSS auditor off (OWASP): it can leak data and CSP replaces it.
    'X-XSS-Protection': '0',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Strict-Transport-Security':
      process.env.NODE_ENV === 'production'
        ? 'max-age=31536000; includeSubDomains; preload'
        : undefined,
  },
};
