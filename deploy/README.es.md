# Templates de despliegue

[English](README.md) | **Español** | [Français](README.fr.md) | [Deutsch](README.de.md)

> Esta es una traducción del [README en inglés](README.md), que es la referencia: si algo no coincide, prevalece la versión en inglés.

Templates de un clic para PaaS autoalojados. Cada uno despliega daylog, PostgreSQL 16 y Redis 7 con
contraseñas generadas, un `ENCRYPTION_MASTER_KEY`, un `SETUP_TOKEN` y volúmenes persistentes para la base de datos,
Redis y los archivos subidos (`/app/storage`).

| Plataforma | Archivos | Cómo usarlo |
| --- | --- | --- |
| [Coolify](https://coolify.io) | [`coolify/docker-compose.yml`](coolify/docker-compose.yml) | Pégalo en **Docker Compose Empty**, o despliega este repositorio con el build pack Docker Compose |
| [Dokploy](https://dokploy.com) | [`dokploy/daylog/`](dokploy/daylog) | Despliégalo desde el catálogo de templates, o crea un servicio Compose con estos archivos |

La imagen es `davidartifacts/daylog` (`linux/amd64` y `linux/arm64`), fijada a la última release.
Los templates requieren **daylog 1.5.0 o posterior**: la 1.4.0 y anteriores no tienen `/api/v1/health` (el contenedor nunca
pasa a healthy) e ignoran `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `SETUP_TOKEN` (quien abra primero `/register/init` se convierte en admin).
Si el tag de la imagen es `v1.4.0` o inferior, no los despliegues.

## Primer administrador

Elige una opción antes del primer despliegue:

- **Desde el entorno (sin página de configuración):** define `ADMIN_EMAIL` y `ADMIN_PASSWORD` (opcionalmente `ADMIN_NAME`).
  La cuenta se crea al arrancar la app, `/register/init` redirige al login y entras con esas credenciales.
  La contraseña necesita 8 o más caracteres (se ignoran los espacios al inicio y al final) con una letra ASCII (a-z, A-Z),
  un número y un carácter especial; si no lo cumple, el log de la app indica qué variable se rechazó y se muestra
  la página de configuración. Las variables solo se leen mientras no exista ningún administrador, así que después
  puedes cambiar la contraseña en la app (o vaciar las variables).
- **Desde la página de configuración:** déjalas vacías, abre la app e introduce el `SETUP_TOKEN` generado
  (visible en las variables de entorno de la plataforma) junto con el nombre, e-mail y contraseña del administrador.
  Sin el token nadie puede reclamar la instancia, aunque su URL sea pública desde el primer segundo.

## Coolify

1. **Projects → (proyecto) → + New → Docker Compose Empty**, pega
   [`coolify/docker-compose.yml`](coolify/docker-compose.yml) y guarda.
2. Coolify genera el usuario y la contraseña de la base de datos, la contraseña de Redis, `ENCRYPTION_MASTER_KEY`
   (`SERVICE_HEX_64_ENCRYPTION`), `SETUP_TOKEN` (`SERVICE_PASSWORD_64_SETUPTOKEN`) y la URL
   (`SERVICE_URL_DAYLOG_3000`).
3. En **Environment Variables**, define `ADMIN_EMAIL` / `ADMIN_PASSWORD` si quieres saltarte la página de configuración,
   y las variables opcionales de SMTP, S3 y Unsplash.
4. Asigna tu dominio al servicio `daylog` (con `https://`) y pulsa **Deploy**. El servicio pasa a healthy cuando
   se han aplicado las migraciones y `/api/v1/health` responde.

Alternativa: **+ New → Public Repository** con este repositorio, build pack **Docker Compose** y
compose location `/deploy/coolify/docker-compose.yml`.

Coolify copia el template al crear el recurso: para actualizar, cambia el tag de la imagen en el compose del
servicio y vuelve a desplegar.

## Dokploy

1. Si daylog está en tu catálogo de templates de Dokploy (**Create Service → Template**), despliégalo desde ahí:
   las contraseñas y claves se generan solas. Si no, crea un servicio **Compose**, elige **Raw**, pega
   [`dokploy/daylog/docker-compose.yml`](dokploy/daylog/docker-compose.yml) y copia las entradas `env` de
   [`template.toml`](dokploy/daylog/template.toml) en **Environment**, sustituyendo los helpers `${...}` por
   valores de `openssl rand -hex 16` (contraseñas), `openssl rand -hex 32` (`ENCRYPTION_MASTER_KEY`) y
   `openssl rand -hex 24` (`SETUP_TOKEN`).
2. Define `ADMIN_EMAIL` / `ADMIN_PASSWORD` en **Environment** si quieres saltarte la página de configuración.
3. Añade un dominio para el servicio `daylog` en el puerto 3000 y pulsa **Deploy**.

## HTTPS y la URL pública

`NEXT_PUBLIC_APP_URL` debe ser la URL que abren los usuarios (Coolify la rellena con el dominio del servicio; en Dokploy es
`APP_URL`). Se usa para los enlaces de restablecimiento de contraseña y el origen CORS permitido, y decide el modo de las cookies:

- `https://…`: las cookies de sesión, CSRF y compartidos son `Secure` (producción).
- `http://…` (p. ej. los dominios generados `sslip.io` / `traefik.me`): las cookies se envían sin `Secure`;
  si no, los navegadores las descartarían y el inicio de sesión fallaría. Úsalo solo para probar la instancia: cambia
  el dominio y la variable a `https://` antes de usarla en serio.

## Copias de seguridad

Haz copia de los volúmenes `daylog-postgres` y `daylog-storage`, y guarda una copia de `ENCRYPTION_MASTER_KEY`:
si cambia, los usuarios con el cifrado activado no pueden leer su contenido hasta que cierren sesión y vuelvan a entrar.
Con S3 configurado, los archivos subidos van al bucket en lugar de `daylog-storage`.
