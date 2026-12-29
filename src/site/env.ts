import "server-only";

/** What the pages need to know about how the site is set up. The rest is a matter of the backend, which has its own settings. */
export const ACCOUNTS = !!process.env.API_URL?.trim();
export const CONTACT_EMAIL = process.env.CONTACT_EMAIL?.trim() || undefined;
