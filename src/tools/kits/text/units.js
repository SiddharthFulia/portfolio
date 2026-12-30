// Letters, words and sentences the way a reader counts them: "é" is one letter
// however it is stored, a family emoji is one, and Chinese has words without spaces.
export const lines = (t) => t.replace(/\r\n?/g, "\n").split("\n");
export const many = (n) => n.toLocaleString("en-US");
export const plural = (n, one, more = `${one}s`) => `${many(n)} ${n === 1 ? one : more}`;
export const LETTER = /[\p{L}\p{M}]/u;

const byLetter = new Intl.Segmenter("en", { granularity: "grapheme" });
const byWord = new Intl.Segmenter("en", { granularity: "word" });
const bySentence = new Intl.Segmenter("en", { granularity: "sentence" });

export const letters = (t) => (/^[\x20-\x7e\n\t]*$/.test(t) ? t.split("") : Array.from(byLetter.segment(t), (s) => s.segment));

// Scripts that put no space between words
const JOINED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** Every word with its place: [{ word, at }]. "well-known" and "don't" are one word each. */
export function wordsAt(text) {
  const out = [];
  for (const m of text.matchAll(/[^\s\u2014\u2013\u2026\u200b]+/gu)) {
    if (JOINED.test(m[0])) { for (const s of byWord.segment(m[0])) if (s.isWordLike) out.push({ word: s.segment, at: m.index + s.index }); continue; }
    const a = /[\p{L}\p{N}]/u.exec(m[0]);
    if (!a) continue;
    const word = m[0].slice(a.index).replace(/[^\p{L}\p{M}\p{N}]+$/u, "");
    out.push({ word, at: m.index + a.index });
  }
  return out;
}
export const words = (text) => wordsAt(text).map((w) => w.word);

const SHORT = /(?:^|[\s("'\u201c])(?:Mr|Mrs|Ms|Dr|Prof|St|Sr|Jr|vs|etc|e\.g|i\.e|cf|No|Nr|Fig|Vol|approx|Inc|Ltd|Co|Dept|Gen|Col|Lt|Capt|z\.B|bzw|usw|\p{Lu})\.\s*$/u;
/** Sentences with their place. "Dr. Smith" does not end one. */
export function sentences(text) {
  const out = [];
  let open = null;
  for (const s of bySentence.segment(text)) {
    if (open) open.text += s.segment; else open = { text: s.segment, at: s.index };
    if (SHORT.test(s.segment) && !/\n\s*$/.test(s.segment)) continue;
    if (/[\p{L}\p{N}]/u.test(open.text)) out.push(open);
    open = null;
  }
  if (open && /[\p{L}\p{N}]/u.test(open.text)) out.push(open);
  return out;
}
export const paragraphs = (text) => text.replace(/\r\n?/g, "\n").split(/\n\s*\n/).filter((p) => p.trim());

/** "3 min 20 s" */
export function duration(seconds) {
  const s = Math.max(0, Math.round(seconds)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${m} min` : m ? `${m} min${s % 60 ? ` ${s % 60} s` : ""}` : `${s} s`;
}
export const share = (n, all) => `${((100 * n) / (all || 1)).toFixed(1)}%`;
