/** Texts of the credits and privacy pages. */
const pages = {
  credits: {
    title: "Licences and credits",
    lead: "Everything you see and hear on this site was made for it or is free to use. Here is who made what, and the licence that allows it.",
    own: {
      title: "Made for this site",
      art: "The scenes, icons and frames are painted by programs written for this project. No photographs, stock art or drawings by other people went into them.",
      music: "The generated music and the background sounds are synthesised in your browser while you listen. They use no samples.",
    },
    music: {
      title: "Recorded music",
      text: "The artists released these recordings under CC0, which means that anyone can use them for anything. We name them because they are good.",
      song: "Song",
      artist: "Artist",
      source: "Published in",
      licence: "Licence",
    },
    fonts: {
      title: "Typefaces",
      text: "All of them are under the SIL Open Font License, which allows using them on any website.",
      use: { site: "Text of the site and of Tokyo", tokyo: "Titles in Tokyo", "dark-fantasy": "Dark Fantasy", anime: "Anime", signs: "Signs inside the scenes", clock: "Numbers on the moon" },
    },
    software: { title: "Software", text: "The site runs on these projects." },
    others: { title: "Spotify and YouTube", text: "What you play through Spotify or YouTube comes straight from them, in their own player and under their own terms. This site does not copy it, store it or change it." },
  },
  privacy: {
    title: "Privacy",
    lead: "The timer works without an account, and there are no ads, no analytics and no tracking cookies.",
    device: {
      title: "What stays on your device",
      text: "Your task, the length of your sessions, how many you finished today, your sound mixes and your settings are saved by your browser on this device. We never receive them.",
      button: "Delete everything saved on this device",
      sure: "This deletes your task, your sound mixes and your settings, and stops the timer. It cannot be undone.",
      yes: "Delete",
      no: "Keep it",
      done: "Deleted. This device no longer keeps anything from this site.",
    },
    server: { title: "What the server sees", text: "To send you a page, the server has to know your IP address, as on any website. The company that hosts the site may keep it in technical logs for security." },
    account: {
      title: "If you create an account",
      text: "We store your name, email address and picture as given by the service you sign in with, the sessions you finish and your settings, so that you can use them on another device. If you connect Spotify or YouTube we also store the permission they give us, encrypted. You can delete the account and all of it from the settings at any time.",
    },
    players: {
      title: "Spotify and YouTube",
      text: "Nothing is loaded from them until you ask to play something. When you do, their player comes from their servers. They see your IP address, they may use cookies and their own rules apply. The YouTube player uses YouTube API Services, so using it means that you accept the YouTube Terms of Service.",
      links: [
        { text: "Spotify Privacy Policy", url: "https://www.spotify.com/legal/privacy-policy/" },
        { text: "YouTube Terms of Service", url: "https://www.youtube.com/t/terms" },
        { text: "Google Privacy Policy", url: "https://policies.google.com/privacy" },
      ],
    },
    contact: { title: "Contact", text: "Write to {email} with any question about your data." },
    updated: "Last updated on {date}.",
  },
} as const;

export default pages;
