# Mi Pomodoro

Un temporizador pomodoro con tres mundos animados: **Tokio** y **Anime**, en pixel art, y **Dark Fantasy**, pintado al óleo.
La escena cambia mientras trabajas y el reloj se queda pequeño a un lado. Está en inglés y en español.

| `/tokyo` | `/dark-fantasy` | `/anime` |
| --- | --- | --- |
| ![Konbini con lluvia](public/scenes/tokyo/konbini/social.jpg) | ![El descanso del caballero](public/scenes/dark-fantasy/knights-rest/social.jpg) | ![Azotea al atardecer](public/scenes/anime/sunset-rooftop/social.jpg) |

Cada mundo tiene seis escenas, su música y sus sonidos de fondo. En español las direcciones empiezan por `/es`.

## Empezar

Hace falta [Node](https://nodejs.org) 22 o posterior.

```bash
npm install
npm run dev        # http://localhost:3000
```

Con esto funciona todo menos las cuentas. No hace falta ninguna base de datos.

### Con cuentas

Las cuentas añaden los niveles, las dos últimas escenas de cada mundo y los ajustes y sesiones en todos los dispositivos.
Si están apagadas, todas las escenas quedan abiertas y no hay niveles.
Necesitan PostgreSQL. Con [Docker](https://www.docker.com/products/docker-desktop/) abierto, una sola orden lo prepara todo:

```bash
npm run setup      # escribe .env.local con claves nuevas, arranca PostgreSQL y crea las tablas
npm run dev
```

Mientras no pongas un servidor de correo, las cartas (confirmar la dirección, contraseña olvidada) no se envían:
se guardan en la carpeta `.mail` para que puedas abrir sus enlaces.

Para apagarlas basta con quitar `ACCOUNTS=on` de `.env.local`.

## Órdenes

| Orden | Qué hace |
| --- | --- |
| `npm run dev` | Abre la web y su backend para trabajar en ellos |
| `npm run build` y `npm start` | La construye y la abre tal como se verá publicada |
| `npm run check` | Revisa el código, las pruebas rápidas y las licencias |
| `npm run test:e2e` | Prueba la web en Chrome: reloj, escenas, sonido y buscadores |
| `npm run test:db` | Prueba el backend con un PostgreSQL de usar y tirar (necesita Docker) |
| `npm run test:accounts` | Prueba en Chrome una cuenta entera: crearla, confirmarla, olvidar la contraseña… (necesita Docker) |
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
| `SMTP_URL`, `MAIL_FROM` | Enviar las cartas: confirmar la dirección, cambiar la contraseña y avisar de los cambios |
| `TRUST_PROXY` | Cuántos servidores hay delante. De ello depende el límite de intentos |
| `API_PORT` | El puerto interno del backend. Por defecto, 4310 |
| `CONTACT_EMAIL` | El correo que aparece en la página de privacidad |
| `GOOGLE_CLIENT_ID` y `_SECRET` | Entrar con Google |

El nombre de la web se cambia en [src/content/site.ts](src/content/site.ts).

## Publicarla

Son dos programas que van juntos: Next.js, que sirve las páginas, y un backend de Express, que solo escucha a Next.js.
`npm start`, la carpeta que se copia y Docker arrancan los dos.

**Con Docker.** `docker compose --env-file .env.local --profile site up -d --build` levanta la web y su base de datos.

**En tu servidor.** `npm run build:standalone` deja en `.next/standalone` una carpeta que solo necesita Node.
Cópiala y ejecuta dentro `node start.mjs`. Con cuentas, ejecuta antes `npm run db:migrate` con esa `DATABASE_URL`.

**En Vercel o parecido** solo funciona sin cuentas, porque ahí no hay un proceso de Express siempre abierto.
Conecta el repositorio y pon `SITE_URL`.

Con cuentas, pon la web detrás de un proxy (nginx, Caddy, Cloudflare…) que use HTTPS y escriba la cabecera
`X-Forwarded-For`: el límite de intentos de contraseña depende de ella. Si hay más de uno, dilo en `TRUST_PROXY`.

### Antes de abrirla al público

- [ ] `SITE_URL` con la dirección definitiva y `CONTACT_EMAIL`.
- [ ] Si hay cuentas: `SMTP_URL` y `MAIL_FROM`, o nadie podrá recuperar su contraseña.
- [ ] Copias de seguridad de la base de datos.
- [ ] Textos legales. Una web comercial en España necesita aviso legal con los datos de su responsable, y la página de
      privacidad tiene que nombrarlo. Los textos incluidos describen lo que hace el código, pero no los ha revisado un abogado.

## Escenas de pago

La web está preparada para una suscripción, pero **aún no cobra**: falta conectar un servicio de pagos.

- En [src/content/scenes.ts](src/content/scenes.ts), el último dato de una escena dice quién la abre: sin nada, cualquiera; `"account"`, quien tenga cuenta.
  Poner `"plus"` la cierra para quien no tenga acceso.
- [src/content/access.ts](src/content/access.ts) es el único sitio que decide qué puede usar cada persona.
- La tabla `grants` guarda los accesos y su caducidad. Un servicio de pagos solo tendría que escribir ahí, como hace `npm run plus`.

El cierre está en la interfaz: los archivos de una escena siguen siendo públicos para quien conozca su dirección.

## Seguridad

- Las contraseñas se guardan con scrypt. Se rechazan las cortas, las más usadas y las que contienen el correo.
- Hay que confirmar la dirección antes de entrar, y la web nunca dice si un correo tiene cuenta o no.
- Los intentos tienen límite por dirección IP y por cuenta. Los enlaces de las cartas caducan y sirven una sola vez.
- Cambiar la contraseña cierra la sesión en los demás dispositivos y envía un aviso.
- El backend solo acepta peticiones de la propia web, comprueba cada dato que recibe y limita su tamaño.
- La web envía CSP, HSTS (con HTTPS) y las demás cabeceras de protección. El contenedor de Docker no puede escribir en su disco.

Ningún sistema es invulnerable: antes de cobrar o de guardar más datos conviene que alguien de fuera lo revise.

## Música

- **Compuesta al momento.** Se genera en el navegador mientras suena ([src/audio](src/audio)). Es código propio.
- **Grabaciones.** Once piezas de dominio público (CC0), guardadas en `public/audio`.

## Niveles

Un minuto de concentración es un punto. También suman la primera visita y la primera sesión de cada día, los días seguidos y
los logros. Al subir de nivel se desbloquean títulos, distintos en cada mundo, y cada logro es un apodo que se puede llevar.

- Las reglas y las cantidades están en [src/level/level.ts](src/level/level.ts), y los nombres en `src/i18n`.
- El nivel no se guarda: se calcula a partir de las sesiones y los días de visita. Por eso coincide en todos los dispositivos.
- Solo se ve con cuenta, pero lo hecho antes de crearla en el mismo navegador también cuenta.
- Las novedades solo salen en los descansos o con el reloj parado, y se pueden ocultar en los ajustes.

## Licencias

Las escenas, los iconos y la música compuesta al momento están hechos para esta web. Lo que es de otras personas está
apuntado en [licenses/ledger.json](licenses/ledger.json) con su autor, su origen, la huella del archivo y la prueba de su licencia.
La versión para leer es [licenses/CERTIFICATES.md](licenses/CERTIFICATES.md), y la web lo cuenta en `/es/credits`.

`npm run licences` falla si aparece un archivo sin licencia, si uno ha cambiado o si su licencia no permite uso comercial.

## Cómo está hecha

Next.js 16 y React 19 para las páginas, un backend de Node con Express 5, y PostgreSQL con Drizzle, todo en TypeScript. Las escenas usan un motor propio de WebGL2 que dibuja en un hilo aparte.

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
| `server` | El backend de Express: cuentas, correo, límites y base de datos |
| `src/i18n` | Todos los textos, en inglés y en español |
| `art/scenes` | El código que pinta Tokio y Anime, píxel a píxel |
| `art/painted` | El de Dark Fantasy: figuras esculpidas con fórmulas y pintadas después a pinceladas |

### Añadir una escena

1. Píntala en `art/scenes/` o `art/painted/` y apúntala en `art/build.ts`. `npm run art -- mundo/nombre --draft` hace una versión rápida.
2. Dale vida en `src/scenes/mundo/nombre.ts` y apúntala en `src/scenes/registry.ts`.
3. Ponle música en `src/content/scenes.ts` y nombre en `src/i18n/en/app.ts` y `src/i18n/es/app.ts`.
4. `npm run art -- mundo/nombre` y `npm run posters -- mundo/nombre` para la versión final.
5. `npm run check`: las pruebas miran que el reloj se vea entero en cualquier pantalla y que no falte ninguna imagen.
