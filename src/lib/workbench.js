// What this browser remembers about the Workbench, and opening it from a page.
//
//   openWorkbench(el)      opens it as if the button in the header had been pressed.
//                          Closed again, the focus goes back to el
//   knowsWorkbench()       has it ever been open here, in whatever way? Then nobody is told
//                          about it any more: not by the button (nav/known), not by the
//                          shelf at the end of a page (sections/shelf)
//   cardsDue()             may the button show its cards? Once a day, on three days at the most
//   countCards()           they were shown
//
// Navbar.jsx is the one that opens it, and reports with sawWorkbench() that it was open.
const KEY = "bench-known"; // "open", or how often the cards were shown and when the last time
const DAYS = 3;
const DAY = 20 * 36e5; // tomorrow morning is another day, this evening is not

const read = () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return null; } };
const write = (v) => { try { localStorage.setItem(KEY, v); return true; } catch { return false; } };

let known = false; // where nothing can be kept, it holds until the page is loaded again
export const knowsWorkbench = () => (known ||= read() === "open");
export const sawWorkbench = () => { if (!knowsWorkbench()) { known = true; write("open"); } };

/** No where nothing can be kept: the cards would come back on every page. */
export const cardsDue = () => {
  const v = read();
  if (v === null || knowsWorkbench()) return false;
  const [n = 0, at = 0] = v.split(" ").map(Number);
  return n < DAYS && Date.now() - at > DAY;
};

/** Gives back a function that takes it back, or false where nothing can be kept. */
export const countCards = () => {
  const before = read() ?? "";
  return write(`${(parseInt(before, 10) || 0) + 1} ${Date.now()}`) && (() => knowsWorkbench() || write(before));
};

let open = null;
export const openWorkbench = (from) => open?.(from);
export const onOpenWorkbench = (fn) => { open = fn; return () => { if (open === fn) open = null; }; };
