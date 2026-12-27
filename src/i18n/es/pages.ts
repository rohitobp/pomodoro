import type { PagesText } from "../pages";

const pages: PagesText = {
  credits: {
    title: "Licencias y créditos",
    lead: "Todo lo que ves y oyes en esta web se ha hecho para ella o es de uso libre. Aquí puedes ver quién ha hecho cada cosa y la licencia que permite usarla.",
    own: {
      title: "Hecho para esta web",
      art: "Las escenas, los iconos y los marcos los pintan programas escritos para este proyecto. No se han usado fotos, imágenes de archivo ni dibujos de otras personas.",
      music: "La música generada y los sonidos de fondo se sintetizan en tu navegador mientras los escuchas. No usan grabaciones.",
    },
    music: {
      title: "Música grabada",
      text: "Los artistas publicaron estas grabaciones con licencia CC0: cualquiera puede usarlas para lo que quiera. Los nombramos porque son buenos.",
      song: "Canción",
      artist: "Artista",
      source: "Publicada en",
      licence: "Licencia",
    },
    fonts: {
      title: "Tipografías",
      text: "Todas tienen la SIL Open Font License, que permite usarlas en cualquier web.",
      use: { site: "Textos de la web y de Tokio", tokyo: "Títulos de Tokio", "dark-fantasy": "Fantasía oscura", anime: "Anime", signs: "Carteles dentro de las escenas", clock: "Números de la luna" },
    },
    software: { title: "Programas", text: "La web funciona con estos proyectos." },
    others: { title: "Spotify y YouTube", text: "Lo que pones con Spotify o YouTube viene directamente de ellos, en su propio reproductor y con sus condiciones. Esta web no lo copia, no lo guarda y no lo modifica." },
  },
  privacy: {
    title: "Privacidad",
    lead: "El temporizador funciona sin cuenta, y no hay anuncios, ni analíticas, ni cookies de seguimiento.",
    device: {
      title: "Lo que se queda en tu dispositivo",
      text: "Tu tarea, la duración de tus sesiones, las sesiones que terminas y los días que vienes, tus mezclas de sonido y tus ajustes los guarda tu navegador en este dispositivo. Sin una cuenta, nunca nos llegan.",
      button: "Borrar todo lo guardado en este dispositivo",
      sure: "Se borrarán tu tarea, tu historial, tu nivel, tus mezclas de sonido y tus ajustes, y se parará el temporizador. No se puede deshacer.",
      sureInside: "También se cerrará tu sesión. Tu cuenta se queda como está.",
      yes: "Borrar",
      no: "Conservarlo",
      done: "Borrado. Este dispositivo ya no guarda nada de esta web.",
    },
    server: { title: "Lo que ve el servidor", text: "Para enviarte una página, el servidor necesita conocer tu dirección IP, como en cualquier web. La empresa que aloja la web puede guardarla en registros técnicos por seguridad." },
    account: {
      title: "Si creas una cuenta",
      text: "Guardamos tu correo, una forma cifrada de tu contraseña que nadie puede volver a leer, las sesiones que terminas con el nombre de su tarea, los días que vienes, y tus ajustes y mezclas de sonido, para que los tengas en todos tus dispositivos. Si entras con Google o Spotify, de lo que nos cuentan solo guardamos tu correo. Una cookie mantiene tu sesión abierta hasta 60 días después de tu última visita. En los ajustes puedes descargarlo todo o borrar la cuenta, y con ella todo lo anterior, cuando quieras.",
    },
    players: {
      title: "Spotify y YouTube",
      text: "No se carga nada de ellos hasta que pones algo suyo. Desde entonces, su reproductor se abre también al empezar el temporizador, hasta que lo cierres. Llega desde sus servidores: ven tu dirección IP, pueden usar cookies y se aplican sus normas. El reproductor de YouTube usa los servicios de la API de YouTube, así que usarlo implica aceptar los Términos del Servicio de YouTube.",
      links: [
        { text: "Política de privacidad de Spotify", url: "https://www.spotify.com/es/legal/privacy-policy/" },
        { text: "Términos del Servicio de YouTube", url: "https://www.youtube.com/t/terms?hl=es" },
        { text: "Política de privacidad de Google", url: "https://policies.google.com/privacy?hl=es" },
      ],
    },
    linking: {
      title: "Si enlazas tu cuenta de Spotify o YouTube",
      text: "Solo pedimos ver tus listas y, con Spotify, reproducirlas. El permiso se queda en este navegador, en una cookie cifrada que dura como mucho 180 días. No lo usamos para nada más y no guardamos tus listas. Al desenlazar la cuenta en el panel Sonido, o al borrar lo guardado en este dispositivo, desaparece. También puedes retirar el permiso en Spotify o en Google.",
      google: "El uso que hacemos de la información recibida de las API de Google cumple la Política de datos de usuario de los servicios API de Google, incluidos los requisitos de uso limitado.",
      links: [
        { text: "Aplicaciones con acceso a tu cuenta de Spotify", url: "https://www.spotify.com/account/apps/" },
        { text: "Aplicaciones con acceso a tu cuenta de Google", url: "https://security.google.com/settings/security/permissions" },
        { text: "Política de datos de usuario de los servicios API de Google", url: "https://developers.google.com/terms/api-services-user-data-policy?hl=es" },
      ],
    },
    contact: { title: "Contacto", text: "Escribe a {email} si tienes cualquier pregunta sobre tus datos." },
    updated: "Última actualización: {date}.",
  },
  mail: {
    reset: {
      subject: "Elige una contraseña nueva para {site}",
      text: "Alguien ha pedido una contraseña nueva para tu cuenta de {site}. Este enlace funciona durante una hora.",
      button: "Elegir una contraseña nueva",
      ignore: "Si no has sido tú, no hagas caso de este mensaje. Tu contraseña no cambia.",
    },
  },
};

export default pages;
