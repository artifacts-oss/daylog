# Deploy-Templates

[English](README.md) | [Español](README.es.md) | [Français](README.fr.md) | **Deutsch**

> Dies ist eine Übersetzung der [englischen README](README.md), die maßgeblich ist: Bei Abweichungen gilt die englische Fassung.

One-Click-Templates für selbst gehostete PaaS. Jedes stellt daylog, PostgreSQL 16 und Redis 7 bereit, mit
generierten Passwörtern, einem `ENCRYPTION_MASTER_KEY`, einem `SETUP_TOKEN` und persistenten Volumes für die Datenbank,
Redis und hochgeladene Dateien (`/app/storage`).

| Plattform | Dateien | Verwendung |
| --- | --- | --- |
| [Coolify](https://coolify.io) | [`coolify/docker-compose.yml`](coolify/docker-compose.yml) | In **Docker Compose Empty** einfügen, oder dieses Repository mit dem Docker-Compose-Build-Pack bereitstellen |
| [Dokploy](https://dokploy.com) | [`dokploy/daylog/`](dokploy/daylog) | Aus dem Template-Katalog bereitstellen, oder einen Compose-Service aus diesen Dateien erstellen |

Das Image ist `davidartifacts/daylog` (`linux/amd64` und `linux/arm64`), festgelegt auf das neueste Release.
Die Templates erfordern **daylog 1.5.0 oder neuer**: 1.4.0 und älter haben kein `/api/v1/health` (der Container wird nie
healthy) und ignorieren `ADMIN_EMAIL`, `ADMIN_PASSWORD` und `SETUP_TOKEN` (wer `/register/init` zuerst öffnet, wird Admin).
Ist der Image-Tag `v1.4.0` oder niedriger, stelle sie nicht bereit.

## Erster Admin

Wähle vor dem ersten Deploy eine Variante:

- **Aus der Umgebung (ohne Einrichtungsseite):** Setze `ADMIN_EMAIL` und `ADMIN_PASSWORD` (optional `ADMIN_NAME`).
  Das Konto wird beim Start der App angelegt, `/register/init` leitet zum Login weiter, und du meldest dich mit diesen
  Zugangsdaten an. Das Passwort braucht mindestens 8 Zeichen (Leerzeichen am Anfang und Ende werden ignoriert) mit einem
  ASCII-Buchstaben (a-z, A-Z), einer Ziffer und einem Sonderzeichen; erfüllt es das nicht, nennt das App-Log die
  abgelehnte Variable, und stattdessen wird die Einrichtungsseite angezeigt. Die Variablen werden nur gelesen, solange
  kein Admin existiert, daher kannst du das Passwort danach in der App ändern (oder die Variablen leeren).
- **Über die Einrichtungsseite:** Lass sie leer, öffne die App und gib den generierten `SETUP_TOKEN`
  (in den Umgebungsvariablen der Plattform sichtbar) zusammen mit Name, E-Mail und Passwort des Admins ein.
  Ohne den Token kann niemand die Instanz übernehmen, auch wenn ihre URL ab der ersten Sekunde öffentlich ist.

## Coolify

1. **Projects → (Projekt) → + New → Docker Compose Empty**,
   [`coolify/docker-compose.yml`](coolify/docker-compose.yml) einfügen und speichern.
2. Coolify generiert Datenbank-Benutzer und -Passwort, das Redis-Passwort, `ENCRYPTION_MASTER_KEY`
   (`SERVICE_HEX_64_ENCRYPTION`), `SETUP_TOKEN` (`SERVICE_PASSWORD_64_SETUPTOKEN`) und die URL
   (`SERVICE_URL_DAYLOG_3000`).
3. Setze unter **Environment Variables** `ADMIN_EMAIL` / `ADMIN_PASSWORD`, wenn du die Einrichtungsseite überspringen
   willst, sowie die optionalen SMTP-, S3- und Unsplash-Variablen.
4. Weise dem Service `daylog` deine Domain zu (mit `https://`) und klicke auf **Deploy**. Der Service wird healthy,
   sobald die Migrationen gelaufen sind und `/api/v1/health` antwortet.

Alternative: **+ New → Public Repository** mit diesem Repository, Build-Pack **Docker Compose** und
Compose Location `/deploy/coolify/docker-compose.yml`.

Coolify kopiert ein Template beim Anlegen der Ressource: Zum Aktualisieren den Image-Tag in der Compose-Datei des
Services ändern und neu deployen.

## Dokploy

1. Wenn daylog in deinem Dokploy-Template-Katalog ist (**Create Service → Template**), stelle es von dort bereit:
   Passwörter und Schlüssel werden für dich generiert. Andernfalls erstelle einen **Compose**-Service, wähle **Raw**, füge
   [`dokploy/daylog/docker-compose.yml`](dokploy/daylog/docker-compose.yml) ein und übernimm die `env`-Einträge aus
   [`template.toml`](dokploy/daylog/template.toml) in **Environment**, wobei du die `${...}`-Helper durch Werte aus
   `openssl rand -hex 16` (Passwörter), `openssl rand -hex 32` (`ENCRYPTION_MASTER_KEY`) und
   `openssl rand -hex 24` (`SETUP_TOKEN`) ersetzt.
2. Setze `ADMIN_EMAIL` / `ADMIN_PASSWORD` in **Environment**, wenn du die Einrichtungsseite überspringen willst.
3. Füge eine Domain für den Service `daylog` auf Port 3000 hinzu und klicke auf **Deploy**.

## HTTPS und die öffentliche URL

`NEXT_PUBLIC_APP_URL` muss die URL sein, die Benutzer öffnen (Coolify füllt sie aus der Service-Domain; in Dokploy ist es
`APP_URL`). Sie wird für Links zum Zurücksetzen des Passworts und den erlaubten CORS-Origin verwendet und bestimmt den
Cookie-Modus:

- `https://…`: Session-, CSRF- und Freigabe-Cookies sind `Secure` (Produktion).
- `http://…` (z. B. die generierten Domains `sslip.io` / `traefik.me`): Cookies werden ohne `Secure` gesendet,
  sonst würden Browser sie verwerfen und die Anmeldung schlüge fehl. Nur zum Ausprobieren der Instanz verwenden:
  Stelle Domain und Variable auf `https://` um, bevor du sie ernsthaft nutzt.

## Backups

Sichere die Volumes `daylog-postgres` und `daylog-storage` und bewahre eine Kopie von `ENCRYPTION_MASTER_KEY` auf:
Ändert er sich, können Benutzer mit aktivierter Verschlüsselung ihre Inhalte erst wieder lesen, nachdem sie sich ab- und
wieder angemeldet haben. Mit konfiguriertem S3 landen Uploads im Bucket statt in `daylog-storage`.
