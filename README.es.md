# daylog

[English](README.md) | **Español** | [Français](README.fr.md) | [Deutsch](README.de.md)

![daylog_portrait](resources/readme_logo.png)

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=artifacts-oss_daylog&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=artifacts-oss_daylog)
[![Docker Pulls](https://img.shields.io/docker/pulls/davidartifacts/daylog)](https://hub.docker.com/r/davidartifacts/daylog)

✨ Una aplicación web sencilla de notas en texto y markdown, organizada en tableros.

> Esta es una traducción del [README en inglés](README.md), que es la referencia: si algo no coincide, prevalece la versión en inglés.

### Versión estable

Si quieres usar la versión estable de daylog, la encuentras [aquí](https://github.com/artifacts-oss/daylog/releases). Ten en cuenta que la rama main siempre está en desarrollo y puede no ser estable.

### Registro de cambios

Consulta las novedades de cada versión en el [changelog de daylog](https://daylog-changelog.artifacts.mx).

### ¿Para quién es?

**Personas que cuidan su privacidad**

- Quieren una app de notas al estilo Notion/Obsidian, pero en su propio servidor en lugar de una nube de terceros.
- Cifrado AES-256 opcional + 2FA para datos sensibles (diario personal, credenciales, ideas).

**Equipos pequeños / self-hosters**

- Homelabbers y desarrolladores que ya ejecutan su propio stack (Postgres + Redis) y quieren control total.
- Edición multiusuario en vivo para notas de equipo compartidas sin depender de un SaaS.

**Casos de uso concretos**

- Base de conocimiento interna para una startup que no quiere pagar Notion/Confluence.
- Wiki y tableros de proyecto autoalojados.
- Diario personal o segundo cerebro, compartiendo ocasionalmente mediante enlaces públicos (contraseña + caducidad).

### Funcionalidades

- **Self-hosting:** daylog es una aplicación Next.js pura, así que puedes alojarla en tu propio servidor o en tu servicio de hosting preferido.
- **Multiusuario:** daylog es multiusuario: puedes crear varias cuentas y cada una gestiona sus propios datos.
- **Tableros:** daylog se organiza en tableros, lo que te da flexibilidad para agrupar notas por contexto, proyecto o como carpetas.
- **Notas:** tus notas pueden ser texto simple o tener formato Markdown.
- **Editor:** daylog incluye un editor Markdown con las opciones de formato esenciales, ideal para principiantes.
- **Búsqueda:** encuentra notas o tableros con una sola palabra clave gracias al buscador integrado.
- **Modo oscuro/claro:** daylog admite modo oscuro y claro para cuidar tu vista.
- **Diseño responsive:** daylog se adapta y funciona bien tanto en escritorio como en móvil.
- **Integración con Unsplash:** daylog incluye búsqueda de imágenes en Unsplash para encontrar e insertar imágenes en tus notas fácilmente.
- **2FA:** daylog incluye autenticación en dos pasos para añadir una capa extra de seguridad a tu cuenta.
- **Integración con S3:** daylog puede guardar las imágenes subidas a tus notas y tableros en un servicio de almacenamiento en la nube compatible con S3.
- **Colaboración en tiempo real:** varios usuarios pueden editar la misma nota en vivo, con indicadores de presencia que muestran quién está editando.
- **Cifrado de campos:** cifrado AES-256-GCM opcional del contenido de tus tableros y notas, con la clave derivada de tu contraseña.
- **Historial de versiones:** cada cambio de una nota queda registrado, así puedes revisar versiones anteriores y comentarlas.
- **Compartir públicamente:** comparte notas mediante enlaces públicos con contraseña opcional, fecha de caducidad y registro de visitas.
- **Tableros compartidos:** comparte tableros con otros usuarios y colabora en un espacio de comunidad.
- **Internacionalización:** disponible en inglés, español, francés y alemán.
- **Landing page:** página pública opcional en `/landing`, activada con `LANDING_PAGE_ENABLED='true'` en `.env`.

### Demo

Un recorrido por el flujo completo: crear un tablero, crear una nota, editarla y compartirla, terminando en la página pública de la nota compartida protegida con contraseña.

https://github.com/user-attachments/assets/200c1a5f-0819-42dd-98b4-a6e1f067a365

### Instalación en producción (Docker Compose)

1. **Descarga el archivo docker-compose.yml:**

```bash
wget https://github.com/artifacts-oss/daylog/releases/latest/download/docker-compose.yml
```

2. **Configura el archivo .env:**

Descarga el archivo .env.example y renómbralo a .env.

```bash
wget https://github.com/artifacts-oss/daylog/releases/latest/download/default.env.example -O .env
```

Sustituye las contraseñas de ejemplo y genera la clave maestra de cifrado (en macOS usa `sed -i ''`):

```bash
sed -i \
  -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" \
  -e "s|^REDIS_PASSWORD=.*|REDIS_PASSWORD=$(openssl rand -hex 24)|" \
  -e "s|^#ENCRYPTION_MASTER_KEY=.*|ENCRYPTION_MASTER_KEY='$(openssl rand -hex 32)'|" \
  .env
```

Define `NEXT_PUBLIC_APP_URL` con la URL que abrirán los usuarios (por ejemplo `https://notes.example.com`). Guarda una copia
de `.env`: la contraseña de la base de datos y `ENCRYPTION_MASTER_KEY` no se pueden recuperar desde la instancia en ejecución.

3. **Ejecuta docker compose:**

```bash
docker compose up -d
```

Solo la app puede acceder a PostgreSQL y Redis, a través de la red de compose; sus puertos no se publican
en el host. Pon daylog detrás de un proxy inverso con HTTPS (consulta [SECURITY.md](SECURITY.md#security-model)).

> **Si actualizas desde la 1.4.0 o anterior:** Redis ahora requiere contraseña. Añade `REDIS_PASSWORD=<valor aleatorio>` a
> tu `.env` y cambia `REDIS_URL` a `redis://:${REDIS_PASSWORD}@redis:6379`; si no, `docker compose up`
> se detiene con `required variable REDIS_PASSWORD is missing a value`.
> No cambies `POSTGRES_PASSWORD` en una instalación existente: la base de datos conserva la contraseña con la que se creó.

### Instalación en producción (Docker Hub)

Para instalar y ejecutar daylog en producción con docker, sigue estos pasos:

1. **Crea una red de docker:**

```bash
docker network create daylog-net
```

2. **Ejecuta un contenedor de postgres:**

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

3. **Ejecuta un contenedor de redis:**

```bash
docker run -d \
--name daylog-redis \
--network daylog-net \
-v daylog_redis:/data \
redis:7-alpine redis-server --requirepass <redis-password>
```

Sustituye `<postgres-password>` y `<redis-password>` por valores aleatorios largos (`openssl rand -hex 24`).
Ninguno de los dos contenedores publica puertos: solo daylog los alcanza a través de `daylog-net`.

4. **Ejecuta el contenedor de daylog:**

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

Sustituye `<encryption-key>` por la salida de `openssl rand -hex 32`, generada una sola vez y guardada: debe ser la misma en cada reinicio y actualización.

### Instalación en producción (npm)

Para instalar y ejecutar daylog en producción, sigue estos pasos:

1. **Clona el repositorio:**

```bash
git clone https://github.com/artifacts-oss/daylog.git
cd daylog
```

2. **Instala las dependencias:**

```bash
npm install
```

3. **Configura las variables de entorno:**
   Copia `.env.example` y configura tus propias variables. **Importante:** daylog usa PostgreSQL: el esquema de Prisma y las migraciones están escritos para él, así que define `DATABASE_URL` con una [cadena de conexión](https://www.prisma.io/docs/orm/reference/connection-urls) de PostgreSQL. daylog también necesita una instancia de **Redis** para la colaboración en tiempo real: define `REDIS_URL` (por ejemplo `redis://localhost:6379`).

4. **Inicializa la base de datos de Prisma:**

```bash
npx prisma migrate deploy
npx prisma generate
```

5. **Compila la aplicación:**

```bash
npm run build
```

6. **Inicia la aplicación:**

```bash
npm start
```

7. **(opcional) Configura un gestor de procesos:**
   Usa un gestor de procesos como PM2 para mantener la aplicación en ejecución:

```bash
npm install -g pm2
pm2 start npm --name "daylog" -- start
pm2 save
pm2 startup
```

8. **Configura un proxy inverso:**
   Configura un proxy inverso con Nginx u otro servidor web para redirigir las peticiones a tu aplicación Node.js.

9. **Protege tu aplicación:**
    Sírvela por HTTPS, mantén PostgreSQL y Redis fuera de la red pública y define `ENCRYPTION_MASTER_KEY`
    (`openssl rand -hex 32`) para activar el cifrado de campos. daylog ya envía una Content-Security-Policy y el
    resto de cabeceras de seguridad. Consulta [SECURITY.md](SECURITY.md#security-model).

Tu aplicación daylog ya debería estar funcionando en producción.

### Despliegue con un clic (Coolify, Dokploy)

En [`deploy/`](deploy/README.es.md) hay templates listos para PaaS autoalojados: pega el compose de Coolify
o importa el template de Dokploy, y se despliegan daylog, PostgreSQL y Redis con secretos generados.

### Configuración inicial

Ve a `http://localhost:3000/register/init` para crear un usuario administrador.

Después de crear el administrador, puedes iniciar sesión con las credenciales que acabas de crear.

Para saltarte esa página, define `ADMIN_EMAIL` y `ADMIN_PASSWORD` (y opcionalmente `ADMIN_NAME`) antes del primer
arranque: la cuenta de administrador se crea al iniciar y `/register/init` redirige al login. Solo se leen
mientras no exista ningún administrador, así que cambiar la contraseña más tarde desde la app es seguro. En un servidor
accesible desde internet, define también `SETUP_TOKEN`: `/register/init` lo pedirá, para que nadie más pueda reclamar la instancia antes que tú.

Revisa el archivo `.env` para ver las variables de entorno disponibles.

### Pendientes

- [x] Mejorar la redacción 📖
- [x] Mejorar el editor MD 🖊
- [x] Mejorar la seguridad de los usuarios (cifrado de datos, recuperación de cuenta, verificación de email) 🔐
- [x] Crear navegación con breadcrumbs 🚢
- [x] Crear la opción de compartir con enlace público ✉
- [x] Crear tableros compartidos 📰
- [x] Mejorar las instrucciones de despliegue en producción 🛠
- [ ] Y muchas más funcionalidades geniales en el futuro 🚀...

### Construido con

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

### Componentes externos

- [qrcode.react](https://github.com/zpao/qrcode.react)
- [relative-time-element](https://github.com/github/relative-time-element)
- [input-otp](https://github.com/guilhermerodz/input-otp)
- [react-md-editor](https://github.com/uiw/react-md-editor)
- [rehype-sanitize](https://github.com/rehypejs/rehype-sanitize)

### Desarrollo local

La app se ejecuta en tu máquina con `npm run dev`; PostgreSQL y Redis corren en Docker, publicados solo en loopback.

1. **Instala las dependencias y crea `.env`:**

```bash
npm install
cp .env.example .env
```

2. **Apunta `.env` a los servicios locales:**
   define `ENVIRONMENT='development'` y `POSTGRES_HOST=localhost`, y usa el `REDIS_URL` de desarrollo local
   (`redis://localhost:6379`, incluido en `.env.example`).

3. **Inicia PostgreSQL y Redis:**

```bash
docker compose -f docker-compose.dev.yml up -d
```

`docker-compose.dev.yml` enlaza ambos a `127.0.0.1` y lee `POSTGRES_*` de `.env`; su Redis no tiene contraseña.
(El `docker-compose.yml` de producción no publica ninguno de los dos puertos: si prefieres ejecutar la app contra él, descomenta
allí los mapeos de puerto `127.0.0.1` de `db` y `redis` y usa el `REDIS_URL` con contraseña.)

4. **Inicializa la base de datos de Prisma:**

```bash
npx prisma migrate deploy
npx prisma generate
```

5. **Ejecuta el servidor de desarrollo:**

```bash
npm run dev
```

Tu aplicación daylog ya debería estar funcionando en local en `http://localhost:3000`.

### Ejecutar los tests

Para ejecutar los tests de daylog, usa el siguiente comando:

```bash
npm run test
```

Esto ejecuta la suite de tests y muestra el resultado del funcionamiento de la aplicación.

### Seguridad

¿Encontraste una vulnerabilidad? Repórtala de forma privada como se describe en [SECURITY.md](SECURITY.md); no abras un
issue público. Ese mismo archivo explica el modelo de seguridad (qué protege y qué no protege el cifrado de campos)
y cómo reforzar un despliegue.

### Aviso legal

Este proyecto se proporciona "tal cual", sin garantía de ningún tipo, expresa o implícita, incluidas, entre otras, las garantías de comerciabilidad, idoneidad para un propósito particular y no infracción. En ningún caso los autores o titulares de los derechos de autor serán responsables de ninguna reclamación, daño u otra responsabilidad, ya sea en una acción contractual, extracontractual o de otro tipo, que surja de, o esté relacionada con, el software o su uso u otras operaciones con el software.

### Licencia

Este proyecto está bajo la licencia Apache-2.0. Consulta el archivo [LICENSE](LICENSE) para más detalles.

### Sobre el autor

¡Hola! Soy David y me alegra tenerte en este repositorio. Este es mi primer proyecto open source, y aún queda mucho trabajo por hacer para mejorar la experiencia de usuario e implementar las nuevas funcionalidades que tengo en mente.

Siéntete libre de usarlo como tu app personal de notas o de compartirlo con tus amigos, colegas y familia. Agradeceré mucho cualquier comentario para mejorar el código de este repositorio o cualquier tipo de colaboración.

### Donaciones

El dinero no es la mejor recompensa: tu tiempo y tu colaboración lo son. Aun así, si quieres apoyarme [(el autor)](https://github.com/artifacts-dav), puedes hacer una donación para mantenerme motivado e hidratado (con algo de café, por supuesto) en:

<a href="https://www.buymeacoffee.com/davidartifacts" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 30px !important;width: 109px !important;" ></a>

**¡Gracias!** ❤
