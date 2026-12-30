// How palettes are made: from a rule, from words, and for charts.
import { delta2000, hex, oklch, readColor, seenBy, toGamut, toLab, toOklch } from "./color.js";

const TURNS = { free: null, analog: [0, 28, -28, 52, -52], pair: [0, 180, 12, 192, -12], split: [0, 150, 210, 12, 198], triad: [0, 120, 240, 12, 132], square: [0, 90, 180, 270, 12], mono: [0, 0, 0, 0, 0] };
export const RULES = [["free", "Free"], ["analog", "Neighbours"], ["pair", "Opposites"], ["split", "Split opposites"], ["triad", "Triangle"], ["square", "Square"], ["mono", "One hue"]];
// light, chroma: from the calm ends to the loud middle
const PARTS = [[0.27, 0.06], [0.93, 0.045], [0.62, 0.19], [0.78, 0.15], [0.47, 0.14], [0.86, 0.09], [0.36, 0.1], [0.7, 0.17]];
const pick = (list, dice) => list[Math.floor(dice() * list.length)];

/** `many` colours by a rule. Colours that are kept stay where they are. */
export function makePalette({ many, rule, keep = [], base, dice = Math.random }) {
  const held = keep.find(Boolean) ?? base, from = held && readColor(held), hue = from && toOklch(from)[1] > 0.02 ? toOklch(from)[2] : dice() * 360;
  const turns = TURNS[rule] ?? pick(Object.values(TURNS).filter(Boolean), dice), parts = [...PARTS.slice(0, 2), ...PARTS.slice(2).sort(() => dice() - 0.5)].slice(0, many);
  const soft = 0.6 + dice() * 0.6;
  let k = 0;
  const made = Array.from({ length: many }, (_, i) => {
    if (keep[i]) return keep[i];
    if (base && i === 2 && !keep.some(Boolean)) return hex(toGamut(readColor(base)));
    const [l, c] = parts[i], h = hue + turns[(i < 2 ? i : k++ + (from ? 1 : 0)) % turns.length] + (dice() - 0.5) * 8;
    return hex(oklch(l + (dice() - 0.5) * 0.06, c * soft, (h + 720) % 360));
  });
  return made;
}

