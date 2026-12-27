import "server-only";

/** What the pages need to know about how the site is set up. The rest is a matter of the backend, see server/settings.ts. */
export const ACCOUNTS = process.env.ACCOUNTS?.trim() === "on";
export const CONTACT_EMAIL = process.env.CONTACT_EMAIL?.trim() || undefined;
