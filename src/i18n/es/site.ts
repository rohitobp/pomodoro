import type { SiteText } from "../site";

const site: SiteText = {
  skip: "Ir al contenido",
  meta: {
    home: {
      title: "Temporizador pomodoro en mundos animados: Tokio, fantasía oscura y anime",
      description: "Un temporizador pomodoro gratis en mundos animados. Trabaja en un Tokio lluvioso, junto a un caballero entre amapolas o en una azotea de verano, con música y sonidos incluidos.",
    },
    tokyo: {
      title: "Pomodoro de Tokio con lluvia y lofi",
      description: "Concéntrate en una noche animada de Tokio. La lluvia amaina mientras trabajas y el semáforo se pone verde en los descansos. Gratis y con lofi incluido.",
    },
    "dark-fantasy": {
      title: "Pomodoro de fantasía oscura en pixel art",
      description: "Un caballero negro entre amapolas, un bosque violeta, un vidente y su cristal. Un pomodoro gratis de fantasía oscura en pixel art, con música medieval, viento y lluvia.",
    },
    anime: {
      title: "Pomodoro anime con un atardecer que te sigue",
      description: "Una azotea de anime donde el sol se pone mientras trabajas y cada descanso tiene fuegos artificiales. Temporizador pomodoro animado y gratis, con lofi y cigarras.",
    },
    credits: { title: "Licencias y créditos", description: "De dónde sale cada imagen, canción y tipografía de esta web, y la licencia que permite usarla." },
    privacy: { title: "Privacidad", description: "Qué guarda este temporizador en tu dispositivo, qué ve el servidor y cómo descargarlo o borrarlo todo." },
    missing: { title: "Página no encontrada" },
    socialAlt: "{scene}: una escena animada de un temporizador pomodoro",
  },
  nav: { language: "Idioma", signIn: "Entrar", profile: "Mi perfil", label: "Web", worlds: "Mundos", sound: "Sonido", method: "Método", questions: "Preguntas", back: "Quedan {time}. Volver a {world}", paused: "En pausa a {time}. Volver a {world}" },
  hero: {
    title: "Un temporizador pomodoro en tres mundos animados",
    text: "La escena cambia mientras trabajas, así que notas el tiempo sin mirar un reloj. Es gratis y no necesitas una cuenta.",
    pick: "Elige un mundo para empezar",
  },
  day: {
    title: "Mira pasar 25 minutos",
    beats: [
      { at: "25:00", text: "Te sientas. Todavía hay sol y la ciudad está tranquila." },
      { at: "12:30", text: "Vas por la mitad. El cielo se pone rosa y se encienden las primeras ventanas." },
      { at: "05:00", text: "Los últimos minutos. El sol se esconde tras los tejados." },
      { at: "00:00", text: "Toca descansar. Ya es de noche y hay fuegos artificiales." },
    ],
    hint: "Desplázate para mover el tiempo",
  },
  worlds: {
    title: "Cada mundo da la hora a su manera",
    tokyo: { line: "Neones, lluvia y tiendas que nunca cierran.", open: "Ir a Tokio" },
    "dark-fantasy": { line: "Piedra antigua, bosques profundos y caballeros sin prisa.", open: "Entrar en la fantasía oscura" },
    anime: { line: "Cielos enormes, veranos largos y un gato en la azotea.", open: "Ir a Anime" },
  },
  mixer: {
    title: "Crea tu propio fondo",
    text: "La música se compone en directo mientras escuchas, así que nunca se repite. Mézclala con lluvia, fuego, olas o una cafetería llena.",
    on: "Escuchar esta mezcla",
    off: "Parar",
    music: "Música",
    sounds: "Fondo",
  },
  breaks: {
    title: "Sabrás que toca descansar sin leer el reloj",
    text: "En el cruce, el semáforo se pone verde. Entre las amapolas salen las luciérnagas. En la azotea, el cielo se llena de fuegos artificiales.",
    focus: "Concentración",
    rest: "Descanso",
    label: "Ver las escenas en",
  },
  method: {
    title: "Cómo funciona el método",
    steps: ["Elige una sola cosa que hacer.", "Trabaja en ella hasta que el reloj llegue a cero.", "Descansa unos minutos, lejos de la pantalla si puedes.", "Después de cuatro sesiones, haz un descanso más largo."],
    choose: "Elige un ritmo",
    total: "Cuatro sesiones con sus descansos duran {time}.",
    hours: "{h}\u00a0h\u00a0{m}\u00a0min",
    focus: "Concentración",
    short: "Descanso corto",
    long: "Descanso largo",
    more: "Puedes poner cualquier duración entre 1 minuto y 3 horas.",
  },
  made: {
    title: "Dibujado con código, trazo a trazo",
    text: "Todas las escenas son originales y se han hecho para esta web: sin vídeos de archivo ni personajes prestados. La música y las tipografías son de uso libre, y puedes leer la licencia de cada una.",
    link: "Ver las licencias",
  },
  faq: {
    title: "Preguntas",
    items: [
      { q: "¿Es gratis?", a: "Sí. El temporizador, todo el sonido y cuatro escenas de cada mundo funcionan sin cuenta. La cuenta también es gratis, y añade los niveles y las otras dos escenas de cada mundo." },
      { q: "¿Dónde está el reloj?", a: "Dentro de la escena: en un letrero de neón, en la luna, en una pizarra. También está junto al botón que pone en marcha el temporizador, y en una esquina mientras los controles están ocultos. Puedes verlo sin segundos u ocultarlo en todas partes: la arena del reloj con el tomate te sigue diciendo por dónde vas." },
      { q: "¿Puedo ver cuánto he trabajado?", a: "Sí. Las estadísticas muestran tu tiempo de concentración de hoy, de esta semana, de este mes y de este año, con cuenta o sin ella." },
      { q: "¿Y si cierro la pestaña?", a: "Tu sesión conserva su sitio. El tiempo se mide con el reloj de tu dispositivo, así que al volver ves lo que queda de verdad. Las campanas solo pueden sonar con la página abierta." },
      { q: "¿Puedo cambiar la duración de las sesiones?", a: "Sí, de 1 minuto a 3 horas. Hay ritmos preparados de 25/5, 50/10 y 90/15 minutos, y tú eliges cuántas sesiones hay antes de un descanso largo." },
      { q: "¿Hará que mi ordenador vaya lento?", a: "No debería. Las escenas se dibujan en pequeño y se amplían, 30 veces por segundo, y se detienen cuando cambias de pestaña. En los ajustes también puedes dejar la imagen quieta." },
      { q: "¿Funciona en el móvil?", a: "Sí, en cualquier navegador reciente. Cada escena se encuadra de nuevo para pantallas verticales, y los controles quedan al alcance del pulgar." },
      { q: "¿Para qué sirven los niveles?", a: "Para divertirse, y vienen con la cuenta gratis. Cada minuto de concentración da un punto, volver cada día da unos pocos más, y los niveles y logros traen títulos que puedes llevar. Las novedades esperan al descanso, si un día no vienes no pierdes nada, y puedes ocultarlo todo en los ajustes." },
      { q: "¿Dónde se guardan mis tareas y ajustes?", a: "En tu navegador, en tu dispositivo. Sin una cuenta, esa es la única copia: si borras los datos de esta web, desaparecen." },
      { q: "¿Qué significan las palabras japonesas de los letreros?", a: "集中 (shūchū) significa concentración y está ahí mientras trabajas. 休憩 (kyūkei) es un descanso corto y 休息 (kyūsoku), un reposo más largo." },
      { q: "¿Algo de esto es de un juego o de un anime?", a: "No. Los personajes, los lugares y las tiendas son originales y se han hecho para esta web." },
    ],
  },
  end: { title: "¿Dónde quieres trabajar hoy?" },
  footer: { worlds: "Mundos", site: "Esta web", licences: "Licencias y créditos", privacy: "Privacidad", language: "English", art: "Escenas, interfaz y música generada hechas para {name}." },
  // for search engines and screen readers: the worlds themselves have nothing to read
  about: {
    tokyo: { title: "Temporizador pomodoro de Tokio", lead: "Es tarde, llueve y tienes 25 minutos para acabar una cosa. De lo demás se encarga la ciudad." },
    "dark-fantasy": { title: "Temporizador pomodoro de fantasía oscura", lead: "Alguien con armadura se ha sentado a descansar y no tiene ninguna prisa. Hazle compañía durante una sesión." },
    anime: { title: "Temporizador pomodoro de anime", lead: "Una azotea después de clase, un gato que ya lo ha visto todo y un atardecer que dura exactamente una sesión." },
  },
  missing: { title: "Esta calle no lleva a ninguna parte", text: "La página que buscas no existe. Los tres mundos siguen abiertos.", home: "Ir a la página de inicio" },
};

export default site;
