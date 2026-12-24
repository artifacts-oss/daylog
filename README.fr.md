# daylog

[English](README.md) | [Español](README.es.md) | **Français** | [Deutsch](README.de.md)

![daylog_portrait](resources/readme_logo.png)

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=artifacts-oss_daylog&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=artifacts-oss_daylog)
[![Docker Pulls](https://img.shields.io/docker/pulls/davidartifacts/daylog)](https://hub.docker.com/r/davidartifacts/daylog)

✨ Une application web simple de notes en texte et markdown, organisée en tableaux.

> Ceci est une traduction du [README en anglais](README.md), qui fait référence : en cas de divergence, la version anglaise prévaut.

### Version stable

Si vous souhaitez utiliser la version stable de daylog, vous la trouverez [ici](https://github.com/artifacts-oss/daylog/releases). Gardez à l'esprit que la branche main est toujours en développement et peut ne pas être stable.

### Journal des modifications

Consultez les nouveautés de chaque version dans le [changelog de daylog](https://daylog-changelog.artifacts.mx).

### Pour qui ?

**Les personnes soucieuses de leur vie privée**

- Elles veulent une application de notes à la Notion/Obsidian, mais sur leur propre serveur plutôt que dans le cloud d'un tiers.
- Chiffrement AES-256 optionnel + 2FA pour les données sensibles (journal personnel, identifiants, idées).

**Petites équipes / auto-hébergeurs**

- Homelabbers et développeurs qui font déjà tourner leur propre stack (Postgres + Redis) et veulent garder le contrôle total.
- Édition multi-utilisateur en direct pour les notes d'équipe partagées, sans dépendre d'un SaaS.

**Cas d'usage concrets**

- Base de connaissances interne pour une startup qui ne veut pas payer Notion/Confluence.
- Wiki et tableaux de projet auto-hébergés.
- Journal personnel ou second cerveau, avec un partage public occasionnel par lien (mot de passe + expiration).

### Fonctionnalités

- **Auto-hébergement :** daylog est une application Next.js pure, que vous pouvez héberger sur votre propre serveur ou chez l'hébergeur de votre choix.
- **Multi-utilisateur :** daylog est multi-utilisateur : vous pouvez créer plusieurs comptes, chacun gérant ses propres données.
- **Tableaux :** daylog est organisé en tableaux, ce qui vous permet de classer vos notes par contexte, par projet ou comme des dossiers.
- **Notes :** vos notes peuvent être du texte simple ou mises en forme avec Markdown.
- **Éditeur :** daylog inclut un éditeur Markdown avec les options de mise en forme essentielles, idéal pour les débutants.
- **Recherche :** retrouvez facilement des notes ou des tableaux avec un seul mot-clé grâce à la recherche intégrée.
- **Mode sombre/clair :** daylog prend en charge les modes sombre et clair, pour le confort de vos yeux.
- **Design responsive :** daylog s'adapte et fonctionne aussi bien sur ordinateur que sur mobile.
- **Intégration Unsplash :** daylog intègre une recherche d'images Unsplash pour trouver et insérer facilement des images dans vos notes.
- **2FA :** daylog intègre l'authentification à deux facteurs pour ajouter une couche de sécurité à votre compte.
- **Intégration S3 :** daylog peut stocker les images téléversées dans vos notes et tableaux sur un service de stockage cloud compatible S3.
- **Collaboration en temps réel :** plusieurs utilisateurs peuvent modifier la même note en direct, avec des indicateurs de présence montrant qui est en train d'éditer.
- **Chiffrement des champs :** chiffrement AES-256-GCM optionnel du contenu de vos tableaux et notes, avec une clé dérivée de votre mot de passe.
- **Historique des versions :** chaque modification d'une note est enregistrée, vous pouvez donc parcourir les versions précédentes et les commenter.
- **Partage public :** partagez des notes via des liens publics avec mot de passe optionnel, date d'expiration et suivi des consultations.
- **Tableaux partagés :** partagez des tableaux avec d'autres utilisateurs et collaborez dans un espace communautaire.
- **Internationalisation :** disponible en anglais, espagnol, français et allemand.
- **Page d'accueil :** page publique optionnelle sur `/landing`, activée avec `LANDING_PAGE_ENABLED='true'` dans `.env`.

### Démo

Un aperçu du parcours complet : créer un tableau, créer une note, la modifier et la partager, jusqu'à la page publique de la note partagée protégée par mot de passe.

https://github.com/user-attachments/assets/200c1a5f-0819-42dd-98b4-a6e1f067a365

### Installation en production (Docker Compose)

1. **Téléchargez le fichier docker-compose.yml :**

```bash
wget https://github.com/artifacts-oss/daylog/releases/latest/download/docker-compose.yml
```

2. **Configurez le fichier .env :**

Téléchargez le fichier .env.example et renommez-le en .env.

```bash
wget https://github.com/artifacts-oss/daylog/releases/latest/download/default.env.example -O .env
```

Remplacez les mots de passe d'exemple et générez la clé maîtresse de chiffrement (sur macOS, utilisez `sed -i ''`) :

```bash
sed -i \
  -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" \
  -e "s|^REDIS_PASSWORD=.*|REDIS_PASSWORD=$(openssl rand -hex 24)|" \
  -e "s|^#ENCRYPTION_MASTER_KEY=.*|ENCRYPTION_MASTER_KEY='$(openssl rand -hex 32)'|" \
  .env
```

Définissez `NEXT_PUBLIC_APP_URL` avec l'URL qu'ouvriront les utilisateurs (par exemple `https://notes.example.com`). Conservez une copie
de `.env` : le mot de passe de la base de données et `ENCRYPTION_MASTER_KEY` ne peuvent pas être récupérés depuis l'instance en cours d'exécution.

3. **Lancez docker compose :**

```bash
docker compose up -d
```

Seule l'application peut joindre PostgreSQL et Redis, via le réseau compose ; leurs ports ne sont pas publiés
sur l'hôte. Placez daylog derrière un reverse proxy en HTTPS (voir [SECURITY.md](SECURITY.md#security-model)).

> **Mise à jour depuis la 1.4.0 ou antérieure :** Redis exige désormais un mot de passe. Ajoutez `REDIS_PASSWORD=<valeur aléatoire>` à
> votre `.env` et changez `REDIS_URL` en `redis://:${REDIS_PASSWORD}@redis:6379`, sinon `docker compose up`
> s'arrête avec `required variable REDIS_PASSWORD is missing a value`.
> Ne modifiez pas `POSTGRES_PASSWORD` d'une installation existante : la base de données conserve le mot de passe avec lequel elle a été créée.

### Installation en production (Docker Hub)

Pour installer et exécuter daylog en production avec docker, suivez ces étapes :

1. **Créez un réseau docker :**

```bash
docker network create daylog-net
```

2. **Lancez un conteneur postgres :**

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

3. **Lancez un conteneur redis :**

```bash
docker run -d \
--name daylog-redis \
--network daylog-net \
-v daylog_redis:/data \
redis:7-alpine redis-server --requirepass <redis-password>
```

Remplacez `<postgres-password>` et `<redis-password>` par de longues valeurs aléatoires (`openssl rand -hex 24`).
Aucun des deux conteneurs ne publie de port : seul daylog les joint via `daylog-net`.

4. **Lancez le conteneur daylog :**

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

Remplacez `<encryption-key>` par la sortie de `openssl rand -hex 32`, générée une seule fois et conservée : elle doit rester la même à chaque redémarrage et mise à jour.

### Installation en production (npm)

Pour installer et exécuter daylog en production, suivez ces étapes :

1. **Clonez le dépôt :**

```bash
git clone https://github.com/artifacts-oss/daylog.git
cd daylog
```

2. **Installez les dépendances :**

```bash
npm install
```

3. **Configurez les variables d'environnement :**
   Copiez `.env.example` et configurez vos propres variables. **Important :** daylog utilise PostgreSQL : le schéma Prisma et les migrations sont écrits pour lui, définissez donc `DATABASE_URL` avec une [chaîne de connexion](https://www.prisma.io/docs/orm/reference/connection-urls) PostgreSQL. daylog nécessite aussi une instance **Redis** pour la collaboration en temps réel : définissez `REDIS_URL` (par exemple `redis://localhost:6379`).

4. **Initialisez la base de données Prisma :**

```bash
npx prisma migrate deploy
npx prisma generate
```

5. **Compilez l'application :**

```bash
npm run build
```

6. **Démarrez l'application :**

```bash
npm start
```

7. **(optionnel) Configurez un gestionnaire de processus :**
   Utilisez un gestionnaire de processus comme PM2 pour garder votre application en marche :

```bash
npm install -g pm2
pm2 start npm --name "daylog" -- start
pm2 save
pm2 startup
```

8. **Configurez un reverse proxy :**
   Configurez un reverse proxy avec Nginx ou un autre serveur web pour transmettre les requêtes à votre application Node.js.

9. **Sécurisez votre application :**
    Servez-la en HTTPS, gardez PostgreSQL et Redis hors du réseau public et définissez `ENCRYPTION_MASTER_KEY`
    (`openssl rand -hex 32`) pour activer le chiffrement des champs. daylog envoie déjà une Content-Security-Policy et les
    autres en-têtes de sécurité. Voir [SECURITY.md](SECURITY.md#security-model).

Votre application daylog devrait maintenant tourner en production.

### Déploiement en un clic (Coolify, Dokploy)

Des templates prêts à l'emploi pour les PaaS auto-hébergés se trouvent dans [`deploy/`](deploy/README.fr.md) : collez le compose
Coolify ou importez le template Dokploy, et daylog, PostgreSQL et Redis sont déployés avec des secrets générés.

### Configuration initiale

Rendez-vous sur `http://localhost:3000/register/init` pour créer un utilisateur administrateur.

Une fois l'administrateur créé, vous pouvez vous connecter avec les identifiants que vous venez de définir.

Pour passer cette page, définissez `ADMIN_EMAIL` et `ADMIN_PASSWORD` (et éventuellement `ADMIN_NAME`) avant le premier
démarrage : le compte administrateur est créé au démarrage et `/register/init` redirige vers la connexion. Ces variables ne sont lues
que tant qu'aucun administrateur n'existe, vous pouvez donc changer le mot de passe plus tard dans l'application sans risque. Sur un serveur
accessible depuis internet, définissez aussi `SETUP_TOKEN` : `/register/init` le demandera, pour que personne d'autre ne puisse s'approprier l'instance avant vous.

Consultez le fichier `.env` pour voir les variables d'environnement disponibles.

### À faire

- [x] Améliorer la rédaction 📖
- [x] Améliorer l'éditeur MD 🖊
- [x] Améliorer la sécurité des utilisateurs (chiffrement des données, récupération de compte, vérification de l'e-mail) 🔐
- [x] Créer une navigation par fil d'Ariane 🚢
- [x] Créer l'option de partage par lien public ✉
- [x] Créer des tableaux partagés 📰
- [x] Améliorer les instructions de déploiement en production 🛠
- [ ] Et bien d'autres fonctionnalités à venir 🚀...

### Construit avec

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

### Composants externes

- [qrcode.react](https://github.com/zpao/qrcode.react)
- [relative-time-element](https://github.com/github/relative-time-element)
- [input-otp](https://github.com/guilhermerodz/input-otp)
- [react-md-editor](https://github.com/uiw/react-md-editor)
- [rehype-sanitize](https://github.com/rehypejs/rehype-sanitize)

### Développement local

L'application tourne sur votre machine avec `npm run dev` ; PostgreSQL et Redis tournent dans Docker, publiés uniquement sur loopback.

1. **Installez les dépendances et créez `.env` :**

```bash
npm install
cp .env.example .env
```

2. **Pointez `.env` vers les services locaux :**
   définissez `ENVIRONMENT='development'` et `POSTGRES_HOST=localhost`, et utilisez le `REDIS_URL` de développement local
   (`redis://localhost:6379`, présent dans `.env.example`).

3. **Démarrez PostgreSQL et Redis :**

```bash
docker compose -f docker-compose.dev.yml up -d
```

`docker-compose.dev.yml` lie les deux à `127.0.0.1` et lit `POSTGRES_*` depuis `.env` ; son Redis n'a pas de mot de passe.
(Le `docker-compose.yml` de production ne publie aucun des deux ports : si vous lancez l'application contre lui, décommentez-y
les mappages de port `127.0.0.1` de `db` et `redis` et utilisez le `REDIS_URL` protégé par mot de passe.)

4. **Initialisez la base de données Prisma :**

```bash
npx prisma migrate deploy
npx prisma generate
```

5. **Lancez le serveur de développement :**

```bash
npm run dev
```

Votre application daylog devrait maintenant tourner en local sur `http://localhost:3000`.

### Lancer les tests

Pour lancer les tests de daylog, utilisez la commande suivante :

```bash
npm run test
```

Cela exécute la suite de tests et indique si l'application fonctionne correctement.

### Sécurité

Vous avez trouvé une vulnérabilité ? Signalez-la en privé comme décrit dans [SECURITY.md](SECURITY.md) ; n'ouvrez pas
d'issue publique. Ce même fichier explique le modèle de sécurité (ce que le chiffrement des champs protège et ne protège pas)
et comment renforcer un déploiement.

### Avertissement

Ce projet est fourni « tel quel », sans garantie d'aucune sorte, expresse ou implicite, y compris, sans s'y limiter, les garanties de qualité marchande, d'adéquation à un usage particulier et d'absence de contrefaçon. En aucun cas les auteurs ou les titulaires des droits d'auteur ne pourront être tenus responsables de toute réclamation, de tout dommage ou de toute autre responsabilité, que ce soit dans le cadre d'une action contractuelle, délictuelle ou autre, découlant du logiciel, de son utilisation ou de toute autre opération liée au logiciel.

### Licence

Ce projet est distribué sous la licence Apache-2.0. Consultez le fichier [LICENSE](LICENSE) pour plus de détails.

### À propos de l'auteur

Bonjour ! Je suis David, et je suis ravi de vous accueillir sur ce dépôt. C'est mon premier projet open source, et il reste beaucoup de travail pour améliorer l'expérience utilisateur et implémenter les nouvelles fonctionnalités que j'ai en tête.

N'hésitez pas à l'utiliser comme application de prise de notes personnelle ou à le partager avec vos amis, collègues et votre famille. J'apprécierais vraiment tout retour pour améliorer le code de ce dépôt ou toute forme de collaboration.

### Dons

L'argent n'est pas la meilleure récompense : votre temps et votre collaboration le sont. Cependant, si vous souhaitez me soutenir [(l'auteur)](https://github.com/artifacts-dav), vous pouvez faire un don pour me garder motivé et hydraté (avec un peu de café, bien sûr) ici :

<a href="https://www.buymeacoffee.com/davidartifacts" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 30px !important;width: 109px !important;" ></a>

**Merci !** ❤
