// Where every single letter of a page is, exactly: by following how the page is
// drawn, not by guessing from the length of a line. For finding words that get
// marked or blacked out. Places are in points from the TOP left, as seen.
import { point, times } from "./paint.js";

const UP = 0.9, DOWN = 0.23; // of the size, above and below the line the letters stand on

/** All letters of a page, also hidden ones and those in fields and notes: { s, x, y, w, h, base, size }. */
export async function lettersOf(pdf, i) {
  const { OPS } = await import("pdfjs-dist"), page = await pdf.getPage(i + 1), view = page.getViewport({ scale: 1 }), { fnArray, argsArray } = await page.getOperatorList();
  const name = Object.fromEntries(Object.entries(OPS).map(([k, v]) => [v, k])), fonts = new Map(), out = [], stack = [];
  const fontOf = async (id) => {
    if (!fonts.has(id)) { const box = id.startsWith("g_") ? page.commonObjs : page.objs, f = await Promise.race([new Promise((ok) => box.get(id, ok)), new Promise((ok) => setTimeout(ok, 2000))]); fonts.set(id, { k: Math.abs(f?.fontMatrix?.[0] || 0.001), down: !!f?.vertical }); }
    return fonts.get(id);
  };
  let s = { ctm: [1, 0, 0, 1, 0, 0], tm: [1, 0, 0, 1, 0, 0], x: 0, y: 0, lx: 0, ly: 0, lead: 0, rise: 0, cs: 0, ws: 0, h: 1, size: 0, dir: 1, font: { k: 0.001 } };
  const step = (x, y) => { s.lx += x; s.ly += y; s.x = s.lx; s.y = s.ly; };
  for (let n = 0; n < fnArray.length; n++) {
    const a = argsArray[n];
    switch (name[fnArray[n]]) {
      case "save": case "beginGroup": stack.push({ ...s }); break;
      case "restore": case "endGroup": case "paintFormXObjectEnd": case "endAnnotation": if (stack.length) s = stack.pop(); break;
      case "transform": s.ctm = times(a, s.ctm); break;
      case "paintFormXObjectBegin": stack.push({ ...s }); if (a[0]) s.ctm = times(a[0], s.ctm); break;
      case "beginAnnotation": stack.push({ ...s }); s.ctm = times(a[3] ?? [1, 0, 0, 1, 0, 0], a[2] ?? [1, 0, 0, 1, 0, 0]); break;
      case "beginText": s.tm = [1, 0, 0, 1, 0, 0]; s.x = s.y = s.lx = s.ly = 0; break;
      case "setTextMatrix": s.tm = Array.from(a.length === 6 ? a : a[0]); s.x = s.y = s.lx = s.ly = 0; break;
      case "moveText": step(a[0], a[1]); break;
      case "setLeadingMoveText": s.lead = a[1]; step(a[0], a[1]); break;
      case "setLeading": s.lead = -a[0]; break;
      case "nextLine": step(0, s.lead); break;
      case "setCharSpacing": s.cs = a[0]; break;
      case "setWordSpacing": s.ws = a[0]; break;
      case "setHScale": s.h = a[0] / 100; break;
      case "setTextRise": s.rise = a[0]; break;
      case "setFont": s.font = await fontOf(a[0]); s.size = Math.abs(a[1]); s.dir = a[1] < 0 ? -1 : 1; break;
      case "showText": {
        const m = times(times(s.tm, s.ctm), view.transform), { font, size } = s, h = s.h * s.dir, up = Math.hypot(m[2], m[3]) * size;
        for (const g of a[0]) {
          if (typeof g === "number") { if (font.down) s.y += (g * size) / 1000; else s.x -= ((g * size) / 1000) * h; continue; }
          const wide = g.width * font.k * size, gap = (g.isSpace ? s.ws : 0) + s.cs;
          const [x0, x1, y0, y1] = font.down ? [s.x - size / 2, s.x + size / 2, s.y - size, s.y] : [s.x, s.x + wide * h, s.y + s.rise - DOWN * size * s.dir, s.y + s.rise + UP * size * s.dir];
          const c = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map((p) => point(m, ...p)), x = Math.min(...c.map((p) => p[0])), y = Math.min(...c.map((p) => p[1]));
          if (g.unicode) out.push({ s: g.unicode, x, y, w: Math.max(...c.map((p) => p[0])) - x, h: Math.max(...c.map((p) => p[1])) - y, base: point(m, s.x, s.y + s.rise), size: up, flat: !font.down && Math.abs(m[1]) < Math.abs(m[0]) * 0.02, tall: font.down || Math.abs(m[0]) < Math.abs(m[1]) * 0.02 });
          if (font.down) s.y -= size - gap; else s.x += (wide + gap * s.dir) * h;
        }
        break;
      }
      default:
    }
  }
  return { letters: out, W: view.width, H: view.height };
}

