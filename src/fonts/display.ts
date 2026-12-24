import local from "next/font/local";

/** One display face per world: a poster gothic, a broken-pen blackletter and a round pop face. */
export const dela = local({ src: "./files/DelaGothicOne-400.woff2", weight: "400", variable: "--font-dela", fallback: ["Impact", "sans-serif"], display: "swap" });
export const gotisch = local({ src: "./files/GrenzeGotisch.woff2", weight: "500 800", variable: "--font-gotisch", fallback: ["Old English Text MT", "Georgia", "serif"], display: "swap" });
export const mochiy = local({ src: "./files/MochiyPopOne-400.woff2", weight: "400", variable: "--font-mochiy", fallback: ["Arial Rounded MT Bold", "sans-serif"], display: "swap" });
