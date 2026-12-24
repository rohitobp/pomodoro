/** Change the name of the site here; everything else reads it from this file. */
export const SITE_NAME = "Mi Pomodoro";

/** Public address, used for links in search results and social images. Set SITE_URL when you deploy. */
export const SITE_URL = (process.env.SITE_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
