# Templates de déploiement

[English](README.md) | [Español](README.es.md) | **Français** | [Deutsch](README.de.md)

> Ceci est une traduction du [README en anglais](README.md), qui fait référence : en cas de divergence, la version anglaise prévaut.

Des templates en un clic pour les PaaS auto-hébergés. Chacun déploie daylog, PostgreSQL 16 et Redis 7 avec
des mots de passe générés, un `ENCRYPTION_MASTER_KEY`, un `SETUP_TOKEN` et des volumes persistants pour la base de données,
Redis et les fichiers envoyés (`/app/storage`).

| Plateforme | Fichiers | Utilisation |
| --- | --- | --- |
| [Coolify](https://coolify.io) | [`coolify/docker-compose.yml`](coolify/docker-compose.yml) | Collez-le dans **Docker Compose Empty**, ou déployez ce dépôt avec le build pack Docker Compose |
| [Dokploy](https://dokploy.com) | [`dokploy/daylog/`](dokploy/daylog) | Déployez-le depuis le catalogue de templates, ou créez un service Compose à partir de ces fichiers |

L'image est `davidartifacts/daylog` (`linux/amd64` et `linux/arm64`), épinglée sur la dernière release.
Les templates nécessitent **daylog 1.5.0 ou ultérieur** : la 1.4.0 et les versions antérieures n'ont pas `/api/v1/health` (le conteneur ne
devient jamais healthy) et ignorent `ADMIN_EMAIL`, `ADMIN_PASSWORD` et `SETUP_TOKEN` (le premier à ouvrir `/register/init` devient admin).
Si le tag de l'image est `v1.4.0` ou inférieur, ne les déployez pas.

## Premier administrateur

Choisissez une option avant le premier déploiement :

- **Depuis l'environnement (sans page de configuration) :** définissez `ADMIN_EMAIL` et `ADMIN_PASSWORD` (éventuellement `ADMIN_NAME`).
  Le compte est créé au démarrage de l'application, `/register/init` redirige vers la connexion et vous vous connectez
  avec ces identifiants. Le mot de passe doit contenir au moins 8 caractères (les espaces de début et de fin sont ignorés)
  avec une lettre ASCII (a-z, A-Z), un chiffre et un caractère spécial ; sinon, le journal de l'application indique quelle
  variable a été rejetée et la page de configuration s'affiche à la place. Les variables ne sont lues que tant qu'aucun
  administrateur n'existe : vous pouvez ensuite changer le mot de passe dans l'application (ou vider les variables).
- **Depuis la page de configuration :** laissez-les vides, ouvrez l'application et saisissez le `SETUP_TOKEN` généré
  (visible dans les variables d'environnement de la plateforme) avec le nom, l'e-mail et le mot de passe de l'administrateur.
  Sans le token, personne ne peut s'approprier l'instance, même si son URL est publique dès la première seconde.

## Coolify

1. **Projects → (projet) → + New → Docker Compose Empty**, collez
   [`coolify/docker-compose.yml`](coolify/docker-compose.yml) et enregistrez.
2. Coolify génère l'utilisateur et le mot de passe de la base de données, le mot de passe Redis, `ENCRYPTION_MASTER_KEY`
   (`SERVICE_HEX_64_ENCRYPTION`), `SETUP_TOKEN` (`SERVICE_PASSWORD_64_SETUPTOKEN`) et l'URL
   (`SERVICE_URL_DAYLOG_3000`).
3. Dans **Environment Variables**, définissez `ADMIN_EMAIL` / `ADMIN_PASSWORD` pour éviter la page de configuration,
   ainsi que les variables facultatives SMTP, S3 et Unsplash.
4. Attribuez votre domaine au service `daylog` (avec `https://`) et cliquez sur **Deploy**. Le service devient healthy
   une fois les migrations appliquées et `/api/v1/health` répond.

Alternative : **+ New → Public Repository** avec ce dépôt, build pack **Docker Compose** et
compose location `/deploy/coolify/docker-compose.yml`.

Coolify copie le template à la création de la ressource : pour mettre à jour, changez le tag de l'image dans le compose
du service et redéployez.

## Dokploy

1. Si daylog figure dans votre catalogue de templates Dokploy (**Create Service → Template**), déployez-le depuis celui-ci :
   les mots de passe et les clés sont générés pour vous. Sinon, créez un service **Compose**, choisissez **Raw**, collez
   [`dokploy/daylog/docker-compose.yml`](dokploy/daylog/docker-compose.yml) et copiez les entrées `env` de
   [`template.toml`](dokploy/daylog/template.toml) dans **Environment**, en remplaçant les helpers `${...}` par
   des valeurs issues de `openssl rand -hex 16` (mots de passe), `openssl rand -hex 32` (`ENCRYPTION_MASTER_KEY`) et
   `openssl rand -hex 24` (`SETUP_TOKEN`).
2. Définissez `ADMIN_EMAIL` / `ADMIN_PASSWORD` dans **Environment** pour éviter la page de configuration.
3. Ajoutez un domaine pour le service `daylog` sur le port 3000 et cliquez sur **Deploy**.

## HTTPS et l'URL publique

`NEXT_PUBLIC_APP_URL` doit être l'URL qu'ouvrent les utilisateurs (Coolify la remplit avec le domaine du service ; dans Dokploy
c'est `APP_URL`). Elle sert aux liens de réinitialisation du mot de passe et à l'origine CORS autorisée, et elle détermine le
mode des cookies :

- `https://…` : les cookies de session, CSRF et de partage sont `Secure` (production).
- `http://…` (p. ex. les domaines générés `sslip.io` / `traefik.me`) : les cookies sont envoyés sans `Secure`,
  sinon les navigateurs les rejetteraient et la connexion échouerait. À utiliser uniquement pour essayer l'instance :
  passez le domaine et la variable en `https://` avant de l'utiliser pour de vrai.

## Sauvegardes

Sauvegardez les volumes `daylog-postgres` et `daylog-storage`, et conservez une copie de `ENCRYPTION_MASTER_KEY` :
s'il change, les utilisateurs ayant activé le chiffrement ne peuvent plus lire leur contenu tant qu'ils ne se sont pas
déconnectés puis reconnectés. Avec S3 configuré, les fichiers envoyés vont dans le bucket au lieu de `daylog-storage`.