// ── Words ──────────────────────────────────────────────────────
const LEXICON = `
sun ffc53d ff8f1f|sunrise ffb199 ff7a59 ffd97a|sunset ff6b4a c2416c 5b2a6e ffb347|dusk 5c4b7d e08d79 2d2a4a|night 0f1b3d 1f2f66 c9d4ff|midnight 0b1026 27306b|star f7e08a 101a3a|moon d9dee8 3b4668|sky 7cc4f2 d8eefb|cloud e8edf2 b8c4d1|storm 3d4a5c 8a98a8 f2d14b|rain 6f8ba3 b9cbd8|snow f4f8fb c5dbe8 7ea3bd|ice d5f1f6 8fd0e0 3d8ca8|winter dcebf3 5d87a6 2b3f5c|spring b7dd6b f7b4c6 fff1a8|summer ffcf33 2ba8d9 ff6f52|autumn c4501b e39a2d 7a2f16 5c5a1e|fall c4501b e39a2d 7a2f16
sea 0f6f8c 57b8c4 d8eee9|ocean 0a3d62 1b7fa6 8fd3dd|beach f2dcae 58b9c9 fff6e2|sand e6d0a4 c4a470|wave 2590b5 bfe6ee|river 3f87a6 a9d0d6|lake 2f6f8f 9cc6c2|island 2aa89a f4d58d 0d5c63|coral ff7f61 ffc2ae|shell fbe3d6 e8b7a4|pirate 1b1b22 a8231d d9a441|sailor 1a2f52 f5f1e6 c8322f
forest 1f4d2b 4c8a4a a6bf7a|jungle 0e5a3a 3aa35a d6e05a|tree 5c7f3a 6f4a2b|leaf 5fa83f c5de8b|grass 6cb33e d5e88f|moss 6b7a35 a8ad62|fern 3f7d4b 9cc79a|garden 5a9c4b e8668a f6d860|flower e85d8a f7c948 6fb35a|rose d6336c f6b6c8 6d1f3a|lavender a78bda dcd0f2 6b5a9c|tulip e8364f ffb52e 4a9a53|sunflower f9b71a 5b3a1a 6c9a3b|cherry b3123a f7a8b8 3c7a3f|blossom fbc4d4 fdeef2 a65a72|desert d9a066 b5562f f0dcb4|mountain 5d6b78 a9b6bf 39423f|earth 7a5536 a98457 5c6b3a|stone 8b8a86 c9c6bf|clay b5653f e0a986|fire ff4d1a ffb21a 7a1408|lava e2300f 2a1210 ff9a2e|smoke 6f7378 b7babd|gold d4a017 f4dd8c 6b4e0b|silver c0c5cc 7d8590|copper b8673a 5c8f82|bronze a5722c 5e3f17|steel 6c7f91 2f3a45|neon 39ff88 ff2bd6 00e0ff 14121f
coffee 4b2e1e a47551 e8d3b9|espresso 2b1810 7b4a2b|tea a8672c e8c98c 6a7f3f|matcha a6bd6b e6edc6 5d7a3a|chocolate 4a2617 8a4b2a d9b08c|vanilla f7ecc9 e5cf95|honey e59d1c fbdc84|caramel c67a2b f0c27f|cinnamon a4501f e0a573|cream fff4dc e9d3a5|milk fbf8f0 dfe6ea|bread d49a5a f3dcb0|butter fbe38a f6c945|lemon ffe53b f8f3a6 8fb339|lime b5e61d 4c9a2a|orange ff8a1f ffd08a|peach ffbe98 ffe6d3 e67e5b|strawberry e6324b ffc7cf 4f9a4a|raspberry c4215b f29ab8|blueberry 3f4d8f 9aa6dd|grape 5f2f7a a874c4|plum 6a2c5c c98bb6|wine 6d1430 b9506a|olive 7a7a2e c9c68a|mint a5e3c9 3a9c83|melon ff9b71 b8dc7a|watermelon f0435c 2f8f4e ffd9dd|avocado 6b8e3a d9e3a0 5a3a22|tomato e23b24 3f8a3f|pepper c2261d 2b2a26|curry d9941e 8a4a12|sushi ff8c69 f7f7f2 1f3d2f|candy ff6fae 8fe3f0 fff07a|bubblegum ff8ac4 7fd6f2|icecream fbd3e0 fdf1c7 a8e0d1 a5683a
love e0245e ff9fb5 6b0f2a|romance c94f7c f5c9d6|joy ffcb2e ff7f50 3fc1c9|happy ffd23f ff6b6b 4ecdc4|calm 8fb8c9 dbe9e6 5c7c86|peace a7c7b7 eef3e6|sad 5b6f8c a3b1c4|anger c3201f 2a1a1a|dream b9a6f2 f6c6ea a5d8f3|magic 6a2fd0 ff6ad5 1f1147|power 1a1a1a d4202a|energy ff5a1f ffd400|hope 9bd3c4 fff2c2|trust 1f5fa8 cfe1f5|luxury 1a1714 c9a45c f3ead7|cozy b5573a f0d9b9 5a3b2e|warm e8743b f7c78a|cold 5b9fc4 dff0f7|fresh 7fd36a e8f9d8 26a69a|clean f5fbfd 5db7de|vintage a9744f d9c29c 5f7a76|retro e4572e f3a712 2e8a88 f6ecd2|modern 15171c 4b7bec f1f3f6|minimal f4f3f0 1c1c1e c9c4bb|bold ff2e4c 08233e ffd52e|soft f2dfe6 dfe6f2 e6f2e2|dark 14141a 33343f|light fafafa e3e7ee|quiet c9ccc4 7f8a86|wild e8431f 1f7a4d f5c518|royal 3b1c71 d4af37|child ffcc33 ff6b6b 5ac8fa 7ed957|baby cfe8f7 fbdbe3 fff4c7|wedding f7efe6 d8b9a4 a3b096|party ff2d87 ffd400 7a2cff 00c2d1|christmas b3141d 1e6b3a f0d58a|halloween ff7518 1c1420 6a2c91|easter f9d5e5 cdeac0 fff3b0 b8c0ff|birthday ff5d8f ffd166 4cc9f0|music 7a2cff ff4d8d 1a1230|jazz 1d2b4f c98a2b 7a1f2b|rock 1c1c1e c1121f 8d99ae|dance ff3cac 784ba0 2b86c5|space 0b0d2a 4a2a8a e65cff 8be0ff|galaxy 1b0f3b 6b2fa0 ff8fd0|robot 5a6b7c 00c2b2 dfe5ea|future 0a0f2c 00e5ff b14aff|computer 1f2933 35c46a|code 0f1720 5ad19a|money 2f7a4b cfe3c4|bank 12355b c8a24a|office 3a4a5e d5dbe3|book 7a4a2e f0e4cd|paper f6f1e4 3a3732|ink 14213d f4f1ea|school f2b705 2a6f4e c8322b|city 3b4252 f0a830 c4ccd8|tokyo ff2e63 0b1b3b f4f4f4 21d4d9|paris c8b8a6 2f3e5c e3a7a0|london 9b1c1f 2c3440 bfc5c9|india ff9933 138808 e5007a f7c02c|africa c1541c 2e5e34 f0b429|cat e0995a 3a3330 f3e6d5|dog a8713f f1dfc3|fox d9541e f7ede2 2f2522|tiger f28a1b 1c1714 fff3e0|flamingo ff7f9f ffd0c7 2f8f83|peacock 0b6e6e 1a4fa3 7ab648|bee f7c212 1f1b14|butterfly f28c28 5b3fa0 2b2622|dragon 1f7a4a c1272d e8b83a|unicorn f6b7e0 b8a9f5 a6e3f0 fff2b8|red d92b2b|blue 2563eb|green 2f9e44|yellow facc15|purple 7c3aed|pink ec4899|brown 7b4b2a|black 111114|white fafafa|grey 8a8f98|gray 8a8f98|teal 0f9d9d|turquoise 2bc4b6|violet 7f3fe0|indigo 4338ca|beige e8dcc4|navy 14284f|maroon 7a1f2b`;
const WORDS = new Map(LEXICON.trim().split(/[\n|]/).map((e) => { const [w, ...c] = e.split(" "); return [w, c.map((x) => `#${x}`)]; }));
export const KNOWN_WORDS = [...WORDS.keys()];
const find = (w) => WORDS.get(w) ?? WORDS.get(w.replace(/s$/, "")) ?? WORDS.get(w.replace(/es$/, "")) ?? WORDS.get(w.replace(/y$/, "")) ?? WORDS.get(w.replace(/ies$/, "y")) ?? WORDS.get(w.replace(/ing$/, "")) ?? null;
const SMALL = new Set("the a an and or of in on at to for with by from my our your is it as very".split(" "));
const sum = (w) => [...w].reduce((n, c) => (Math.imul(n, 31) + c.codePointAt(0)) >>> 0, 7);

