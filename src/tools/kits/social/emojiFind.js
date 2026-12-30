// Reading and searching the list in emojiData.js.
import { fromHindi } from "../text/hindi.js";

/** { groups: { Faces: [...] }, all, by } with { sign, tones, name, words } for each */
export function readEmoji(data) {
  const groups = {}, all = [];
  for (const [g, text] of Object.entries(data)) groups[g] = text.split("\n").map((l) => {
    const i = l.indexOf(" "), raw = l.slice(0, i), tones = raw.endsWith("+"), [name, more = ""] = l.slice(i + 1).split("|"), e = { sign: tones ? raw.slice(0, -1) : raw, tones, name, words: more ? more.split(",") : [] };
    all.push(e);
    return e;
  });
  return { groups, all, by: new Map(all.map((e) => [e.sign, e])) };
}
/** The same person or hand in another skin tone. The hands inside a couple keep theirs. */
export const toned = (sign, tone) => (tone ? sign.replace(/(\p{Emoji_Modifier_Base})\ufe0f?/gu, (m, b, at) => (b === "\u{1f91d}" && at ? m : b + tone)) : sign);

const plain = (s) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}\s]/gu, " ");
// words people type that the list of Unicode does not know
const ALSO = { thanks: "folded hands", "thank you": "folded hands", please: "folded hands", lol: "tears of joy", haha: "tears of joy", ok: "ok hand", yes: "thumbs up", no: "cross mark", congrats: "party popper", congratulations: "party popper", rip: "headstone", ig: "camera", bff: "people hugging", rain: "rain", love: "heart", idk: "shrugging", launch: "rocket", ship: "rocket", idea: "light bulb", hot: "fire", lit: "fire", cool: "sunglasses", done: "check mark", tick: "check mark", win: "trophy",
  // and the words of India
  cricket: "cricket game", rupee: "money bag", rupees: "money bag", rupaya: "money bag", namaste: "folded hands", namaskar: "folded hands", dhanyavad: "folded hands", shukriya: "folded hands", diwali: "diya lamp", divali: "diya lamp", deepavali: "diya lamp", dipavali: "diya lamp", chai: "hot beverage", dil: "red heart", pyar: "red heart", pyaar: "red heart", roti: "flatbread", naan: "flatbread", biryani: "curry rice", mirchi: "hot pepper", mirch: "hot pepper", aam: "mango", auto: "auto rickshaw", mandir: "hindu temple", masjid: "mosque", ghar: "house", hathi: "elephant", haathi: "elephant", bagh: "tiger", mor: "peacock", gaay: "cow", aag: "fire", pani: "droplet", paani: "droplet", chand: "crescent moon", suraj: "sun", phool: "blossom", phul: "blossom", kitab: "books", barish: "rain", shadi: "wedding", shaadi: "wedding", gussa: "angry face", ghadi: "watch", paisa: "money bag", tiranga: "india", bharat: "india", hindustan: "india" };
// words in Hindi letters are spelled in a to z first; these would mean something else in English
const HINDI = { chay: "hot beverage", am: "mango", gay: "cow", ag: "fire" };
export function findEmoji(all, query) {
  const q = plain(fromHindi(query)).trim(), words = q.split(/\s+/).filter(Boolean), also = (/\p{Script=Devanagari}/u.test(query) && HINDI[q]) || ALSO[q], hint = also?.split(" ");
  if (!words.length) { const s = query.trim().replace(/\ufe0f/g, ""); return s ? all.filter((e) => s.includes(e.sign.replace(/\ufe0f/g, ""))) : []; }
  const score = (e) => {
    const name = plain(e.name), parts = name.split(/\s+/), hinted = hint?.every((w) => parts.includes(w) || parts.includes(`${w}s`)) ? (name === also ? 30 : 20) : 0, more = plain(e.words.join(" ")).split(/\s+/);
    let n = 0;
    for (const w of words) { const s = parts.includes(w) ? 6 : more.includes(w) ? 4 : parts.some((p) => p.startsWith(w)) ? 3 : more.some((p) => p.startsWith(w)) ? 2 : 0; if (!s) return hinted && hinted - parts.length * 0.1; n += s; }
    return n + (name === q ? 10 : name.startsWith(q) ? 3 : 0) + hinted - parts.length * 0.1;
  };
  return all.map((e, i) => [score(e), i, e]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[2]);
}
