/** onKeyDown for a role="radiogroup" of one's own buttons: the arrows go through it and choose, as in every other switch.
 *  With tabIndex 0 on the chosen one and -1 on the rest, Tab stops at the group once. */
export function radioKeys(e) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], all = [...e.currentTarget.querySelectorAll("[role=radio]")], i = all.indexOf(document.activeElement);
  if (!step || i < 0) return;
  e.preventDefault();
  const next = all[(i + step + all.length) % all.length];
  next.focus(); next.click();
}
