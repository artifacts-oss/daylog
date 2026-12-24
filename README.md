# daylog

**English** | [Español](README.es.md) | [Français](README.fr.md) | [Deutsch](README.de.md)

![daylog_portrait](resources/readme_logo.png)

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=artifacts-oss_daylog&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=artifacts-oss_daylog)
[![Docker Pulls](https://img.shields.io/docker/pulls/davidartifacts/daylog)](https://hub.docker.com/r/davidartifacts/daylog)

✨ A board based simple text and markdown notes web application.

### Stable version

If you want to use the stable version of daylog, you can find it [here](https://github.com/artifacts-oss/daylog/releases). Keep in mind that main branch is always in development and may not be stable.

### Changelog

See what's new in each release in the [daylog changelog](https://daylog-changelog.artifacts.mx).

### Who is it for?

**Privacy-conscious individuals**

- Want a Notion/Obsidian-style notes app, but on their own server instead of a third-party cloud.
- Opt-in AES-256 encryption + 2FA for sensitive data (personal journal, credentials, ideas).

**Small teams / self-hosters**

- Homelabbers and devs already running their stack (Postgres + Redis) who want full control.
- Live multi-user editing for shared team notes without relying on a SaaS.

**Concrete use cases**

- Internal knowledge base for a startup that doesn't want to pay for Notion/Confluence.
- Self-hosted project wiki and boards.
- Personal journal or second brain with occasional public sharing via links (password + expiry).

### Features

- **Self-Hosting:** daylog is a pure Next.js application, allowing you to host it on your own server or preferred hosting service.
- **Multi-user:** daylog is multi-user, allowing you to create multiple accounts and manage your own data.
- **Boards:** daylog is board-based, giving you the flexibility to organize notes by context, projects, or as folders.
- **Notes:** Your notes can be simple text or formatted using Markdown.
- **Editor:** daylog includes a Markdown editor with essential formatting options, perfect for beginners.
- **Search:** Easily find notes or boards with a single keyword using the built-in search feature.
- **Dark/Light mode:** daylog supports both dark and light modes, making it easy on the eyes.
- **Responsive design:** daylog is designed to be responsive and works well on both desktop and mobile devices.
- **Unsplash integration:** daylog includes a built-in image search feature using Unsplash, allowing you to easily find and insert images into your notes.
- **2FA:** daylog includes a built-in 2FA feature, allowing you to add an extra layer of security to your account.
- **S3 integration:** daylog includes a built-in s3 integration feature, allowing you to store your notes and boards uploaded images in a cloud storage service.
- **Real-time collaboration:** Multiple users can edit the same note live, with presence indicators showing who's editing.
- **Field encryption:** Opt-in AES-256-GCM encryption for your board and note content, with the key derived from your password.
- **Version history:** Every note change is tracked, so you can browse past versions and comment on them.
- **Public sharing:** Share notes via public links with optional password protection, expiry dates, and view tracking.
- **Shared boards:** Share boards with other users and collaborate within a community space.
- **Internationalization:** Available in English, Spanish, French, and German.
- **Landing page:** Optional public product page at `/landing`, enabled with `LANDING_PAGE_ENABLED='true'` in `.env`.

### Demo

A walkthrough of the full flow: creating a board, creating a note, editing the note, and sharing it, ending on the shared note's public page with password protection.

https://github.com/user-attachments/assets/200c1a5f-0819-42dd-98b4-a6e1f067a365

### Production Installation (Docker Compose)

1. **Download docker-compose.yml file:**

```bash
wget https://github.com/artifacts-oss/daylog/releases/latest/download/docker-compose.yml
```

2. **Setup .env file:**

Download the .env.example file and rename it to .env.

```bash
wget https://github.com/artifacts-oss/daylog/releases/latest/download/default.env.example -O .env
```

Replace the placeholder passwords and generate the encryption master key (on macOS use `sed -i ''`):

```bash
sed -i \
  -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" \
  -e "s|^REDIS_PASSWORD=.*|REDIS_PASSWORD=$(openssl rand -hex 24)|" \
  -e "s|^#ENCRYPTION_MASTER_KEY=.*|ENCRYPTION_MASTER_KEY='$(openssl rand -hex 32)'|" \
  .env
```

Set `NEXT_PUBLIC_APP_URL` to the URL users will open (e.g. `https://notes.example.com`). Keep a backup of
`.env`: the database password and `ENCRYPTION_MASTER_KEY` cannot be recovered from the running instance.

3. **Run docker compose:**

```bash
docker compose up -d
```

PostgreSQL and Redis are only reachable by the app over the compose network; their ports are not published
on the host. Put daylog behind a reverse proxy with HTTPS (see [SECURITY.md](SECURITY.md#security-model)).

> **Upgrading from 1.4.0 or earlier:** Redis now requires a password. Add `REDIS_PASSWORD=<random value>` to
> your `.env` and change `REDIS_URL` to `redis://:${REDIS_PASSWORD}@redis:6379`, otherwise
> `docker compose up` stops with `required variable REDIS_PASSWORD is missing a value`.
> Do not change `POSTGRES_PASSWORD` of an existing installation: the database keeps the password it was created with.

### Production Installation (Docker Hub)

To install and run daylog in a production environment using docker, follow these steps:

1. **Create a docker network:**

```bash
docker network create daylog-net
```

2. **Run a postgres container:**

```bash
docker run -d \
--name daylog-db \
--network daylog-net \
-e POSTGRES_USER=postgres \
-e POSTGRES_PASSWORD=<postgres-password> \
-e POSTGRES_DB=daylog \
-v daylog_data:/var/lib/postgresql/data \
postgres:16
```

3. **Run a redis container:**

```bash
docker run -d \
--name daylog-redis \
--network daylog-net \
-v daylog_redis:/data \
redis:7-alpine redis-server --requirepass <redis-password>
```

Replace `<postgres-password>` and `<redis-password>` with long random values (`openssl rand -hex 24`).
Neither container publishes a port: only daylog reaches them through `daylog-net`.

4. **Run daylog container:**

```bash
docker run -d \
 --name daylog \
 --network daylog-net \
 -p 3000:3000 \
 -v daylog_storage:/app/storage \
 -e DATABASE_URL='postgresql://postgres:<postgres-password>@daylog-db:5432/daylog?schema=public' \
 -e REDIS_URL='redis://:<redis-password>@daylog-redis:6379' \
 -e NEXT_PUBLIC_APP_URL=https://notes.example.com \
 -e ENCRYPTION_MASTER_KEY='<encryption-key>' \
 -e ENVIRONMENT=production \
 -e STORAGE_PATH=/app/storage \
 davidartifacts/daylog:latest
```

Replace `<encryption-key>` with the output of `openssl rand -hex 32`, generated once and kept: it must stay the same across restarts and upgrades.

### Production Installation (npm)

To install and run daylog in a production environment, follow these steps:

1. **Clone the repository:**

```bash
git clone https://github.com/artifacts-oss/daylog.git
cd daylog
```

2. **Install dependencies:**

```bash
npm install
```

3. **Set up environment variables:**
   Copy `.env.example` and setup your own variables. **Important:** daylog uses PostgreSQL: the Prisma schema and migrations are written for it, so set `DATABASE_URL` to a PostgreSQL [connection string](https://www.prisma.io/docs/orm/reference/connection-urls). daylog also requires a **Redis** instance for real-time collaboration — set `REDIS_URL` (e.g. `redis://localhost:6379`).

4. **Initialize the Prisma database:**

```bash
npx prisma migrate deploy
npx prisma generate
```

5. **Build the application:**

```bash
npm run build
```

6. **Start the application:**

```bash
npm start
```

7. **(optional) Configure a process manager:**
   Use a process manager like PM2 to keep your application running:

```bash
npm install -g pm2
pm2 start npm --name "daylog" -- start
pm2 save
pm2 startup
```

8. **Set up a reverse proxy:**
   Configure a reverse proxy using Nginx or another web server to forward requests to your Node.js application.

9. **Secure your application:**
    Serve it over HTTPS, keep PostgreSQL and Redis off the public network, and set `ENCRYPTION_MASTER_KEY`
    (`openssl rand -hex 32`) to enable field encryption. daylog already sends a Content-Security-Policy and the
    other security headers. See [SECURITY.md](SECURITY.md#security-model).

Your daylog application should now be running in a production environment.

### One-click Deploy (Coolify, Dokploy)

Ready-made templates for self-hosted PaaS live in [`deploy/`](deploy/README.md): paste the Coolify compose
file or import the Dokploy template, and daylog, PostgreSQL and Redis are deployed with generated secrets.

### Initial Setup

Go to `http://localhost:3000/register/init` to create an admin user.

After creating the admin user, you can log in using the credentials you just created.

To skip that page, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (and optionally `ADMIN_NAME`) before the first
start: the admin account is created on start-up and `/register/init` redirects to the login. They are only read
while no admin exists, so changing the password later in the app is safe. On a server reachable from the
internet, set `SETUP_TOKEN` too: `/register/init` then asks for it, so nobody else can claim the instance first.

Check the `.env` file to see the available environment variables.

### TODOs

- [x] Improve grammar 📖
- [x] Enhance MD editor 🖊
- [x] Improve user security (data encryption, account recovery, email verification) 🔐
- [x] Create breadcrumbs navigation 🚢
- [x] Create public link sharing option ✉
- [x] Create shared boards 📰
- [x] Improve production deployment instructions 🛠
- [ ] And many more cool features in the future 🚀...

### Built with

- [NextJS](https://nextjs.org/)
- [Prisma ORM](https://www.prisma.io/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Radix UI](https://www.radix-ui.com/)
- [Framer Motion](https://www.framer.com/motion/)
- [Lucide Icons](https://lucide.dev/)
- [Marked](https://github.com/markedjs/marked)
- [Zod](https://github.com/colinhacks/zod)
- [Nodemailer](https://github.com/nodemailer/nodemailer)
- [Crypto](https://nodejs.org/api/crypto.html)
- [Sharp](https://github.com/lovell/sharp)

### External components

- [qrcode.react](https://github.com/zpao/qrcode.react)
- [relative-time-element](https://github.com/github/relative-time-element)
- [input-otp](https://github.com/guilhermerodz/input-otp)
- [react-md-editor](https://github.com/uiw/react-md-editor)
- [rehype-sanitize](https://github.com/rehypejs/rehype-sanitize)

### Local Development

The app runs on your machine with `npm run dev`; PostgreSQL and Redis run in Docker, published on loopback only.

1. **Install dependencies and create `.env`:**

```bash
npm install
cp .env.example .env
```

2. **Point `.env` at the local services:**
   set `ENVIRONMENT='development'` and `POSTGRES_HOST=localhost`, and use the local development `REDIS_URL`
   (`redis://localhost:6379`, listed in `.env.example`).

3. **Start PostgreSQL and Redis:**

```bash
docker compose -f docker-compose.dev.yml up -d
```

`docker-compose.dev.yml` binds both to `127.0.0.1` and reads `POSTGRES_*` from `.env`; its Redis has no password.
(The production `docker-compose.yml` publishes neither port: if you run the app against it instead, uncomment
the `127.0.0.1` port mappings of `db` and `redis` there and use the password-protected `REDIS_URL`.)

4. **Initialize the Prisma database:**

```bash
npx prisma migrate deploy
npx prisma generate
```

5. **Run the development server:**

```bash
npm run dev
```

Your daylog application should now be running locally at `http://localhost:3000`.

### Running Tests

To run tests for the daylog application, use the following command:

```bash
npm run test
```

This will execute the test suite and provide feedback on the application's functionality.

### Security

Found a vulnerability? Please report it privately as described in [SECURITY.md](SECURITY.md); do not open a
public issue. The same file explains the security model (what field encryption does and does not protect)
and how to harden a deployment.

### Disclaimer

This project is provided "as is" without warranty of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose, and noninfringement. In no event shall the authors or copyright holders be liable for any claim, damages, or other liability, whether in an action of contract, tort, or otherwise, arising from, out of, or in connection with the software or the use or other dealings in the software.

### License

This project is licensed under the Apache-2.0 License. See the [LICENSE](LICENSE) file for details.

### About The Author

Hi! I'm David, and I'm glad to have you in this repo. This is my first open-source project, and there's still a lot of work to do to enhance the user experience and implement new features I have in mind.

Feel free to use it as your personal note-taking app or share it with your friends, colleagues, and family. I’d truly appreciate any feedback to improve the code in this repo or any kind of collaboration.

### Donations

Money is not the best reward—your time and collaboration are. However, if you'd like to support me [(the author)](https://github.com/artifacts-dav), you can make a donation to keep me motivated and hydrated (with some coffee, of course) at:

<a href="https://www.buymeacoffee.com/davidartifacts" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 30px !important;width: 109px !important;" ></a>

**Thank you!** ❤
