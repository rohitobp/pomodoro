# Mi Pomodoro

Un temporizador pomodoro con tres mundos animados en pixel art: **Tokio**, **Dark Fantasy** y **Anime**.
El reloj forma parte de cada escena, y la escena cambia mientras trabajas. Está en inglés y en español.

| `/tokyo` | `/dark-fantasy` | `/anime` |
| --- | --- | --- |
| ![Konbini con lluvia](public/scenes/tokyo/konbini/social.jpg) | ![El descanso del caballero](public/scenes/dark-fantasy/knights-rest/social.jpg) | ![Azotea al atardecer](public/scenes/anime/sunset-rooftop/social.jpg) |

Cada mundo tiene seis escenas, su música y sus sonidos de fondo. En español las direcciones empiezan por `/es`.

## Empezar

Hace falta [Node](https://nodejs.org) 22 o posterior.

```bash
npm install
npm run dev        # http://127.0.0.1:3000
```

Con esto funciona todo menos las cuentas. No hace falta ninguna base de datos.

### Con cuentas

Las cuentas son opcionales: guardan los ajustes y las sesiones terminadas para usarlos en varios dispositivos.
Necesitan PostgreSQL. Con [Docker](https://www.docker.com/products/docker-desktop/) abierto, una sola orden lo prepara todo:

```bash
npm run setup      # escribe .env.local con claves nuevas, arranca PostgreSQL y crea las tablas
npm run dev
```

Para apagarlas basta con quitar `ACCOUNTS=on` de `.env.local`.

## Órdenes

| Orden | Qué hace |
| --- | --- |
| `npm run dev` | Abre la web para trabajar en ella |
| `npm run build` y `npm start` | La construye y la abre tal como se verá publicada |
| `npm run check` | Revisa el código, las pruebas rápidas y las licencias |
| `npm run test:e2e` | Prueba la web en Chrome: reloj, escenas, sonido y buscadores |
| `npm run test:db` | Prueba las cuentas con un PostgreSQL de usar y tirar (necesita Docker) |
| `npm run plus -- correo@ejemplo.com` | Da acceso a todo a una cuenta. Con `--days 30`, `--what tokyo/konbini` o `--remove` |
| `npm run db:generate` y `npm run db:migrate` | Prepara y aplica un cambio en las tablas |
| `npm run art`, `npm run posters` | Vuelve a pintar las escenas y sus imágenes fijas |
| `npm run licences` | Comprueba que cada archivo de otra persona tiene su licencia |

## Ajustes

Todos son opcionales y están explicados en [.env.example](.env.example). En un servidor se ponen como variables de entorno.

| Variable | Para qué |
| --- | --- |
| `SITE_URL` | La dirección pública. Tiene que estar **al construir y al abrir** la web: la usan los buscadores, las imágenes para redes y el inicio de sesión |
| `ACCOUNTS`, `DATABASE_URL`, `APP_SECRET` | Las cuentas. Hacen falta las tres |
| `SMTP_URL`, `MAIL_FROM` | Enviar el enlace para cambiar una contraseña olvidada |
| `CONTACT_EMAIL` | El correo que aparece en la página de privacidad |
| `SPOTIFY_CLIENT_ID` y `_SECRET` | Vincular Spotify y entrar con él |
| `GOOGLE_CLIENT_ID` y `_SECRET` | Vincular YouTube y entrar con Google |

El nombre de la web se cambia en [src/content/site.ts](src/content/site.ts).

## Publicarla

**En Vercel o parecido.** Conecta el repositorio y pon `SITE_URL`. Si quieres cuentas, crea una base de datos PostgreSQL,
pon sus tres variables y ejecuta `npm run db:migrate` una vez con esa `DATABASE_URL`.

**En tu servidor.** `npm run build:standalone` deja en `.next/standalone` una carpeta que solo necesita Node.
Cópiala y ejecuta dentro `node start.mjs`.

**Con Docker.** `docker compose --env-file .env.local --profile site up -d --build` levanta la web y su base de datos.

Con cuentas, pon la web detrás de un proxy (nginx, Caddy, Cloudflare…) que use HTTPS y escriba la cabecera
`X-Forwarded-For`: el límite de intentos de contraseña depende de ella.

### Antes de abrirla al público

- [ ] `SITE_URL` con la dirección definitiva y `CONTACT_EMAIL`.
- [ ] Si hay cuentas: `SMTP_URL` y `MAIL_FROM`, o nadie podrá recuperar su contraseña.
- [ ] Copias de seguridad de la base de datos.
- [ ] Textos legales. Una web comercial en España necesita aviso legal con los datos de su responsable, y la página de
      privacidad tiene que nombrarlo. Los textos incluidos describen lo que hace el código, pero no los ha revisado un abogado.

## Escenas de pago

La web está preparada para una suscripción, pero **aún no cobra**: falta conectar un servicio de pagos.

- En [src/content/scenes.ts](src/content/scenes.ts), poner `"plus"` como último dato de una escena la cierra para quien no tenga acceso.
- [src/content/access.ts](src/content/access.ts) es el único sitio que decide qué puede usar cada persona.
- La tabla `grants` guarda los accesos y su caducidad. Un servicio de pagos solo tendría que escribir ahí, como hace `npm run plus`.

El cierre está en la interfaz: los archivos de una escena siguen siendo públicos para quien conozca su dirección.

## Música

- **Compuesta al momento.** Se genera en el navegador mientras suena ([src/audio](src/audio)). Es código propio.
- **Grabaciones.** Once piezas de dominio público (CC0), guardadas en `public/audio`.
- **Spotify y YouTube.** Se pega un enlace y suena en su reproductor oficial. Vincular la cuenta añade las listas propias y,
  con Spotify Premium, las canciones completas.

Lo que imponen esas plataformas (consultado en diciembre de 2026):

- Spotify no permite mezclar su música con otros sonidos, y por eso los de fondo callan mientras suena.
- Spotify no permite cobrar por el acceso a su música. **No la metas en un plan de pago.** Con una aplicación nueva solo pueden
  vincularse 5 cuentas; para más hay que pedir la ampliación como empresa.
- YouTube exige que su reproductor se vea y que nada lo tape, y tampoco permite cobrar por él.

## Niveles

Un minuto de concentración es un punto. También suman la primera visita y la primera sesión de cada día, los días seguidos y
los logros. Al subir de nivel se desbloquean títulos, distintos en cada mundo, y cada logro es un apodo que se puede llevar.

- Las reglas y las cantidades están en [src/level/level.ts](src/level/level.ts), y los nombres en `src/i18n`.
- El nivel no se guarda: se calcula a partir de las sesiones y los días de visita. Por eso funciona sin cuenta y coincide en todos los dispositivos.
- Las novedades solo salen en los descansos o con el reloj parado, y se pueden ocultar en los ajustes.

## Licencias

Las escenas, los iconos y la música compuesta al momento están hechos para esta web. Lo que es de otras personas está
apuntado en [licenses/ledger.json](licenses/ledger.json) con su autor, su origen, la huella del archivo y la prueba de su licencia.
La versión para leer es [licenses/CERTIFICATES.md](licenses/CERTIFICATES.md), y la web lo cuenta en `/es/credits`.

`npm run licences` falla si aparece un archivo sin licencia, si uno ha cambiado o si su licencia no permite uso comercial.

## Cómo está hecha

Next.js 16, React 19, TypeScript y PostgreSQL con Drizzle. Las escenas usan un motor propio de WebGL2 que dibuja en un hilo aparte.

| Carpeta | Qué hay |
| --- | --- |
| `src/app` | Las direcciones de la web, en `(en)` y `es` |
| `src/world` | La pantalla del temporizador |
| `src/site` | La portada y las demás páginas |
| `src/scenes` | Lo que se mueve en cada escena |
| `src/engine` | El motor que las dibuja |
| `src/audio` | La música y los sonidos de fondo |
| `src/level` | Puntos, niveles, títulos y logros |
| `src/timer`, `src/state` | El reloj, los ajustes guardados y su copia en la cuenta |
| `src/server` | Cuentas, base de datos y vinculación con Spotify y YouTube |
| `src/i18n` | Todos los textos, en inglés y en español |
| `art` | El código que pinta las escenas, píxel a píxel |

### Añadir una escena

1. Píntala en `art/scenes/` y apúntala en `art/build.ts`. `npm run art -- mundo/nombre --draft` hace una versión rápida.
2. Dale vida en `src/scenes/mundo/nombre.ts` y apúntala en `src/scenes/registry.ts`.
3. Ponle música en `src/content/scenes.ts` y nombre en `src/i18n/en/app.ts` y `src/i18n/es/app.ts`.
4. `npm run art -- mundo/nombre` y `npm run posters -- mundo/nombre` para la versión final.
5. `npm run check`: las pruebas miran que el reloj se vea entero en cualquier pantalla y que no falte ninguna imagen.
