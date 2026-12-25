import { preload } from "react-dom";
import dela from "./files/DelaGothicOne-400.woff2";
import grenze from "./files/Grenze.woff2";
import gotisch from "./files/GrenzeGotisch.woff2";
import mochiy from "./files/MochiyPopOne-400.woff2";
import kaku500 from "./files/ZenKakuGothicNew-500.woff2";
import kaku700 from "./files/ZenKakuGothicNew-700.woff2";
import kaku900 from "./files/ZenKakuGothicNew-900.woff2";
import maru500 from "./files/ZenMaruGothic-500.woff2";
import maru700 from "./files/ZenMaruGothic-700.woff2";

/** What each page shows before anyone scrolls. The rest of the faces arrive when the page needs them. */
const FIRST = {
  tokyo: [dela, kaku500, kaku700],
  "dark-fantasy": [gotisch, grenze],
  anime: [mochiy, maru500, maru700],
  home: [kaku500, kaku700, kaku900, dela, gotisch, mochiy],
  text: [kaku500, kaku700, kaku900],
};

/** Asks for the typefaces along with the page, before the browser has read the stylesheet that names them. */
export function askForFaces(page: keyof typeof FIRST) {
  for (const url of FIRST[page]) preload(url, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
}
