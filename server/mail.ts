import { mkdir, writeFile } from "node:fs/promises";
import nodemailer, { type Transporter } from "nodemailer";
import { SITE_NAME } from "@/content/site";
import { type Locale, fill } from "@/i18n";
import { pagesText } from "@/i18n/pages";
import { MAIL_FROM, ORIGINS, PRODUCTION, SITE_URL, SMTP_URL } from "./settings";

/**
 * "smtp" sends real letters. While developing without a mail server they are written to the folder .mail/,
 * so that everything can be tried. In production without one, null: the site does not offer what needs a letter.
 */
export const mailMode: "smtp" | "folder" | null = SMTP_URL && MAIL_FROM ? "smtp" : PRODUCTION ? null : "folder";
export const OUTBOX = process.env.MAIL_FOLDER || ".mail";

export type Letter = keyof (typeof pagesText)["en"]["mail"]["letters"];

/** The language that the person was using: from the page they will go back to, or from the one that asked. */
export function languageOf(url?: string, request?: Request): Locale {
  const spanish = (address: string | null | undefined) => {
    if (!address) return null;
    try {
      return /^\/es(\/|$)/.test(new URL(address, SITE_URL).pathname);
    } catch {
      return null;
    }
  };
  const back = url ? new URL(url).searchParams.get("callbackURL") : null;
  return (spanish(back) ?? spanish(request?.headers.get("referer"))) ? "es" : "en";
}

const plain = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The same letter as text and as a page. Mail programs understand little, so it is a table with styles written on each thing. */
export function compose(kind: Letter, locale: Locale, url?: string) {
  const t = pagesText[locale].mail;
  const { subject, title, text, button, ignore } = t.letters[kind] as { subject: string; title: string; text: string; button?: string; ignore: string };
  const site = { site: SITE_NAME };
  const home = SITE_URL + (locale === "es" ? "/es" : "");
  const [head, body, foot] = [title, text, ignore].map((x) => fill(x, site));
  const link = url && button ? { url, button: fill(button, site) } : null;
  const font = "font-family:'Segoe UI',Helvetica,Arial,sans-serif";
  const html = `<!doctype html>
<html lang="${locale}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark light"><title>${plain(fill(subject, site))}</title></head>
<body style="margin:0;padding:0;background:#0b0e14">
<div style="display:none;max-height:0;overflow:hidden">${plain(body)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0b0e14" style="background:#0b0e14"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="520" cellpadding="0" cellspacing="0" style="width:100%;max-width:520px">
<tr><td style="padding:0 0 18px;${font};font-size:18px;font-weight:800;color:#f3f6f9"><a href="${plain(home)}" style="color:#f3f6f9;text-decoration:none">&#127813;&nbsp; ${plain(SITE_NAME)}</a></td></tr>
<tr><td bgcolor="#12161d" style="background:#12161d;border:2px solid #39424c;padding:36px 32px">
<h1 style="margin:0 0 14px;${font};font-size:26px;line-height:1.2;color:#f3f6f9">${plain(head)}</h1>
<p style="margin:0 0 26px;${font};font-size:17px;line-height:1.55;color:#c3cdd8">${plain(body)}</p>${
    link
      ? `
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#d13a28" style="background:#d13a28"><a href="${plain(link.url)}" style="display:inline-block;padding:15px 26px;${font};font-size:17px;font-weight:700;color:#ffffff;text-decoration:none">${plain(link.button)}</a></td></tr></table>
<p style="margin:24px 0 0;${font};font-size:14px;line-height:1.5;color:#a9b5c2">${plain(t.copy)}<br><a href="${plain(link.url)}" style="color:#a9b5c2;word-break:break-all">${plain(link.url)}</a></p>`
      : ""
  }
</td></tr>
<tr><td style="padding:18px 0 0;${font};font-size:14px;line-height:1.5;color:#8e9bab">${plain(foot)}</td></tr>
</table></td></tr></table>
</body></html>`;
  return { subject: fill(subject, site), text: [head, body, ...(link ? [`${link.button}:\n${link.url}`] : []), foot].join("\n\n"), html };
}

let made: Transporter | undefined;
const transport = () =>
  (made ??= nodemailer.createTransport({
    url: SMTP_URL,
    pool: true,
    maxConnections: 3,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    // the letters are made here, so nothing in them has to be read from a file or an address
    disableFileAccess: true,
    disableUrlAccess: true,
  }));

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function sendMail(kind: Letter, to: string, locale: Locale, url?: string) {
  if (!mailMode) return;
  // a link that leads anywhere else is never sent
  if (url && !ORIGINS.includes(new URL(url).origin)) throw new Error("a link to another site");
  const letter = compose(kind, locale, url);
  if (mailMode === "folder") {
    const name = `${OUTBOX}/${new Date().toISOString().replace(/[:.]/g, "-")}-${kind}`;
    await mkdir(OUTBOX, { recursive: true });
    await Promise.all([writeFile(`${name}.html`, letter.html), writeFile(`${name}.txt`, `To: ${to}\nSubject: ${letter.subject}\n\n${letter.text}\n`)]);
    console.log(`No mail server, so the letter "${letter.subject}" is in ${name}.html${url ? `\n  Its link: ${url}` : ""}`);
    return;
  }
  // as an address and nothing else, so that nobody can write two of them in one
  const mail = { from: MAIL_FROM, to: { name: "", address: to }, ...letter, headers: { "Auto-Submitted": "auto-generated" } };
  for (let left = 2; ; left--) {
    try {
      return void (await transport().sendMail(mail));
    } catch (e) {
      if (!left) throw e;
      await wait(1500);
    }
  }
}

export function closeMail() {
  made?.close();
  made = undefined;
}
