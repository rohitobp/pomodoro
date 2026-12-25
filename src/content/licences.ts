import ledger from "../../licenses/ledger.json";
import type { World } from "./worlds";

export type Work = { kind: "music" | "font"; id: string; world?: World; title: string; author: string; from?: string; licence: string; source: string; use?: string };

/** The record in licenses/ledger.json, which a test keeps true to the files. */
export const works = ledger.works as Work[];
export const software = ledger.software;

export const LICENCES: Record<string, { name: string; url: string }> = {
  "CC0-1.0": { name: "CC0 1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" },
  "OFL-1.1": { name: "SIL OFL 1.1", url: "https://openfontlicense.org" },
  "CC-BY-4.0": { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" },
  "CC-BY-3.0": { name: "CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0/" },
};
