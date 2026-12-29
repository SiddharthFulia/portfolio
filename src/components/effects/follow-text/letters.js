// The letters of a heading as single pieces that can turn.
//
// The heading itself is never cut up. While its letters turn, a copy lies
// exactly on top of it and the real text underneath is see-through: it keeps the
// layout, the kerning and the line breaks, and it is what screen readers, the
// clipboard and find in page work with. The copies are pseudo-elements, so there
// is no second text anywhere. At rest the copy is gone.
import "./follow-text.css";

const LOOKS = ["fontFamily", "fontSize", "fontWeight", "fontStyle", "fontStretch", "fontFeatureSettings", "textTransform"];

// A gradient word paints one gradient across all its lines, laid end to end.
function gradientOf(el) {
  const look = getComputedStyle(el);
  if ((look.backgroundClip || look.webkitBackgroundClip) !== "text") return null;
  let before = 0;
  const lines = [...el.getClientRects()].map((box) => ({ box, before: (before += box.width) - box.width }));
  return { image: look.backgroundImage, width: before, lines };
}

/** Lays the copy over the heading. `letters`: { el, x, y }, the centre of each
    in CSS px from the corner of the heading. */
export function cutLetters(heading) {
  const base = heading.getBoundingClientRect();
  const zoom = base.width / heading.offsetWidth || 1; // a heading may be enlarged itself
  const layer = document.createElement("span");
  layer.className = "ft";
  layer.setAttribute("aria-hidden", "true");
  const letters = [], range = document.createRange(), ink = getComputedStyle(heading).color;
  const texts = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);

  while (texts.nextNode()) {
    const text = texts.currentNode, parent = text.parentElement, look = getComputedStyle(parent);
    const gradient = gradientOf(parent);
    const run = document.createElement("span"); // the letters take their looks from it
    for (const name of LOOKS) run.style[name] = look[name];
    if (!gradient && look.color !== ink) run.style.color = look.color; // else it follows the theme
    layer.append(run);
    // Around each letter, for italics that lean out of their box: a gradient
    // paints only inside it.
    const room = Math.ceil(parseFloat(look.fontSize) * 0.3);
    for (const { 0: letter, index } of text.data.matchAll(/\S/gu)) {
      range.setStart(text, index);
      range.setEnd(text, index + letter.length);
      const box = range.getBoundingClientRect();
      if (!box.width) continue;
      const el = document.createElement("i");
      el.dataset.c = letter;
      // The box starts on a whole pixel, or the browser moves the letter to one.
      const inX = room + (box.left % 1), inY = room + (box.top % 1);
      const left = (box.left - base.left) / zoom, top = (box.top - base.top) / zoom;
      Object.assign(el.style, {
        left: `${left - inX}px`, top: `${top - inY}px`, width: `${box.width / zoom}px`, lineHeight: `${box.height / zoom}px`,
        padding: `${inY}px ${room}px ${room}px ${inX}px`,
      });
      if (gradient) {
        const middle = box.top + box.height / 2;
        const line = gradient.lines.find(({ box: b }) => middle > b.top && middle < b.bottom && box.left > b.left - 1 && box.left < b.right) ?? gradient.lines[0];
        el.className = "ft-grad";
        el.style.backgroundImage = gradient.image;
        el.style.backgroundSize = `${gradient.width / zoom}px ${line.box.height / zoom}px`;
        el.style.backgroundPosition = `${inX + (line.box.left - line.before - box.left) / zoom}px ${inY + (line.box.top - box.top) / zoom}px`;
      }
      run.append(el);
      letters.push({ el, x: left + box.width / zoom / 2, y: top + box.height / zoom / 2 });
    }
  }
  return { layer, letters };
}
