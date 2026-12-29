// While an answer is written, its newest words are still wet: faint and warm at
// the pen, and cooling to the colour of the text a dozen words behind it. Works on
// the parsed text (a rehype plugin).
//
// How warm a word is depends only on how far behind the pen it is, so nothing has
// to be animated: every few words that arrive move the trail along, across the end
// of a paragraph too. Words are
// grouped so that this stays cheap: only the last groups hold a span per word, and
// the rest are plain text that React never touches again.

const GROUP = 16;                       // words
const REACH = [1, 3, 6, 9, 13];         // words behind the pen, for each step of warmth
/** How many words the trail is long. */
export const TRAIL = REACH[REACH.length - 1];

const span = (className, children, warm) => ({ type: 'element', tagName: 'span', properties: { className: [className], ...(warm && { dataWarm: warm }) }, children });
const text = (value) => ({ type: 'text', value });
const skip = (node) => node.tagName === 'code' || node.tagName === 'pre';

function count(node) {
  if (node.type === 'text') return (node.value.match(/\S+/g) || []).length;
  return skip(node) ? 1 : (node.children || []).reduce((n, c) => n + count(c), 0);
}

const BLOCKS = new Set(['p', 'ul', 'ol', 'li', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
function putTip(node) {
  for (let at = node; ;) {
    const last = [...at.children].reverse().find((c) => c.type === 'element');
    if (last && BLOCKS.has(last.tagName)) { at = last; continue; }
    if (at.type === 'element') at.children.push({ type: 'element', tagName: 'i', properties: { className: ['sw-tip'], ariaHidden: 'true' }, children: [] });
    return;
  }
}

/** `after`: words that already follow this block. */
export function liveWords(after = 0) {
  return (tree) => {
    const total = count(tree) + after;
    let seen = 0;
    let atWord = false;
    const word = (w, place) => span('sw-w', [text(w)], 1 + REACH.findIndex((reach) => total - place <= reach));     // 1 at the pen, 0 has cooled
    const walk = (node) => {
      if (skip(node)) { seen += 1; atWord = false; return; }
      node.children = node.children?.flatMap((child) => {
        if (child.type !== 'text') { walk(child); return child; }
        const words = child.value.match(/\S+\s*/g);
        if (!words) return child;
        const lead = /^\s*/.exec(child.value)[0];
        const groups = lead ? [text(lead)] : [];
        for (let i = 0; i < words.length; i += GROUP) {
          const some = words.slice(i, i + GROUP);
          const first = seen;
          seen += some.length;
          groups.push(span('sw-g', seen > total - TRAIL ? some.map((w, k) => word(w, first + k)) : [text(some.join(''))]));
        }
        atWord = true;
        return groups;
      });
    };
    walk(tree);
    if (!atWord && !after) putTip(tree);      // the last word is the pen; after anything else it needs a place of its own
  };
}
