import "server-only";

/**
 * Everything that can be switched on from outside, in one place. Without any of these the site is a
 * complete timer; each one adds something. They are explained in .env.example.
 */
const env = (name: string) => process.env[name]?.trim() || undefined;

export const DATABASE_URL = env("DATABASE_URL");
/** Signs sessions and encrypts the permissions of linked music accounts. At least 32 characters. */
export const APP_SECRET = (() => {
  const s = env("APP_SECRET");
  return s && s.length >= 32 ? s : undefined;
})();
/** Accounts need somewhere to keep them and a secret to sign the sessions. */
export const ACCOUNTS = env("ACCOUNTS") === "on" && !!DATABASE_URL && !!APP_SECRET;
export const CONTACT_EMAIL = env("CONTACT_EMAIL");
/** To send the link that resets a forgotten password. */
export const SMTP_URL = env("SMTP_URL");
export const MAIL_FROM = env("MAIL_FROM");

export const SPOTIFY = { id: env("SPOTIFY_CLIENT_ID"), secret: env("SPOTIFY_CLIENT_SECRET") };
export const GOOGLE = { id: env("GOOGLE_CLIENT_ID"), secret: env("GOOGLE_CLIENT_SECRET") };
