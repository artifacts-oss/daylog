# daylog

[English](README.md) | [Español](README.es.md) | [Français](README.fr.md) | **Deutsch**

![daylog_portrait](resources/readme_logo.png)

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=artifacts-oss_daylog&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=artifacts-oss_daylog)
[![Docker Pulls](https://img.shields.io/docker/pulls/davidartifacts/daylog)](https://hub.docker.com/r/davidartifacts/daylog)

✨ Eine einfache, boardbasierte Web-App für Text- und Markdown-Notizen.

> Dies ist eine Übersetzung der [englischen README](README.md), die maßgeblich ist: Bei Abweichungen gilt die englische Version.

### Stabile Version

Wenn du die stabile Version von daylog nutzen möchtest, findest du sie [hier](https://github.com/artifacts-oss/daylog/releases). Beachte, dass der main-Branch ständig in Entwicklung ist und nicht stabil sein muss.

### Änderungsprotokoll

Die Neuerungen jeder Version findest du im [Changelog von daylog](https://daylog-changelog.artifacts.mx).

### Für wen ist es gedacht?

**Datenschutzbewusste Menschen**

- Wollen eine Notiz-App im Stil von Notion/Obsidian, aber auf dem eigenen Server statt in der Cloud eines Drittanbieters.
- Optionale AES-256-Verschlüsselung + 2FA für sensible Daten (persönliches Tagebuch, Zugangsdaten, Ideen).

**Kleine Teams / Self-Hoster**

- Homelabber und Entwickler, die ihren eigenen Stack (Postgres + Redis) betreiben und die volle Kontrolle wollen.
- Live-Bearbeitung durch mehrere Nutzer für gemeinsame Team-Notizen, ohne von einem SaaS abhängig zu sein.

**Konkrete Anwendungsfälle**

- Interne Wissensdatenbank für ein Startup, das nicht für Notion/Confluence bezahlen will.
- Selbst gehostetes Projekt-Wiki und Boards.
- Persönliches Tagebuch oder Second Brain mit gelegentlichem öffentlichem Teilen über Links (Passwort + Ablaufdatum).

### Funktionen

- **Self-Hosting:** daylog ist eine reine Next.js-Anwendung, die du auf deinem eigenen Server oder bei deinem bevorzugten Hoster betreiben kannst.
- **Mehrbenutzerfähig:** daylog unterstützt mehrere Konten, jedes verwaltet seine eigenen Daten.
- **Boards:** daylog ist boardbasiert und gibt dir die Freiheit, Notizen nach Kontext, Projekt oder wie Ordner zu organisieren.
- **Notizen:** Deine Notizen können einfacher Text sein oder mit Markdown formatiert werden.
- **Editor:** daylog enthält einen Markdown-Editor mit den wichtigsten Formatierungsoptionen, ideal für Einsteiger.
- **Suche:** Finde Notizen oder Boards mit einem einzigen Suchbegriff über die integrierte Suche.
- **Dunkler/heller Modus:** daylog unterstützt einen dunklen und einen hellen Modus, angenehm für die Augen.
- **Responsives Design:** daylog passt sich an und funktioniert gut auf Desktop und Mobilgeräten.
- **Unsplash-Integration:** daylog enthält eine Bildersuche über Unsplash, mit der du ganz einfach Bilder finden und in deine Notizen einfügen kannst.
- **2FA:** daylog bietet eine integrierte Zwei-Faktor-Authentifizierung als zusätzliche Sicherheitsebene für dein Konto.
- **S3-Integration:** daylog kann die in deinen Notizen und Boards hochgeladenen Bilder in einem S3-kompatiblen Cloud-Speicher ablegen.
- **Echtzeit-Zusammenarbeit:** Mehrere Nutzer können dieselbe Notiz live bearbeiten, mit Präsenzanzeigen, die zeigen, wer gerade bearbeitet.
- **Feldverschlüsselung:** Optionale AES-256-GCM-Verschlüsselung der Inhalte deiner Boards und Notizen, mit einem aus deinem Passwort abgeleiteten Schlüssel.
- **Versionsverlauf:** Jede Änderung an einer Notiz wird erfasst, sodass du frühere Versionen durchsehen und kommentieren kannst.
- **Öffentliches Teilen:** Teile Notizen über öffentliche Links mit optionalem Passwortschutz, Ablaufdatum und Aufruf-Tracking.
- **Geteilte Boards:** Teile Boards mit anderen Nutzern und arbeite in einem Community-Bereich zusammen.
- **Internationalisierung:** Verfügbar auf Englisch, Spanisch, Französisch und Deutsch.
- **Landingpage:** Optionale öffentliche Produktseite unter `/landing`, aktiviert mit `LANDING_PAGE_ENABLED='true'` in `.env`.

### Demo

Ein Durchlauf des gesamten Ablaufs: ein Board anlegen, eine Notiz erstellen, sie bearbeiten und teilen, bis zur öffentlichen, passwortgeschützten Seite der geteilten Notiz.

https://github.com/user-attachments/assets/200c1a5f-0819-42dd-98b4-a6e1f067a365

### Produktionsinstallation (Docker Compose)

1. **Lade die Datei docker-compose.yml herunter:**

```bash
wget https://github.com/artifacts-oss/daylog/releases/latest/download/docker-compose.yml
```

2. **Richte die .env-Datei ein:**

Lade die Datei .env.example herunter und benenne sie in .env um.

```bash
wget https://github.com/artifacts-oss/daylog/releases/latest/download/default.env.example -O .env
```

Ersetze die Platzhalter-Passwörter und erzeuge den Verschlüsselungs-Hauptschlüssel (unter macOS `sed -i ''` verwenden):

```bash
sed -i \
  -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" \
  -e "s|^REDIS_PASSWORD=.*|REDIS_PASSWORD=$(openssl rand -hex 24)|" \
  -e "s|^#ENCRYPTION_MASTER_KEY=.*|ENCRYPTION_MASTER_KEY='$(openssl rand -hex 32)'|" \
  .env
```

Setze `NEXT_PUBLIC_APP_URL` auf die URL, die Nutzer öffnen (z. B. `https://notes.example.com`). Bewahre eine Sicherung
von `.env` auf: Das Datenbankpasswort und `ENCRYPTION_MASTER_KEY` lassen sich aus der laufenden Instanz nicht wiederherstellen.

3. **Starte docker compose:**

```bash
docker compose up -d
```

PostgreSQL und Redis sind nur für die App über das Compose-Netzwerk erreichbar; ihre Ports werden nicht auf dem Host
veröffentlicht. Betreibe daylog hinter einem Reverse Proxy mit HTTPS (siehe [SECURITY.md](SECURITY.md#security-model)).

> **Upgrade von 1.4.0 oder älter:** Redis erfordert jetzt ein Passwort. Füge `REDIS_PASSWORD=<Zufallswert>` zu
> deiner `.env` hinzu und ändere `REDIS_URL` in `redis://:${REDIS_PASSWORD}@redis:6379`, sonst bricht `docker compose up`
> mit `required variable REDIS_PASSWORD is missing a value` ab.
> Ändere `POSTGRES_PASSWORD` einer bestehenden Installation nicht: Die Datenbank behält das Passwort, mit dem sie erstellt wurde.

### Produktionsinstallation (Docker Hub)

Um daylog mit Docker in einer Produktionsumgebung zu installieren und auszuführen, folge diesen Schritten:

1. **Erstelle ein Docker-Netzwerk:**

```bash
docker network create daylog-net
```

2. **Starte einen Postgres-Container:**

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

3. **Starte einen Redis-Container:**

```bash
docker run -d \
--name daylog-redis \
--network daylog-net \
-v daylog_redis:/data \
redis:7-alpine redis-server --requirepass <redis-password>
```

Ersetze `<postgres-password>` und `<redis-password>` durch lange Zufallswerte (`openssl rand -hex 24`).
Keiner der beiden Container veröffentlicht einen Port: Nur daylog erreicht sie über `daylog-net`.

4. **Starte den daylog-Container:**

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

Ersetze `<encryption-key>` durch die Ausgabe von `openssl rand -hex 32`, einmal erzeugt und aufbewahrt: Der Wert muss bei jedem Neustart und Upgrade gleich bleiben.

### Produktionsinstallation (npm)

Um daylog in einer Produktionsumgebung zu installieren und auszuführen, folge diesen Schritten:

1. **Klone das Repository:**

```bash
git clone https://github.com/artifacts-oss/daylog.git
cd daylog
```

2. **Installiere die Abhängigkeiten:**

```bash
npm install
```

3. **Richte die Umgebungsvariablen ein:**
   Kopiere `.env.example` und setze deine eigenen Variablen. **Wichtig:** daylog verwendet PostgreSQL: Das Prisma-Schema und die Migrationen sind dafür geschrieben, setze `DATABASE_URL` also auf einen PostgreSQL-[Connection-String](https://www.prisma.io/docs/orm/reference/connection-urls). daylog benötigt außerdem eine **Redis**-Instanz für die Echtzeit-Zusammenarbeit: Setze `REDIS_URL` (z. B. `redis://localhost:6379`).

4. **Initialisiere die Prisma-Datenbank:**

```bash
npx prisma migrate deploy
npx prisma generate
```

5. **Baue die Anwendung:**

```bash
npm run build
```

6. **Starte die Anwendung:**

```bash
npm start
```

7. **(optional) Richte einen Prozessmanager ein:**
   Verwende einen Prozessmanager wie PM2, damit deine Anwendung weiterläuft:

```bash
npm install -g pm2
pm2 start npm --name "daylog" -- start
pm2 save
pm2 startup
```

8. **Richte einen Reverse Proxy ein:**
   Konfiguriere einen Reverse Proxy mit Nginx oder einem anderen Webserver, der Anfragen an deine Node.js-Anwendung weiterleitet.

9. **Sichere deine Anwendung ab:**
    Liefere sie über HTTPS aus, halte PostgreSQL und Redis aus dem öffentlichen Netz fern und setze `ENCRYPTION_MASTER_KEY`
    (`openssl rand -hex 32`), um die Feldverschlüsselung zu aktivieren. daylog sendet bereits eine Content-Security-Policy und die
    übrigen Sicherheits-Header. Siehe [SECURITY.md](SECURITY.md#security-model).

Deine daylog-Anwendung sollte jetzt in einer Produktionsumgebung laufen.

### Ein-Klick-Deployment (Coolify, Dokploy)

Fertige Templates für selbst gehostete PaaS liegen in [`deploy/`](deploy/README.de.md): Füge die Coolify-Compose-Datei ein
oder importiere das Dokploy-Template, und daylog, PostgreSQL und Redis werden mit generierten Secrets bereitgestellt.

### Ersteinrichtung

Öffne `http://localhost:3000/register/init`, um einen Admin-Benutzer anzulegen.

Nachdem du den Admin angelegt hast, kannst du dich mit den eben erstellten Zugangsdaten anmelden.

Um diese Seite zu überspringen, setze `ADMIN_EMAIL` und `ADMIN_PASSWORD` (und optional `ADMIN_NAME`) vor dem ersten
Start: Das Admin-Konto wird beim Start angelegt und `/register/init` leitet zur Anmeldung weiter. Die Variablen werden nur gelesen,
solange noch kein Admin existiert, du kannst das Passwort später also gefahrlos in der App ändern. Auf einem aus dem Internet
erreichbaren Server setze zusätzlich `SETUP_TOKEN`: `/register/init` fragt dann danach, sodass niemand sonst die Instanz vor dir übernehmen kann.

In der `.env`-Datei findest du die verfügbaren Umgebungsvariablen.

### TODOs

- [x] Formulierungen verbessern 📖
- [x] MD-Editor verbessern 🖊
- [x] Sicherheit der Nutzer verbessern (Datenverschlüsselung, Kontowiederherstellung, E-Mail-Verifizierung) 🔐
- [x] Breadcrumb-Navigation erstellen 🚢
- [x] Teilen per öffentlichem Link ermöglichen ✉
- [x] Geteilte Boards erstellen 📰
- [x] Anleitung für das Produktions-Deployment verbessern 🛠
- [ ] Und viele weitere coole Funktionen in der Zukunft 🚀...

### Erstellt mit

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

### Externe Komponenten

- [qrcode.react](https://github.com/zpao/qrcode.react)
- [relative-time-element](https://github.com/github/relative-time-element)
- [input-otp](https://github.com/guilhermerodz/input-otp)
- [react-md-editor](https://github.com/uiw/react-md-editor)
- [rehype-sanitize](https://github.com/rehypejs/rehype-sanitize)

### Lokale Entwicklung

Die App läuft auf deinem Rechner mit `npm run dev`; PostgreSQL und Redis laufen in Docker und sind nur auf Loopback veröffentlicht.

1. **Installiere die Abhängigkeiten und erstelle `.env`:**

```bash
npm install
cp .env.example .env
```

2. **Richte `.env` auf die lokalen Dienste aus:**
   Setze `ENVIRONMENT='development'` und `POSTGRES_HOST=localhost` und verwende die lokale Entwicklungs-`REDIS_URL`
   (`redis://localhost:6379`, in `.env.example` aufgeführt).

3. **Starte PostgreSQL und Redis:**

```bash
docker compose -f docker-compose.dev.yml up -d
```

`docker-compose.dev.yml` bindet beide an `127.0.0.1` und liest `POSTGRES_*` aus `.env`; sein Redis hat kein Passwort.
(Die Produktions-`docker-compose.yml` veröffentlicht keinen der beiden Ports: Wenn du die App stattdessen dagegen laufen lässt,
kommentiere dort die `127.0.0.1`-Port-Mappings von `db` und `redis` ein und verwende die passwortgeschützte `REDIS_URL`.)

4. **Initialisiere die Prisma-Datenbank:**

```bash
npx prisma migrate deploy
npx prisma generate
```

5. **Starte den Entwicklungsserver:**

```bash
npm run dev
```

Deine daylog-Anwendung sollte jetzt lokal unter `http://localhost:3000` laufen.

### Tests ausführen

Um die Tests von daylog auszuführen, verwende folgenden Befehl:

```bash
npm run test
```

Damit wird die Testsuite ausgeführt und zeigt, ob die Anwendung wie erwartet funktioniert.

### Sicherheit

Eine Schwachstelle gefunden? Melde sie bitte vertraulich, wie in [SECURITY.md](SECURITY.md) beschrieben; eröffne kein
öffentliches Issue. Dieselbe Datei erklärt das Sicherheitsmodell (was die Feldverschlüsselung schützt und was nicht)
und wie man ein Deployment absichert.

### Haftungsausschluss

Dieses Projekt wird „wie besehen“ bereitgestellt, ohne jegliche ausdrückliche oder stillschweigende Gewährleistung, einschließlich, aber nicht beschränkt auf die Gewährleistung der Marktgängigkeit, der Eignung für einen bestimmten Zweck und der Nichtverletzung von Rechten. In keinem Fall haften die Autoren oder Urheberrechtsinhaber für Ansprüche, Schäden oder sonstige Haftung, sei es aus Vertrag, unerlaubter Handlung oder anderweitig, die sich aus der Software, ihrer Nutzung oder sonstigem Umgang mit der Software ergeben oder damit in Zusammenhang stehen.

### Lizenz

Dieses Projekt steht unter der Apache-2.0-Lizenz. Details findest du in der Datei [LICENSE](LICENSE).

### Über den Autor

Hallo! Ich bin David und freue mich, dass du in dieses Repository gefunden hast. Das ist mein erstes Open-Source-Projekt, und es gibt noch viel zu tun, um die Nutzererfahrung zu verbessern und die neuen Funktionen umzusetzen, die ich im Kopf habe.

Nutze es gerne als deine persönliche Notiz-App oder teile es mit Freunden, Kollegen und Familie. Ich freue mich sehr über jedes Feedback zur Verbesserung des Codes in diesem Repository und über jede Art der Zusammenarbeit.

### Spenden

Geld ist nicht die beste Belohnung, deine Zeit und deine Mitarbeit sind es. Wenn du mich [(den Autor)](https://github.com/artifacts-dav) trotzdem unterstützen möchtest, kannst du spenden, damit ich motiviert und gut versorgt bleibe (natürlich mit etwas Kaffee):

<a href="https://www.buymeacoffee.com/davidartifacts" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 30px !important;width: 109px !important;" ></a>

**Danke!** ❤
