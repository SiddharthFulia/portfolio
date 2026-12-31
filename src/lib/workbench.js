// The Workbench from somewhere else than its button in the header.
//
//   openWorkbench(el)      opens it as if the button in the header had been pressed.
//                          Closed again, the focus goes back to el
//   knowsWorkbench()       has it ever been open in this browser? Then nothing on a
//                          page needs to tell about it any more
//
// Navbar.jsx is the one that opens it, and reports here that it was open.
const KEY = "wb-known";
let known = false, open = null;
try { known = !!localStorage.getItem(KEY); } catch { /* storage is off: known for this visit only */ }

export const knowsWorkbench = () => known;
export const sawWorkbench = () => {
  if (known) return;
  known = true;
  try { localStorage.setItem(KEY, "1"); } catch { /* the same */ }
};

export const openWorkbench = (from) => open?.(from);
export const onOpenWorkbench = (fn) => { open = fn; return () => { if (open === fn) open = null; }; };
