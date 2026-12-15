# Security E2E scenarios

Attack scenarios that run against a real daylog server, the way a malicious
client would: plain HTTP requests and direct server action calls, skipping
every check the UI makes. Each scenario was written to fail on the vulnerable
code and pass once it was fixed.

| File | What it guards against |
| --- | --- |
| `mass-assignment.test.ts` | Clients setting `imageUrl` / `userId` / `boardsId` on boards and notes (arbitrary file read) |
| `arbitrary-file.test.ts` | Client-supplied paths reaching `unlink`/`readFile`; paths outside `STORAGE_PATH`; non `S3-` keys |
| `share-auth.test.ts` | Forged / replayed / stale `share_auth_<token>` cookies; password hash leaks; public caching of protected shares |
| `attachment-xss.test.ts` | Stored XSS via attachment MIME type (upload whitelist and serving headers, including legacy rows) |
| `boardless-note.test.ts` | Owner checks on notes with a null `boardsId` |
| `share-path.test.ts` | Sibling-directory traversal (`<storage>-evil/`) in the public share image route |
| `backup.test.ts` | Backup export reading files outside `STORAGE_PATH` |
| `cors.test.ts` | Foreign-origin writes reaching route handlers despite the proxy's 403 (`x-middleware-next` leaked) |
| `password-trim.test.ts` | Padded passwords passing the policy and being stored trimmed (`'A1      '` on sign-up, whitespace-only on profile change and reset) |
| `csp.test.ts` | Pages without a nonce-based Content-Security-Policy (inline script injection, framing) |
| `access-control.test.ts` | Anonymous `signupInit` creating admins, also on an instance without admin when `SETUP_TOKEN` is set; `getEntityPublicShare` leaking other users' link tokens |

## Running locally

Requirements: PostgreSQL reachable from your machine (e.g. `docker compose -f docker-compose.dev.yml up -d db`),
port 3100 free, and `npx prisma generate` already run.

```bash
SECURITY_E2E_DATABASE_URL='postgresql://postgres:<password>@localhost:5432/daylog_security_test?schema=public' \
  npm run test:security
```

What the run does (`globalSetup.ts`):

1. Refuses to start unless the database name ends in `_test`: the suite **drops and recreates it**
   (`prisma migrate reset`). It never reads `DATABASE_URL`, so your dev database is never touched.
2. Uses a temporary `STORAGE_PATH` (`$TMPDIR/daylog-security-e2e/storage`), removed at the end.
3. Starts `next dev` on port 3100 with its own build dir (`.next-security-e2e`), so it can run next
   to your own `npm run dev`.
4. Creates two accounts through the real server actions: an admin (the victim, with the server's
   `SETUP_TOKEN`) and a regular user (the attacker). The admin briefly enables registration to create the attacker.

Environment variables:

| Variable | Default |
| --- | --- |
| `SECURITY_E2E_DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/daylog_security_test?schema=public` |
| `SECURITY_E2E_PORT` | `3100` |
| `SECURITY_E2E_LOG` | `$TMPDIR/daylog-security-e2e/server.log` (look here when a test fails) |

Variables in your `.env` that the suite does not set (SMTP, S3 credentials, ...) are still loaded by
Next.js. S3 stays off because the fresh database has `enableS3` disabled.

## CI

`.github/workflows/security-e2e.yml` runs the suite on GitHub-hosted runners for pull requests that
touch server-side code (`app/api`, server actions, `utils`, `proxy.ts`, Prisma schema, dependencies, ...)
and on demand (*Actions → Security E2E → Run workflow*). Postgres and Redis run as service containers
and are thrown away with the job. On failure the server log is uploaded as an artifact.

## Adding a scenario

- Every security fix adds a scenario here that **fails before the fix and passes after it**: check
  it against the unfixed code before committing.
- Use `lib/fixtures.ts` (`signIn`, `createBoard`, `createNote`, ...) and `lib/client.ts`
  (`client.action(ACTIONS.x, args)`, `client.get(path)`). Add new actions to `ACTIONS`.
- To simulate data written before a fix, plant it with `db` (`lib/db.ts`) instead of the API.
- Keep scenarios independent of each other: create the boards/notes each test needs instead of
  reusing ones another test attacks.
- Server actions are found through the dev server's action manifest. If a call fails with
  "not compiled yet", request a page that uses the action first (or add it to the warm-up list in
  `globalSetup.ts`).