/** Colours for a few words: what each word gave, and `many` of them from dark to light. */
export function fromWords(text, many) {
  const words = [...new Set(text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [])].filter((w) => !SMALL.has(w)).slice(0, 8);
  const gave = words.map((w) => { const known = find(w), n = sum(w); return { word: w, known: !!known, colors: known ?? [hex(oklch(0.45 + ((n >>> 9) % 40) / 100, 0.09 + ((n >>> 5) % 9) / 100, n % 360))] }; });
  const all = [];
  for (let i = 0; all.length < 24 && gave.some((g) => g.colors[i]); i++) for (const g of gave) if (g.colors[i] && all.every((c) => delta2000(toLab(readColor(c)), toLab(readColor(g.colors[i]))) > 7)) all.push(g.colors[i]);
  let chosen = all.slice(0, many);
  // too few: shades of the ones there are, light and dark in turn
  for (let i = 0; chosen.length && chosen.length < many; i++) { const [l, c, h] = toOklch(readColor(chosen[i % Math.max(1, all.length)])); const v = [0.95, 0.24, 0.82, 0.4, 0.68, 0.55][i % 6]; chosen = [...chosen, hex(oklch(Math.abs(v - l) < 0.06 ? v - 0.12 : v, c * (v > 0.9 ? 0.35 : 0.7), h + i * 6))]; }
  return { gave, colors: chosen.sort((a, b) => toOklch(readColor(a))[0] - toOklch(readColor(b))[0]) };
}

