# Deploy templates

One-click templates for self-hosted PaaS. Each one deploys daylog, PostgreSQL 16 and Redis 7 with
generated passwords, an `ENCRYPTION_MASTER_KEY`, a `SETUP_TOKEN` and persistent volumes for the database,
Redis and uploaded files (`/app/storage`).

| Platform | Files | How to use |
| --- | --- | --- |
| [Coolify](https://coolify.io) | [`coolify/docker-compose.yml`](coolify/docker-compose.yml) | Paste into **Docker Compose Empty**, or deploy this repository with the Docker Compose build pack |
| [Dokploy](https://dokploy.com) | [`dokploy/daylog/`](dokploy/daylog) | Import the template, or create a Compose service from these files |

The image is `davidartifacts/daylog` for `linux/amd64` and `linux/arm64`. The release workflow updates the
tag in these files on every release. Templates need a release that includes `/api/v1/health`,
`ADMIN_EMAIL`/`ADMIN_PASSWORD` and `SETUP_TOKEN` (the release after v1.4.0).

## First admin

Choose one before the first deploy:

- **From the environment (no setup page):** set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (optionally `ADMIN_NAME`).
  The account is created when the app starts, `/register/init` redirects to the login, and you sign in with
  those credentials. The password needs 8+ characters (surrounding spaces are ignored) with an ASCII letter (a-z, A-Z), a number and a special character; if it
  does not meet that, the app log says which variable was rejected and the setup page is shown instead.
  The variables are only read while no admin exists, so you can change the password in the app afterwards
  (or clear the variables).
- **From the setup page:** leave them empty, open the app, and enter the generated `SETUP_TOKEN`
  (shown in the platform's environment variables) together with the admin's name, e-mail and password.
  Without the token nobody can claim the instance, even though its URL is public from the first second.

## Coolify

1. **Projects → (project) → + New → Docker Compose Empty**, paste
   [`coolify/docker-compose.yml`](coolify/docker-compose.yml) and save.
2. Coolify generates the database user and password, the Redis password, `ENCRYPTION_MASTER_KEY`
   (`SERVICE_HEX_64_ENCRYPTION`), `SETUP_TOKEN` (`SERVICE_PASSWORD_64_SETUPTOKEN`) and the URL
   (`SERVICE_URL_DAYLOG_3000`).
3. Under **Environment Variables**, set `ADMIN_EMAIL` / `ADMIN_PASSWORD` if you want to skip the setup page,
   and the optional SMTP, S3 and Unsplash variables.
4. Set your domain on the `daylog` service (with `https://`) and **Deploy**. The service turns healthy once
   migrations have run and `/api/v1/health` answers.

Alternative: **+ New → Public Repository** with this repository, build pack **Docker Compose** and
compose location `/deploy/coolify/docker-compose.yml`.

Coolify copies a template when the resource is created: to update, change the image tag in the service's
compose file and redeploy.

## Dokploy

1. Create a **Compose** service, open **Advanced → Import**, and paste the template's Base64 configuration
   (from the Dokploy template catalog or a template preview). Without the catalog, use **Raw** with
   [`dokploy/daylog/docker-compose.yml`](dokploy/daylog/docker-compose.yml) and copy the `env` entries from
   [`template.toml`](dokploy/daylog/template.toml) into **Environment**, replacing the `${...}` helpers with
   values from `openssl rand -hex 16` (passwords), `openssl rand -hex 32` (`ENCRYPTION_MASTER_KEY`) and
   `openssl rand -hex 24` (`SETUP_TOKEN`).
2. Set `ADMIN_EMAIL` / `ADMIN_PASSWORD` in **Environment** if you want to skip the setup page.
3. Add a domain for the `daylog` service on port 3000 and **Deploy**.

To submit the template to the catalog, copy `dokploy/daylog/` to `blueprints/daylog/` in
[Dokploy/templates](https://github.com/Dokploy/templates) and open a pull request.

## HTTPS and the public URL

`NEXT_PUBLIC_APP_URL` must be the URL users open (Coolify fills it from the service domain; in Dokploy it is
`APP_URL`). It is used for password-reset links and the allowed CORS origin, and it decides the cookie mode:

- `https://…`: session, CSRF and share cookies are `Secure` (production).
- `http://…` (e.g. the generated `sslip.io` / `traefik.me` domains): cookies are sent without `Secure`,
  otherwise browsers would drop them and sign-in would fail. Use this only to try the instance: switch the
  domain and the variable to `https://` before using it for real.

## Backups

Back up the `daylog-postgres` and `daylog-storage` volumes, and keep a copy of `ENCRYPTION_MASTER_KEY`:
if it changes, users who enabled encryption cannot read their content until they sign out and in again. With S3 configured, uploads go to the bucket instead of
`daylog-storage`.
