/**
 * Checks that every file made by someone else has its licence on record and is still the same file,
 * then writes the readable version of the record. `npm run licences`
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
type Work = { kind: "music" | "font"; id: string; world?: string; title: string; author: string; from?: string; licence: string; source: string; archived?: string; text: string; evidence?: string; checked: string; use?: string; changes: string; files: { path: string; sha256: string; original?: string }[] };
type Ledger = { own: { id: string; made: string[]; files: string[] }[]; works: Work[]; software: { name: string; author: string; licence: string; source: string }[] };

/** Licences that allow a website with paid plans. Anything with "NC" (non-commercial) or "ND" must never enter. */
const ALLOWED = new Set(["CC0-1.0", "OFL-1.1", "CC-BY-4.0", "CC-BY-3.0"]);
/** Folders where a file without a record is an error. */
const WATCHED = ["public/audio", "src/fonts/files", "art/fonts"];

const walk = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)])) : []);

export function checkLicences(root = ROOT) {
  const ledger: Ledger = JSON.parse(readFileSync(join(root, "licenses/ledger.json"), "utf8"));
  const errors: string[] = [];
  const known = new Set<string>();
  const ids = new Set<string>();
  for (const w of ledger.works) {
    if (ids.has(w.id)) errors.push(`${w.id}: appears twice`);
    ids.add(w.id);
    if (!ALLOWED.has(w.licence)) errors.push(`${w.id}: the licence ${w.licence} is not allowed here`);
    for (const p of [w.text, w.evidence]) if (p && !existsSync(join(root, p))) errors.push(`${w.id}: ${p} is missing`);
    if (w.kind === "music" && !w.evidence) errors.push(`${w.id}: there is no proof of the licence`);
    for (const f of w.files) {
      known.add(f.path);
      if (!existsSync(join(root, f.path))) errors.push(`${w.id}: ${f.path} is missing`);
      else if (createHash("sha256").update(readFileSync(join(root, f.path))).digest("hex") !== f.sha256) errors.push(`${w.id}: ${f.path} is not the file that was checked`);
    }
  }
  for (const dir of WATCHED)
    for (const file of walk(join(root, dir))) {
      const p = relative(root, file).replaceAll("\\", "/");
      if (!known.has(p) && !p.endsWith(".mjs")) errors.push(`${p}: nobody wrote down its licence`);
    }
  return { ledger, errors };
}

function certificates({ works, software }: Ledger) {
  const music = works.filter((w) => w.kind === "music");
  const fonts = works.filter((w) => w.kind === "font");
  const one = (w: Work) => `### ${w.title}

| | |
| --- | --- |
| Author | ${w.author} |
${w.from ? `| Published in | ${w.from} |\n` : ""}| Licence | ${w.licence === "CC0-1.0" ? "[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/): no rights reserved. Commercial use and changes are allowed and credit is optional." : "[SIL Open Font License 1.1](https://openfontlicense.org): free to use on websites, also commercial ones. The font may not be sold on its own."} |
| Source | <${w.source}> |
${w.archived ? `| Copy of that page kept by the Internet Archive | <${w.archived}> |\n` : ""}| Licence text | [${w.text}](../${w.text}) |
${w.evidence ? `| Proof saved here | [${w.evidence}](../${w.evidence}) |\n` : ""}| Checked on | ${w.checked} |
| Changes | ${w.changes} |

${w.files.map((f) => `- \`${f.path}\`\n  SHA-256 \`${f.sha256}\`${f.original ? `\n  Original: <${f.original}>` : ""}`).join("\n")}
`;
  return `# Certificates of licence

This file is written by \`npm run licences\` from [ledger.json](ledger.json). Do not edit it by hand.

It covers everything on the site that was made by someone else. Each file has a fingerprint (SHA-256): if the
file on the site has the same fingerprint as the one below, it is exactly the file whose licence was checked.

## Made for this project

| What | Where it comes from | Licence |
| --- | --- | --- |
| Every scene, picture, icon and frame | Painted by the programs in \`art/\`. No photographs, stock art or pictures by other people went in. | Yours |
| Music and background sounds that are not listed below | Synthesised while you listen by the code in \`src/audio/\`. No samples. | Yours |

These programs were written with the help of an AI assistant (Claude). That does not limit how you use the result.
In some countries, though, work made with AI may have weak copyright protection or none, which matters if you
want to stop somebody else from copying it. Ask a lawyer if that is important for your business.

## Recorded music

${music.map(one).join("\n")}
## Typefaces

${fonts.map(one).join("\n")}
## Software that runs on the site

| Name | Author | Licence |
| --- | --- | --- |
${software.map((s) => `| [${s.name}](${s.source}) | ${s.author} | ${s.licence} |`).join("\n")}

GSAP is free for commercial websites. Its licence does not allow building a visual animation editor that competes
with Webflow, which this site is not.

## If you add something

1. Only use work whose licence allows commercial use. Avoid anything with “NC” (non-commercial) in the licence.
2. Get it from the page of its author. Many uploads elsewhere are labelled “CC0” by people who do not own them.
3. Save proof of the licence in \`licenses/evidence\` and add an entry to \`ledger.json\`.
4. Run \`npm run licences\`. The tests also fail if a sound or a font has no entry.
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  const { ledger, errors } = checkLicences();
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  writeFileSync(join(ROOT, "licenses/CERTIFICATES.md"), certificates(ledger));
  console.log(`${ledger.works.length} works checked, licenses/CERTIFICATES.md written`);
}
