# Security Policy

## Supported versions

Security fixes are released for the latest minor version only. Upgrade to the
[latest release](https://github.com/artifacts-oss/daylog/releases/latest) before reporting.

| Version | Supported |
| ------- | --------- |
| 1.5.x   | ✅        |
| < 1.5   | ❌        |

## Reporting a vulnerability

**Do not open a public issue, discussion or pull request for security problems.**

Report it privately through GitHub:
[Report a vulnerability](https://github.com/artifacts-oss/daylog/security/advisories/new)
(*Security* tab → *Report a vulnerability*).

Please include:

- the affected version or commit and how daylog is deployed (Docker, npm, reverse proxy);
- the steps or a proof of concept that reproduce the issue;
- the impact you expect (data exposure, account takeover, ...).

daylog is maintained by volunteers, so handling is best effort. The aim is to acknowledge a report
within 7 days, agree on a fix and a disclosure date with the reporter, and publish a GitHub
Security Advisory with credit (unless you prefer to stay anonymous) once a fixed release is out.

Every fixed vulnerability gets an attack scenario in [`e2e/security/`](e2e/security/README.md)
that fails on the vulnerable code, so it cannot come back unnoticed.

## Scope

In scope: the daylog application code in this repository and the published Docker image
and `docker-compose.yml`.

Out of scope: vulnerabilities in third-party services or dependencies with no daylog-specific
impact (report them upstream), attacks that need an already compromised server or admin account,
denial of service by volume, and findings from automated scanners without a demonstrated impact.

## Security model

What operators should know before exposing an instance:

- **Serve it over HTTPS** behind a reverse proxy and set `NEXT_PUBLIC_APP_URL` to the public URL.
  Session cookies are `Secure` in production, and HSTS is sent.
- **Keep PostgreSQL and Redis private.** The provided `docker-compose.yml` does not publish their
  ports and starts Redis with `REDIS_PASSWORD`. Use long random passwords (`openssl rand -hex 24`).
- **Field encryption is server-side, not end-to-end.** With `ENCRYPTION_MASTER_KEY` set, users can
  encrypt board titles/descriptions, note titles/content and their change history at rest
  (AES-256-GCM, key derived from the user's password with PBKDF2). Uploaded images and attachments
  are not encrypted. While a user is signed in, their key is stored in the session wrapped with the
  master key, so whoever controls both the server and the database can read that user's content.
  A password reset by email locks encrypted content until the previous password is entered.
- **Public links** can carry a password, an expiry date and a one-time limit. A shared note or
  board is published as a decrypted snapshot.
- Every response, redirects and errors included, carries a nonce-based Content-Security-Policy,
  `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` and a strict referrer policy.
  The policy allows images and media from any host, plain HTTP included, so notes can embed
  pictures from LAN servers; scripts only run with the per-request nonce.
- **Cross-origin writes** (non-GET requests whose `Origin` is missing or does not match the host or
  `NEXT_PUBLIC_APP_URL`) are rejected with 403 before reaching any route or server action.
