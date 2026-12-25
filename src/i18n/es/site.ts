import type { SiteText } from "../site";

const site: SiteText = {
  skip: "Ir al contenido",
  meta: {
    home: {
      title: "Temporizador pomodoro en mundos animados: Tokio, fantasía oscura y anime",
      description: "Un temporizador pomodoro gratis en pixel art animado. Trabaja en un Tokio lluvioso, junto a la hoguera de un caballero o en una azotea de verano, con música y sonidos incluidos.",
    },
    tokyo: {
      title: "Pomodoro de Tokio con lluvia y lofi",
      description: "Concéntrate en una noche animada de Tokio. El letrero de la tienda lleva la cuenta, la lluvia amaina mientras trabajas y el semáforo se pone verde en los descansos. Gratis y con lofi.",
    },
    "dark-fantasy": {
      title: "Pomodoro de fantasía oscura con hoguera",
      description: "La luna es tu reloj y un caballero te acompaña junto al fuego. Un temporizador pomodoro animado con música medieval, viento y leña que crepita. Gratis.",
    },
    anime: {
      title: "Pomodoro anime con un atardecer que te sigue",
      description: "Una azotea de anime donde el sol se pone mientras trabajas y cada descanso tiene fuegos artificiales. Temporizador pomodoro animado y gratis, con lofi y cigarras.",
    },
    credits: { title: "Licencias y créditos", description: "De dónde sale cada imagen, canción y tipografía de esta web, y la licencia que permite usarla." },
    privacy: { title: "Privacidad", description: "Qué guarda este temporizador en tu dispositivo, qué sale de él al abrir el reproductor de Spotify o de YouTube y cómo borrarlo todo." },
    missing: { title: "Página no encontrada" },
    socialAlt: "{scene}: una escena en pixel art con un temporizador pomodoro",
  },
  nav: { label: "Web", worlds: "Mundos", sound: "Sonido", method: "Método", questions: "Preguntas", back: "Quedan {time}. Volver a {world}", paused: "En pausa a {time}. Volver a {world}" },
  hero: {
    title: "Un temporizador pomodoro en tres mundos animados",
    text: "El reloj forma parte de la escena, y la escena cambia mientras trabajas. Es gratis y no necesitas una cuenta.",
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
    "dark-fantasy": { line: "Piedra antigua, luna llena y un fuego junto al que sentarse.", open: "Entrar en la fantasía oscura" },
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
    text: "En el cruce, el semáforo se pone verde. Junto al fuego, las llamas se calman. En la azotea, el cielo se llena de fuegos artificiales.",
    focus: "Concentración",
    rest: "Descanso",
    label: "Ver las escenas en",
  },
  own: {
    title: "Trae tu propia lista",
    text: "Pega un enlace de Spotify o YouTube y suena junto al temporizador, en su propio reproductor. Empieza cuando empiezas y espera cuando haces una pausa.",
    note: "Con YouTube, la lluvia puede seguir cayendo por debajo. Spotify no permite mezclar su música con otros sonidos, así que la lluvia descansa mientras suena. Los dos deciden qué se oye con una cuenta gratuita o de pago.",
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
    title: "Dibujado con código, píxel a píxel",
    text: "Todas las escenas son originales y se han hecho para esta web: sin vídeos de archivo ni personajes prestados. La música y las tipografías son de uso libre, y puedes leer la licencia de cada una.",
    link: "Ver las licencias",
  },
  faq: {
    title: "Preguntas",
    items: [
      { q: "¿Es gratis?", a: "Sí. Puedes usar todas las escenas, la música y el temporizador sin pagar y sin crear una cuenta." },
      { q: "¿Y si cierro la pestaña?", a: "Tu sesión conserva su sitio. El tiempo se mide con el reloj de tu dispositivo, así que al volver ves lo que queda de verdad. Las campanas solo pueden sonar con la página abierta." },
      { q: "¿Puedo cambiar la duración de las sesiones?", a: "Sí, de 1 minuto a 3 horas. Hay ritmos preparados de 25/5, 50/10 y 90/15 minutos, y tú eliges cuántas sesiones hay antes de un descanso largo." },
      { q: "¿Hará que mi ordenador vaya lento?", a: "No debería. Las escenas se dibujan en pequeño y se amplían, 30 veces por segundo, y se detienen cuando cambias de pestaña. En los ajustes también puedes dejar la imagen quieta." },
      { q: "¿Funciona en el móvil?", a: "Sí, en cualquier navegador reciente. Cada escena se encuadra de nuevo para pantallas verticales, de modo que el reloj siempre se ve." },
      { q: "¿Dónde se guardan mis tareas y ajustes?", a: "En tu navegador, en tu dispositivo. Sin una cuenta, esa es la única copia: si borras los datos de esta web, desaparecen." },
    ],
  },
  end: { title: "¿Dónde quieres trabajar hoy?" },
  footer: { worlds: "Mundos", site: "Esta web", licences: "Licencias y créditos", privacy: "Privacidad", language: "English", art: "Escenas, interfaz y música generada hechas para {name}." },
  about: {
    scenes: "Escenas de este mundo",
    open: "Abrir esta escena",
    sound: "Qué se oye",
    soundText: "Escrita para este mundo: {styles}. Puedes mezclarla con {sounds}, o con cualquier otro sonido de la web.",
    questions: "Preguntas",
    others: "Otros mundos",
    top: "Volver al temporizador",
    tokyo: {
      title: "Temporizador pomodoro de Tokio",
      lead: "Es tarde, llueve y tienes 25 minutos para acabar una cosa. De lo demás se encarga la ciudad.",
      faq: [
        { q: "¿Qué significan las palabras japonesas del reloj?", a: "集中 (shūchū) significa concentración y aparece en el letrero mientras trabajas. 休憩 (kyūkei) es un descanso corto y 休息 (kyūsoku), un reposo más largo." },
        { q: "¿Por qué cambia el semáforo?", a: "Sigue al temporizador: rojo mientras te concentras, verde en los descansos y ámbar cuando lo pausas. Así ves cómo va tu sesión desde el otro lado de la habitación." },
        { q: "¿Las tiendas son reales?", a: "No. Yoru Mart y los demás letreros son inventados para esta escena." },
      ],
    },
    "dark-fantasy": {
      title: "Temporizador pomodoro de fantasía oscura",
      lead: "La luna da la hora, el fuego se consume despacio y alguien con armadura no tiene ninguna prisa.",
      faq: [
        { q: "¿Qué es el anillo que rodea la luna?", a: "Es tu progreso. Tiene 36 estrellas y se va encendiendo una tras otra a medida que avanza la sesión. Cuando el anillo se cierra, toca descansar." },
        { q: "¿Qué son las luces azules sobre la hierba?", a: "Cada una es una sesión que has terminado hoy. Caben ocho." },
        { q: "¿Es de algún videojuego?", a: "No. El caballero, el castillo y la música son originales y se han hecho para esta web." },
      ],
    },
    anime: {
      title: "Temporizador pomodoro de anime",
      lead: "Una azotea después de clase, un gato que ya lo ha visto todo y un atardecer que dura exactamente una sesión.",
      faq: [
        { q: "¿Cómo sé cuánto falta sin mirar los números?", a: "Mira el sol. Toca los tejados cuando vas por la mitad y desaparece cuando termina la sesión. A la vez, las ventanas de la ciudad se van encendiendo una a una." },
        { q: "¿Qué pasa en los descansos?", a: "Se hace de noche, empiezan los fuegos artificiales y la música se calma. Cuando el descanso acaba, vuelve el sol." },
        { q: "¿De qué anime es?", a: "De ninguno. Los personajes y la ciudad son originales y se han dibujado para esta web." },
      ],
    },
  },
  facts: {
    "tokyo/konbini": ["El letrero de la tienda es el reloj. Haz clic en él para empezar o pausar.", "Diluvia cuando empiezas y casi ha parado cuando terminas.", "El semáforo está rojo mientras te concentras, verde en los descansos y ámbar si pausas.", "Pasan personas y taxis. En los descansos hay menos taxis."],
    "tokyo/last-train": ["El tren avanza mientras te concentras. Los rascacielos dan paso a un río y a barrios tranquilos.", "En los descansos para en una estación y abre las puertas.", "La línea sobre las puertas se llena parada a parada.", "Un pasajero duerme, otro lee el periódico y un gato viaja sin billete."],
    "tokyo/lantern-house": ["El letrero de neón sobre la barra da la hora.", "Doce faroles de papel se encienden uno tras otro y el cielo pasa del atardecer a la noche.", "En los descansos vienen los amigos a comer y el viento trae pétalos de cerezo.", "En la barra queda un cuenco vacío por cada sesión que has terminado hoy."],
    "dark-fantasy/knights-rest": ["La luna es el reloj, y 36 estrellas cierran un anillo a su alrededor con el paso del tiempo.", "El fuego arde con fuerza mientras te concentras y se calma en los descansos, cuando salen las luciérnagas.", "Una luz azul flota sobre la hierba por cada sesión que has terminado hoy.", "El caballero respira, las runas de la espada brillan y de vez en cuando cae una estrella."],
    "dark-fantasy/cathedral": ["El rosetón tiene doce pétalos, y todos están encendidos cuando acaba la sesión.", "Unos monjes con faroles cruzan el puente y llegan a la puerta justo a tiempo.", "En los descansos se balancean las campanas y se abre la puerta.", "En la terraza arde una vela por cada sesión que has terminado hoy."],
    "dark-fantasy/chapel": ["Doce runas se encienden alrededor de los números, una tras otra.", "Un peregrino sigue el camino y deja sus huellas hasta la puerta de la capilla.", "En los descansos se abre la puerta, suena la campana y la aurora llena el cielo.", "En la nieve arde una vela por cada sesión que has terminado hoy."],
    "anime/sunset-rooftop": ["El sol baja mientras trabajas y desaparece cuando acaba la sesión.", "Las ventanas de la ciudad se encienden una a una.", "En los descansos es de noche y hay fuegos artificiales.", "Pasan trenes, el viento mueve la bufanda y el gato no se mueve de su sitio."],
    "anime/seaside": ["Un ferri cruza la bahía en exactamente una sesión.", "La gran nube sobre el mar crece mientras te concentras.", "En los descansos se cierra el paso a nivel, pasa un tren de la costa y sale el arcoíris.", "En el cable se posa una golondrina por cada sesión que has terminado hoy."],
    "anime/koi-pond": ["Ocho flores de loto se abren una tras otra a medida que avanza la sesión.", "Nueve carpas nadan bajo los números. En los descansos forman un círculo a su alrededor.", "En los descansos cae la tarde y pasan farolillos de papel flotando.", "Bajo el reloj espera un barco de papel por cada sesión que has terminado hoy."],
  },
  missing: { title: "Esta calle no lleva a ninguna parte", text: "La página que buscas no existe. Los tres mundos siguen abiertos.", home: "Ir a la página de inicio" },
};

export default site;
