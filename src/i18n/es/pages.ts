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
      text: "Guardamos tu correo, una forma cifrada de tu contraseña que nadie puede volver a leer, las sesiones que terminas con el nombre de su tarea, los días que vienes, y tus ajustes y mezclas de sonido, para que los tengas en todos tus dispositivos. Si entras con Google, de lo que nos cuentan solo guardamos tu correo. Una cookie mantiene tu sesión abierta hasta 30 días después de tu última visita. En tu perfil puedes descargarlo todo o borrar la cuenta, y con ella todo lo anterior, cuando quieras.",
    },
    contact: { title: "Contacto", text: "Escribe a {email} si tienes cualquier pregunta sobre tus datos." },
    updated: "Última actualización: {date}.",
  },
  mail: {
    copy: "Si el botón no funciona, copia esta dirección:",
    letters: {
      reset: {
        subject: "Elige una contraseña nueva para {site}",
        title: "Elige una contraseña nueva",
        text: "Alguien ha pedido una contraseña nueva para tu cuenta de {site}. El enlace funciona una sola vez y durante una hora.",
        button: "Elegir una contraseña nueva",
        ignore: "Si no has sido tú, no hagas caso de este mensaje. Tu contraseña no cambia.",
      },
      confirm: {
        subject: "Confirma tu dirección para {site}",
        title: "Un paso más",
        text: "Confirma que esta dirección es tuya y tu cuenta estará lista. El enlace funciona durante un día.",
        button: "Confirmar mi dirección",
        ignore: "Si no has creado una cuenta en {site}, no hagas caso de este mensaje y no pasará nada.",
      },
      exists: {
        subject: "Ya tienes una cuenta en {site}",
        title: "Ya tienes una cuenta",
        text: "Alguien ha intentado crear una cuenta en {site} con tu dirección, pero ya tienes una. Si has sido tú, entra como siempre, o pide allí una contraseña nueva si la has olvidado.",
        ignore: "Si no has sido tú, no tienes que hacer nada. Nadie ha entrado.",
      },
      changed: {
        subject: "Tu contraseña de {site} ha cambiado",
        title: "Tu contraseña ha cambiado",
        text: "Se acaba de cambiar la contraseña de tu cuenta de {site}.",
        ignore: "Si no has sido tú, abre la web, elige «He olvidado mi contraseña» y pon una nueva. Así se cierra la sesión en todos los dispositivos.",
      },
      deleted: {
        subject: "Tu cuenta de {site} está borrada",
        title: "Tu cuenta está borrada",
        text: "Tu cuenta de {site} y todo lo que guardaba han desaparecido, como pediste.",
        ignore: "No recibirás más mensajes nuestros. Gracias por el tiempo que has pasado aquí.",
      },
    },
  },
};

export default pages;
