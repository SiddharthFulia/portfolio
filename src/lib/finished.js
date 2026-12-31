// Somebody has just got something out of the page: a result was copied or
// saved, an algorithm is at its last step. The line to support the site
// (components/support/Line.jsx) listens; `where` names one of several.
const heard = new Set();
export const finished = (what, where) => heard.forEach((f) => f(what, where));
export const onFinished = (f) => { heard.add(f); return () => { heard.delete(f); }; };
