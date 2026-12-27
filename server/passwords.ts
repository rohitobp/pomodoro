/** Words that most guessed passwords are built on. What people add around them (years, 123, !) does not help. */
const COMMON = new Set(
  `password passwort contrasena contraseña motdepasse senha qwerty qwertyuiop asdfgh asdfghjkl zxcvbn zxcvbnm azerty letmein welcome bienvenido admin administrator administrador
  iloveyou teamo tequiero princess princesa sunshine football futbol baseball basketball dragon monkey master shadow superman batman pokemon naruto michael jordan jennifer
  abc abcd abcdef login access secret secreto trustno whatever freedom liberty computer internet google facebook instagram pomodoro mipomodoro tomato tomate tokyo darkfantasy anime
  hello hola test testing prueba user usuario guest changeme default root love amor angel jesus charlie summer verano winter invierno spring primavera autumn barcelona realmadrid madrid mexico argentina`.split(/\s+/),
);
const ROWS = ["01234567890123456789", "abcdefghijklmnopqrstuvwxyz", "qwertyuiopasdfghjklzxcvbnm", "azertyuiopqsdfghjklmwxcvbn", "1qaz2wsx3edc4rfv5tgb6yhn7ujm8ik9ol0p"];
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" };

/** Whether a password is one of the first that somebody would try. */
export function guessable(password: string, email = "") {
  const p = password.toLowerCase().normalize("NFC");
  const letters = p.replace(/[^\p{L}]/gu, "");
  // p4ssw0rd2026! is still that word: first what surrounds it goes, then the disguise
  const plain = (s: string) => [...s].map((c) => LEET[c] ?? c).join("").replace(/[^\p{L}]/gu, "");
  const tail = p.replace(/[^\p{L}]+$/u, "");
  // the same few characters, or a short piece over and over
  if (new Set(p).size < 5 || /^(.{1,5})\1+.{0,4}$/u.test(p)) return true;
  // along the keyboard, in either direction
  const back = [...p].reverse().join("");
  if (ROWS.some((r) => r.includes(p) || r.includes(back))) return true;
  // a well-known word with nothing but numbers and signs around it
  if ([letters, plain(p), plain(tail), plain(tail.replace(/^[^\p{L}]+/u, ""))].some((w) => COMMON.has(w))) return true;
  // their own address
  const [name, place = ""] = email.toLowerCase().split("@");
  if (!name) return false;
  return p === email.toLowerCase() || (name.length > 3 && p.replaceAll(name, "").replace(place, "").replace(/[^\p{L}]/gu, "").length < 3);
}
