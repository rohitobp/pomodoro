/** Texts of the pages around the timer: home, the part below each scene, credits and privacy. */
const site = {
  skip: "Skip to the content",
  meta: {
    home: {
      title: "Pomodoro timer in animated worlds: Tokyo, Dark Fantasy and Anime",
      description: "A free pomodoro timer set in animated worlds. Work in rainy Tokyo, beside a knight in a field of poppies or on a summer rooftop, with music and background sounds built in.",
    },
    tokyo: {
      title: "Tokyo pomodoro timer with rain and lofi",
      description: "Focus in an animated Tokyo night. The rain eases off as you work and the traffic light turns green for breaks. Free, with lofi built in.",
    },
    "dark-fantasy": {
      title: "Dark fantasy pomodoro timer in pixel art",
      description: "A black knight among poppies, a violet wood, a seer and his crystal. A free pomodoro timer in dark fantasy pixel art, with medieval music, wind and rain built in.",
    },
    anime: {
      title: "Anime pomodoro timer with a sunset that follows you",
      description: "An anime rooftop where the sun sets as you work and every break has fireworks. A free animated pomodoro timer with lofi, cicadas and wind chimes built in.",
    },
    credits: { title: "Licences and credits", description: "Where every picture, song and typeface on this site comes from, and the licence that lets us use it." },
    privacy: { title: "Privacy", description: "What this pomodoro timer keeps on your device, what the server sees, and how to download or delete it all." },
    missing: { title: "Page not found" },
    socialAlt: "{scene}: an animated scene of a pomodoro timer",
  },
  nav: { language: "Language", signIn: "Sign in", profile: "My profile", label: "Site", worlds: "Worlds", sound: "Sound", method: "Method", questions: "Questions", back: "{time} left. Back to {world}", paused: "Paused at {time}. Back to {world}" },
  hero: {
    title: "A pomodoro timer in three animated worlds",
    text: "The scene changes while you work, so you can feel the time without watching a clock. It is free and you do not need an account.",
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
    "dark-fantasy": { line: "Old stone, deep woods and knights who are in no hurry.", open: "Enter Dark Fantasy" },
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
    text: "At the crossing the light turns green. Among the poppies the fireflies come out. On the roof, the sky fills with fireworks.",
    focus: "Focus",
    rest: "Break",
    label: "Show the scenes during",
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
    title: "Drawn in code, stroke by stroke",
    text: "Every scene is an original made for this site: no stock footage and no borrowed characters. The music and the typefaces are free to use, and you can read the licence of each one.",
    link: "See the licences",
  },
  faq: {
    title: "Questions",
    items: [
      { q: "Is it free?", a: "Yes. The timer, all the sound and four scenes in each world work without an account. An account is free as well, and adds levels and the other two scenes of each world." },
      { q: "Where is the clock?", a: "In the scene itself: on a neon sign, on the moon, on a blackboard. It is also beside the button that starts the timer, and in a corner while the controls are hidden. You can show it without seconds or hide it everywhere: the sand of the tomato hourglass still tells you how far you are." },
      { q: "Can I see how much I have worked?", a: "Yes. The statistics show your focus time today, this week, this month and this year, with or without an account." },
      { q: "What if I close the tab?", a: "Your session keeps its place. The time is measured against the clock of your device, so when you come back you see what is really left. The bell can only ring while the page is open." },
      { q: "Can I change how long a session lasts?", a: "Yes, from 1 minute to 3 hours. There are ready-made rhythms of 25/5, 50/10 and 90/15 minutes, and you choose how many sessions come before a long break." },
      { q: "Will it slow my computer down?", a: "It should not. The scenes are drawn small and enlarged, 30 times a second, and they stop when you switch to another tab. In the settings you can also keep the picture still." },
      { q: "Does it work on a phone?", a: "Yes, in any recent browser. Each scene is framed again for tall screens, and the controls stay within reach of your thumb." },
      { q: "What are the levels for?", a: "For fun, and they come with a free account. Every minute of focus gives a point, coming back each day gives a few more, and levels and achievements bring titles to wear. News of them waits for the break, missing a day costs nothing, and you can hide it all in the settings." },
      { q: "Where are my tasks and settings stored?", a: "In your browser, on your device. Without an account that is the only copy, so if you clear the data of this site, they are gone." },
      { q: "What do the Japanese words on the signs mean?", a: "集中 (shūchū) means concentration and is there while you focus. 休憩 (kyūkei) is a short break and 休息 (kyūsoku) is a longer rest." },
      { q: "Is any of this from a game or an anime?", a: "No. The characters, the places and the shops are original and were made for this site." },
    ],
  },
  end: { title: "Where do you want to work today?" },
  footer: { worlds: "Worlds", site: "This site", licences: "Licences and credits", privacy: "Privacy", language: "Español", art: "Scenes, interface and generated music made for {name}." },
  // for search engines and screen readers: the worlds themselves have nothing to read
  about: {
    tokyo: { title: "Tokyo pomodoro timer", lead: "It is late, it is raining and you have 25 minutes to get one thing done. The city takes care of the rest." },
    "dark-fantasy": { title: "Dark fantasy pomodoro timer", lead: "Someone in armour has sat down to rest and is in no hurry at all. Keep them company for one session." },
    anime: { title: "Anime pomodoro timer", lead: "A rooftop after class, a cat that has seen it all and a sunset that lasts exactly one session." },
  },
  missing: { title: "This street does not go anywhere", text: "The page you are looking for does not exist. The three worlds are still open.", home: "Go to the home page" },
} as const;

export default site;