// ── Charts ─────────────────────────────────────────────────────
const lab = (c) => toLab(c);
/** The smallest step between any two, for usual eyes and for the three common kinds of colour blindness. */
export function weakestStep(list) {
  let least = Infinity, who = null;
  const cs = list.map(readColor);
  for (const eye of [null, "protan", "deutan", "tritan"]) { const seen = cs.map((c) => lab(eye ? seenBy(c, eye) : c)); for (let i = 0; i < seen.length; i++) for (let k = i + 1; k < seen.length; k++) { const d = delta2000(seen[i], seen[k]); if (d < least) { least = d; who = [i, k, eye]; } } }
  return { least, who };
}
/** Colours that stay apart for everybody: each next one is the farthest from those there are. */
export function forCharts({ kind, many, hue, dark }) {
  if (kind === "low") return Array.from({ length: many }, (_, i) => { const t = many > 1 ? i / (many - 1) : 0; return hex(oklch(dark ? 0.32 + 0.6 * t : 0.94 - 0.62 * t, 0.045 + 0.13 * Math.sin(Math.PI * (0.18 + t * 0.62)), hue + (dark ? -t : t) * 38)); });
  if (kind === "both") return Array.from({ length: many }, (_, i) => { const t = many > 1 ? (i / (many - 1)) * 2 - 1 : 0, k = Math.abs(t); return hex(oklch(dark ? 0.3 + 0.48 * k : 0.95 - 0.47 * k, 0.012 + 0.155 * k, t < 0 ? hue : hue + 165)); });
  const lights = dark ? [0.68, 0.8, 0.57, 0.88] : [0.6, 0.72, 0.48, 0.38], pool = [];
  for (const l of lights) for (let h = 0; h < 360; h += 10) { const c = oklch(l, 0.15, h); pool.push({ c, seen: [null, "protan", "deutan", "tritan"].map((e) => lab(e ? seenBy(c, e) : c)) }); }
  const first = oklch(lights[0], 0.16, hue), out = [{ c: first, seen: [null, "protan", "deutan", "tritan"].map((e) => lab(e ? seenBy(first, e) : first)) }];
  while (out.length < many) { let best = null, far = -1; for (const p of pool) { let least = Infinity; for (const o of out) for (let e = 0; e < 4; e++) least = Math.min(least, delta2000(p.seen[e], o.seen[e]) * (e ? 1.15 : 1)); if (least > far) { far = least; best = p; } } out.push(best); }
  return out.map((o) => hex(o.c));
}

// ── Dark from light ────────────────────────────────────────────
const JOBS = { back: [0.17, 0.35], card: [0.215, 0.4], field: [0.26, 0.45], line: [0.34, 0.5], text: [0.94, 0.4], soft: [0.74, 0.6] };
/** What a colour does in a theme, guessed from its name and from how light it is. */
export function jobOf(name, value) {
  const [l, c] = toOklch(readColor(value)), n = name.toLowerCase();
  if (/(on|-)?(foreground|text|ink|heading|title|body)\b/.test(n) && c < 0.12) return /muted|soft|second|sub|2|3/.test(n) ? "soft" : l > 0.9 ? "keep" : "text";
  if (/border|line|divider|outline|ring/.test(n) && c < 0.1) return "line";
  if (/card|surface|panel|popover|sheet/.test(n) && l > 0.8) return "card";
  if (/input|field|muted|subtle|hover/.test(n) && l > 0.8 && c < 0.06) return "field";
  if (/back|bg|page|base/.test(n) && l > 0.8) return "back";
  if (c > 0.06) return l > 0.86 ? "tint" : "accent";
  return l > 0.955 ? "back" : l > 0.9 ? "field" : l > 0.7 ? "line" : l > 0.42 ? "soft" : "text";
}
// a dark yellow looks like mud: the greys of a warm theme lean to brown
const warm = (h) => (h > 55 && h < 120 ? 55 : h);
/** The hue most of its greys share, for the pure white and black among them. */
export const hueOfGreys = (list) => { const g = list.map((v) => toOklch(readColor(v))).filter(([, c]) => c > 0.004 && c < 0.06); return g.length ? g[0][2] : 270; };
export function toDark(value, job, { deep = 17, tint = 100, lift = 100, hue = 270 } = {}) {
  const color = readColor(value), [l, c, h] = toOklch(color), shift = (deep - 17) / 100;
  if (job === "keep") return hex(color);
  if (job === "accent") return hex(oklch(Math.min(0.86, l + (0.74 - l) * (0.55 * (lift / 100)) + 0.02), c * 0.94, h));
  if (job === "tint") return hex(oklch(0.27 + shift, Math.min(0.07, c * 1.1), h));
  const [to, k] = JOBS[job];
  return hex(oklch(["text", "soft"].includes(job) ? to : Math.max(0.04, to + shift), Math.min(0.045, Math.max(c, 0.012) * k + 0.004) * (tint / 100), warm(c > 0.004 ? h : hue)));
}