/** The letters as one text, with the letter behind each sign: { text, at }. Words and lines are parted by one space. */
export function textOf({ letters }) {
  let text = "", last = null;
  const at = [], put = (s, i) => { text += s; for (let k = 0; k < s.length; k++) at.push(i); };
  letters.forEach((l, i) => {
    const end = last && last.x + last.w, same = last && Math.abs(l.base[1] - last.base[1]) < 0.4 * l.size;
    if (last && !/\s$/.test(text) && (last.flat && l.flat ? !same || l.x - end > 0.2 * l.size || l.x < last.x - 0.5 * l.size : Math.hypot(l.base[0] - last.base[0], l.base[1] - last.base[1]) > Math.max(l.size, last.w, last.h) * 1.4)) put(" ", -1);
    const s = l.s.normalize("NFKC").replace(/\s+/g, " ").replace(/[\u00ad\u200b]/g, "");
    if (s.trim()) { put(s, i); last = l; } else if (text && !/\s$/.test(text)) put(" ", i);
  });
  return { text, at };
}

/** One box for each line that some letters stand on, also for lines from top to bottom. Slanted letters get a box each. */
export function boxesOf(list) {
  const out = [];
  for (const l of list) {
    const b = out.at(-1), far = 3 * l.size, line = l.flat ? l.base[1] : l.base[0];
    const near = b && b.flat === l.flat && (l.flat || l.tall) && Math.abs(b.base - line) < 0.4 * l.size && (l.flat ? l.x < b.x + b.w + far && l.x > b.x - far : l.y < b.y + b.h + far && l.y > b.y - far);
    if (near) { const r = Math.max(b.x + b.w, l.x + l.w), low = Math.max(b.y + b.h, l.y + l.h); b.x = Math.min(b.x, l.x); b.y = Math.min(b.y, l.y); b.w = r - b.x; b.h = low - b.y; } else out.push({ x: l.x, y: l.y, w: l.w, h: l.h, base: line, flat: l.flat, size: l.size });
  }
  return out.map(({ x, y, w, h, size }) => ({ x, y, w, h, size }));
}

const same = (s) => { let out = ""; for (const ch of s) { const l = ch.toLowerCase(); out += l.length === ch.length ? l : ch; } return out; };
/** The text once more with the words that are parted at the end of a line in one piece, without the hyphen or with it: { text, at, seams }. */
function joined({ text, at }, hyphen) {
  let out = "", from = 0;
  const places = [], seams = [];
  for (const m of text.matchAll(/(?<=[\p{L}\p{N}])[-\u2010] (?=[\p{L}\p{N}])/gu)) if (at[m.index + 1] === -1) {
    const end = m.index + (hyphen ? 1 : 0);
    out += text.slice(from, end); places.push(...at.slice(from, end)); seams.push(out.length); from = m.index + 2;
  }
  return { text: out + text.slice(from), at: [...places, ...at.slice(from)], seams };
}
/** Every place of a word or a pattern on a page: [[box, …], …]. */
export function findOn(page, what, { whole = false } = {}) {
  const plain = textOf(page), found = [], word = what instanceof RegExp ? what : same(what.normalize("NFKC").replace(/\s+/g, " ").trim()), letter = /[\p{L}\p{N}]/u;
  if (!word) return found;
  for (const { text, at, seams } of [plain, joined(plain), joined(plain, true)]) {
    const add = (from, n) => {
      if (seams && !seams.some((s) => s > from && s < from + n)) return; // found in the plain text already
      const list = [...new Set(at.slice(from, from + n))].filter((i) => i >= 0).map((i) => page.letters[i]); if (list.length) found.push(boxesOf(list));
    };
    if (word instanceof RegExp) { for (const m of text.matchAll(word)) add(m.index, m[0].length); continue; }
    const all = same(text);
    // Arabic and Hebrew stand in the file in either direction
    for (const w of /[\u0590-\u08ff]/.test(word) ? [word, [...word].reverse().join("")] : [word])
      for (let i = all.indexOf(w); i >= 0; i = all.indexOf(w, i + 1)) if (!whole || !(letter.test(all[i - 1] ?? " ") || letter.test(all[i + w.length] ?? " "))) add(i, w.length);
  }
  return found;
}

/** The words of a page as boxes. */
export function wordBoxes(page) {
  const { text, at } = textOf(page);
  return [...text.matchAll(/\S+/g)].map((m) => { const list = [...new Set(at.slice(m.index, m.index + m[0].length))].filter((i) => i >= 0).map((i) => page.letters[i]); const x = Math.min(...list.map((l) => l.x)), y = Math.min(...list.map((l) => l.y)); return { s: m[0], x, y, w: Math.max(...list.map((l) => l.x + l.w)) - x, h: Math.max(...list.map((l) => l.y + l.h)) - y, base: list[0].base[1], size: list[0].size, flat: list[0].flat }; });
}
