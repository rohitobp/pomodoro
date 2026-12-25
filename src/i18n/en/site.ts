/** Texts of the pages around the timer: home, the part below each scene, credits and privacy. */
const site = {
  skip: "Skip to the content",
  meta: {
    home: {
      title: "Pomodoro timer in animated worlds: Tokyo, Dark Fantasy and Anime",
      description: "A free pomodoro timer set in animated pixel art. Work in rainy Tokyo, beside a knight’s campfire or on a summer rooftop, with music and background sounds built in.",
    },
    tokyo: {
      title: "Tokyo pomodoro timer with rain and lofi",
      description: "Focus in an animated Tokyo night. The shop sign counts down, the rain eases off as you work and the traffic light turns green for breaks. Free, with lofi built in.",
    },
    "dark-fantasy": {
      title: "Dark fantasy pomodoro timer with a campfire",
      description: "The moon is your clock and a knight keeps you company by the fire. An animated dark fantasy pomodoro timer with medieval music, wind and crackling wood. Free.",
    },
    anime: {
      title: "Anime pomodoro timer with a sunset that follows you",
      description: "An anime rooftop where the sun sets as you work and every break has fireworks. A free animated pomodoro timer with lofi, cicadas and wind chimes built in.",
    },
    credits: { title: "Licences and credits", description: "Where every picture, song and typeface on this site comes from, and the licence that lets us use it." },
    privacy: { title: "Privacy", description: "What this pomodoro timer keeps on your device, what leaves it when you open a Spotify or YouTube player, and how to delete it all." },
    missing: { title: "Page not found" },
    socialAlt: "{scene}: a pixel art scene with a pomodoro timer in it",
  },
  nav: { label: "Site", worlds: "Worlds", sound: "Sound", method: "Method", questions: "Questions", back: "{time} left. Back to {world}", paused: "Paused at {time}. Back to {world}" },
  hero: {
    title: "A pomodoro timer in three animated worlds",
    text: "The clock is part of the scene, and the scene changes while you work. It is free and you do not need an account.",
    pick: "Pick a world to start",
  },
  day: {
    title: "Watch 25 minutes go by",
    beats: [
      { at: "25:00", text: "You sit down. The sun is still up and the city is quiet." },
      { at: "12:30", text: "Half way. The sky turns pink and the first windows light up." },
      { at: "05:00", text: "The last few minutes. The sun slips behind the roofs." },
      { at: "00:00", text: "Time for a break. It is night, and there are fireworks." },
    ],
    hint: "Scroll to move the time",
  },
  worlds: {
    title: "Every world tells the time its own way",
    tokyo: { line: "Neon, rain and shops that never close.", open: "Go to Tokyo" },
    "dark-fantasy": { line: "Old stone, a full moon and a fire to sit by.", open: "Enter Dark Fantasy" },
    anime: { line: "Big skies, long summers and a cat on the roof.", open: "Go to Anime" },
  },
  mixer: {
    title: "Make your own background",
    text: "The music is composed live while you listen, so it never loops. Mix it with rain, fire, waves or a full café.",
    on: "Play this mix",
    off: "Stop",
    music: "Music",
    sounds: "Background",
  },
  breaks: {
    title: "You can tell it is break time without reading the clock",
    text: "At the crossing the light turns green. By the fire, the flames settle. On the roof, the sky fills with fireworks.",
    focus: "Focus",
    rest: "Break",
    label: "Show the scenes during",
  },
  own: {
    title: "Bring your own playlist",
    text: "Paste a link from Spotify or YouTube and it plays beside the timer, in their own player. It starts when you start and waits when you pause.",
    note: "With YouTube the rain can go on falling underneath. Spotify does not allow its music to be mixed with other sounds, so the rain rests while it plays. Both decide what you hear with a free or a paid account.",
  },
  method: {
    title: "How the method works",
    steps: ["Choose one thing to do.", "Work on it until the clock reaches zero.", "Rest for a few minutes, away from the screen if you can.", "After four sessions, take a longer break."],
    choose: "Choose a rhythm",
    total: "Four sessions with their breaks take {time}.",
    hours: "{h}\u00a0h\u00a0{m}\u00a0min",
    focus: "Focus",
    short: "Short break",
    long: "Long break",
    more: "You can set any length from 1 minute to 3 hours.",
  },
  made: {
    title: "Drawn in code, pixel by pixel",
    text: "Every scene is an original made for this site: no stock footage and no borrowed characters. The music and the typefaces are free to use, and you can read the licence of each one.",
    link: "See the licences",
  },
  faq: {
    title: "Questions",
    items: [
      { q: "Is it free?", a: "Yes. You can use every scene, the music and the timer without paying and without an account." },
      { q: "What if I close the tab?", a: "Your session keeps its place. The time is measured against the clock of your device, so when you come back you see what is really left. The bell can only ring while the page is open." },
      { q: "Can I change how long a session lasts?", a: "Yes, from 1 minute to 3 hours. There are ready-made rhythms of 25/5, 50/10 and 90/15 minutes, and you choose how many sessions come before a long break." },
      { q: "Will it slow my computer down?", a: "It should not. The scenes are drawn small and enlarged, 30 times a second, and they stop when you switch to another tab. In the settings you can also keep the picture still." },
      { q: "Does it work on a phone?", a: "Yes, in any recent browser. Each scene is framed again for tall screens so that the clock is always in view." },
      { q: "Where are my tasks and settings stored?", a: "In your browser, on your device. Without an account that is the only copy, so if you clear the data of this site, they are gone." },
    ],
  },
  end: { title: "Where do you want to work today?" },
  footer: { worlds: "Worlds", site: "This site", licences: "Licences and credits", privacy: "Privacy", language: "Español", art: "Scenes, interface and generated music made for {name}." },
  about: {
    scenes: "Scenes in this world",
    open: "Open this scene",
    sound: "What you hear",
    soundText: "Written for this world: {styles}. You can mix them with {sounds}, or with any other sound on the site.",
    questions: "Questions",
    others: "Other worlds",
    top: "Back to the timer",
    tokyo: {
      title: "Tokyo pomodoro timer",
      lead: "It is late, it is raining and you have 25 minutes to get one thing done. The city takes care of the rest.",
      faq: [
        { q: "What do the Japanese words on the clock mean?", a: "集中 (shūchū) means concentration and is on the sign while you focus. 休憩 (kyūkei) is a short break and 休息 (kyūsoku) is a longer rest." },
        { q: "Why does the traffic light change?", a: "It follows the timer: red while you focus, green on a break and amber when you pause. You can see the state of your session from across the room." },
        { q: "Are the shops real?", a: "No. Yoru Mart and the other signs were made up for this scene." },
      ],
    },
    "dark-fantasy": {
      title: "Dark fantasy pomodoro timer",
      lead: "The moon tells the time, the fire burns down slowly and someone in armour is in no hurry at all.",
      faq: [
        { q: "What is the ring around the moon?", a: "It is your progress. It has 36 stars and one more lights up as each part of the session goes by. When the ring is closed, it is time for a break." },
        { q: "What are the blue lights over the grass?", a: "Each one is a focus session you finished today. There is room for eight." },
        { q: "Is this from a game?", a: "No. The knight, the castle and the music are original and were made for this site." },
      ],
    },
    anime: {
      title: "Anime pomodoro timer",
      lead: "A rooftop after class, a cat that has seen it all and a sunset that lasts exactly one session.",
      faq: [
        { q: "How do I know how much time is left without looking at the numbers?", a: "Look at the sun. It touches the rooftops when you are half way and is gone when the session ends. The windows of the city light up one by one at the same time." },
        { q: "What happens on breaks?", a: "Night falls, the fireworks start and the music slows down. When the break ends, the sun is back." },
        { q: "Which anime is it from?", a: "None. The characters and the city are original and were drawn for this site." },
      ],
    },
  },
  facts: {
    "tokyo/konbini": ["The sign over the shop is the clock. Click it to start or pause.", "It pours when you begin and has almost stopped by the time you finish.", "The traffic light is red while you focus, green on breaks and amber when you pause.", "People and taxis go by. On breaks there are fewer taxis."],
    "tokyo/last-train": ["The train runs while you focus. Towers give way to a river and quiet suburbs.", "On breaks it stops at a station and opens its doors.", "The line above the doors fills up stop by stop.", "One passenger sleeps, another reads the news and a cat travels without a ticket."],
    "tokyo/lantern-house": ["The neon sign over the counter shows the time.", "Twelve paper lanterns light up one after another, and the sky goes from dusk to night.", "On breaks friends come to eat and the wind brings cherry petals.", "An empty bowl stays on the counter for every session you finished today."],
    "dark-fantasy/knights-rest": ["The moon is the clock, and 36 stars close a ring around it as time goes by.", "The fire burns high while you focus and settles on breaks, when the fireflies come out.", "A blue light floats over the grass for every session you finished today.", "The knight breathes, the runes on the sword glow and now and then a star falls."],
    "dark-fantasy/cathedral": ["The rose window has twelve petals, and all of them are lit when the session ends.", "Monks with lanterns cross the bridge and reach the door just in time.", "On breaks the bells swing and the door opens.", "A candle burns on the terrace for every session you finished today."],
    "dark-fantasy/chapel": ["Twelve runes light up around the numerals, one after another.", "A pilgrim follows the path and leaves footprints up to the chapel door.", "On breaks the door opens, the bell rings and northern lights fill the sky.", "A candle burns in the snow for every session you finished today."],
    "anime/sunset-rooftop": ["The sun goes down as you work and is gone when the session ends.", "The windows of the city light up one by one.", "On breaks it is night and there are fireworks.", "Trains go by, the wind moves the scarf and the cat stays where it is."],
    "anime/seaside": ["A ferry crosses the bay in exactly one session.", "The big cloud over the sea keeps growing while you focus.", "On breaks the level crossing closes, a coastal train goes by and a rainbow comes out.", "A swallow sits on the wire for every session you finished today."],
    "anime/koi-pond": ["Eight lotus flowers open one after another as the session goes on.", "Nine koi swim under the numerals. On breaks they form a circle around them.", "On breaks evening falls and paper lanterns float down the pond.", "A paper boat waits under the clock for every session you finished today."],
  },
  missing: { title: "This street does not go anywhere", text: "The page you are looking for does not exist. The three worlds are still open.", home: "Go to the home page" },
} as const;

export default site;
