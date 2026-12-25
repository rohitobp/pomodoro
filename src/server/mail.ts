import "server-only";
import nodemailer from "nodemailer";
import { SITE_NAME, SITE_URL } from "@/content/site";
import { type Locale, fill } from "@/i18n";
import { pagesText } from "@/i18n/pages";
import { MAIL_FROM, SMTP_URL } from "./settings";

/** Without a mail server there is no way to reset a forgotten password, and the form does not offer it. */
export const mailReady = !!(SMTP_URL && MAIL_FROM);

const plain = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** The link says which language the person was using: it leads back to /es/… or to the English pages. */
const languageOf = (url: string): Locale => (/^\/es(\/|$|\?)/.test((new URL(url).searchParams.get("callbackURL") ?? "").replace(SITE_URL, "")) ? "es" : "en");

export async function sendMail(kind: "reset", to: string, url: string) {
  if (!mailReady) return;
  const t = pagesText[languageOf(url)].mail[kind];
  const name = { site: SITE_NAME };
  await nodemailer.createTransport(SMTP_URL!).sendMail({
    from: MAIL_FROM,
    // as an address and nothing else, so that nobody can write two of them in one
    to: { name: "", address: to },
    subject: fill(t.subject, name),
    text: `${fill(t.text, name)}\n\n${url}\n\n${t.ignore}`,
    html: `<p>${plain(fill(t.text, name))}</p><p><a href="${plain(url)}">${plain(t.button)}</a></p><p>${plain(t.ignore)}</p>`,
  });
}
