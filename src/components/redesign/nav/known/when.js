// Whoever has opened the Workbench once knows what is in it and is left alone.
// Everybody else is shown the cards once a day, on three days at the most.
const KEY = "bench-known";
const DAYS = 3;
const DAY = 20 * 36e5; // tomorrow morning is another day, this evening is not

const read = () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return null; } };
const write = (v) => { try { localStorage.setItem(KEY, v); return true; } catch { return false; } };

export const isKnown = () => read() === "open";
export const setKnown = () => write("open");

/** Is there a showing left today? No where nothing can be kept: it would come back on every page. */
export const due = () => {
  const v = read();
  if (v === null || v === "open") return false;
  const [n = 0, at = 0] = v.split(" ").map(Number);
  return n < DAYS && Date.now() - at > DAY;
};

/** Counts a showing. Gives back a function that takes it back, or false where nothing can be kept. */
export const count = () => {
  const before = read() ?? "";
  return write(`${(parseInt(before, 10) || 0) + 1} ${Date.now()}`) && (() => isKnown() || write(before));
};
