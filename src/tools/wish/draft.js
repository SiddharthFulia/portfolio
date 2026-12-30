// What somebody has written into the wish so far. It survives a reload of this
// tab, and a search that found nothing can put its words in.
const DRAFT = "sid-wish";
const COUNT = "sid-wishes";
const PER_DAY = 3;
export const MOST = 600; // characters

const attempt = (job, otherwise) => { try { return job() ?? otherwise; } catch { return otherwise; } }; // private windows may refuse to store

export const EMPTY = { text: "", shelf: "", email: "" };
export const readDraft = () => ({ ...EMPTY, ...attempt(() => JSON.parse(sessionStorage.getItem(DRAFT)), EMPTY) });
export const keepDraft = (draft) => attempt(() => (draft.text || draft.shelf || draft.email ? sessionStorage.setItem(DRAFT, JSON.stringify(draft)) : sessionStorage.removeItem(DRAFT)));

/** Adds words from the search. What somebody wrote stays; words of an earlier search make room. */
export function bringWords(words) {
  const draft = readDraft();
  const text = draft.text.trim() === draft.brought ? "" : draft.text.trim();
  if (!text.includes(words)) keepDraft({ ...draft, brought: words, text: (text ? `${text}\n${words}` : words).slice(0, MOST) });
}

const sentToday = () => attempt(() => { const [day, n] = JSON.parse(localStorage.getItem(COUNT)); return day === new Date().toDateString() ? n : 0; }, 0);
export const wishesLeft = () => PER_DAY - sentToday();
export const countWish = () => attempt(() => localStorage.setItem(COUNT, JSON.stringify([new Date().toDateString(), sentToday() + 1])));
