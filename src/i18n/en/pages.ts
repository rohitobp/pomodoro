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
      text: "Your task, the length of your sessions, the sessions you finish and the days you visit, your sound mixes and your settings are saved by your browser on this device. Without an account they never reach us.",
      button: "Delete everything saved on this device",
      sure: "This deletes your task, your history, your level, your sound mixes and your settings, and stops the timer. It cannot be undone.",
      sureInside: "It also signs you out. Your account stays as it is.",
      yes: "Delete",
      no: "Keep it",
      done: "Deleted. This device no longer keeps anything from this site.",
    },
    server: { title: "What the server sees", text: "To send you a page, the server has to know your IP address, as on any website. The company that hosts the site may keep it in technical logs for security." },
    account: {
      title: "If you create an account",
      text: "We store your email address, a scrambled form of your password that nobody can read back, the sessions you finish with their task names, the days you visit, and your settings and sound mixes, so that you have them on every device. If you sign in with Google or Spotify, your email address is the only thing we keep of what they tell us. One cookie keeps you signed in until 60 days after your last visit. In the settings you can download everything or delete the account, and with it all of this, at any time.",
    },
    players: {
      title: "Spotify and YouTube",
      text: "Nothing is loaded from them until you put on something of theirs. From then on their player also opens when you start the timer, until you close it. It comes from their servers: they see your IP address, they may use cookies and their own rules apply. The YouTube player uses YouTube API Services, so using it means that you accept the YouTube Terms of Service.",
      links: [
        { text: "Spotify Privacy Policy", url: "https://www.spotify.com/legal/privacy-policy/" },
        { text: "YouTube Terms of Service", url: "https://www.youtube.com/t/terms" },
        { text: "Google Privacy Policy", url: "https://policies.google.com/privacy" },
      ],
    },
    linking: {
      title: "If you link your Spotify or YouTube account",
      text: "We only ask to see your playlists and, with Spotify, to play them. The permission stays in this browser, in an encrypted cookie that lasts up to 180 days. We use it for nothing else and we do not keep your playlists. When you unlink the account in the Sound panel, or delete what is saved on this device, it is gone. You can also take the permission away at Spotify or Google.",
      google: "Our use of information received from Google APIs follows the Google API Services User Data Policy, including its Limited Use requirements.",
      links: [
        { text: "Apps with access to your Spotify account", url: "https://www.spotify.com/account/apps/" },
        { text: "Apps with access to your Google account", url: "https://security.google.com/settings/security/permissions" },
        { text: "Google API Services User Data Policy", url: "https://developers.google.com/terms/api-services-user-data-policy" },
      ],
    },
    contact: { title: "Contact", text: "Write to {email} with any question about your data." },
    updated: "Last updated on {date}.",
  },
  mail: {
    reset: {
      subject: "Choose a new password for {site}",
      text: "Someone asked for a new password for your account at {site}. This link works for one hour.",
      button: "Choose a new password",
      ignore: "If it was not you, ignore this message. Your password stays the same.",
    },
  },
} as const;

export default pages;
