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
      text: "We store your email address, a scrambled form of your password that nobody can read back, the sessions you finish with their task names, the days you visit, and your settings and sound mixes, so that you have them on every device. If you sign in with Google, your email address is the only thing we keep of what they tell us. One cookie keeps you signed in until 30 days after your last visit. In your profile you can download everything or delete the account, and with it all of this, at any time.",
    },
    contact: { title: "Contact", text: "Write to {email} with any question about your data." },
    updated: "Last updated on {date}.",
  },
  mail: {
    copy: "If the button does not work, copy this address:",
    letters: {
      reset: {
        subject: "Choose a new password for {site}",
        title: "Choose a new password",
        text: "Someone asked for a new password for your account at {site}. The link works once and for one hour.",
        button: "Choose a new password",
        ignore: "If it was not you, ignore this message. Your password stays the same.",
      },
      confirm: {
        subject: "Confirm your address for {site}",
        title: "One more step",
        text: "Confirm that this address is yours and your account is ready. The link works for one day.",
        button: "Confirm my address",
        ignore: "If you have not created an account at {site}, ignore this message and nothing will happen.",
      },
      exists: {
        subject: "You already have an account at {site}",
        title: "You already have an account",
        text: "Someone tried to create an account at {site} with your address, but you already have one. If it was you, sign in as always, or ask for a new password there if you have forgotten it.",
        ignore: "If it was not you, there is nothing you need to do. Nobody has got in.",
      },
      changed: {
        subject: "Your password at {site} has changed",
        title: "Your password has changed",
        text: "The password of your account at {site} has just been changed.",
        ignore: "If it was not you, open the site, choose “I forgot my password” and set a new one. That signs out every device.",
      },
      deleted: {
        subject: "Your account at {site} is deleted",
        title: "Your account is deleted",
        text: "Your account at {site} and everything kept in it are gone, as you asked.",
        ignore: "You will not get any more messages from us. Thank you for the time you spent here.",
      },
    },
  },
} as const;

export default pages;
