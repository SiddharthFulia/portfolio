// When the box of the vault comes up by itself. A refused request opens it. Once somebody closed
// it, it stays closed until they press something that needs the vault, or load the page again:
// many pages ask every few seconds, and each of those questions is refused, too.
// Nothing of the browser in here, so that node can test it (scripts/test-vault-box.mjs).

const SOON = 1500 // ms after a press in which something new still belongs to it: a list that waits for the last letter, a tab that is loaded first

export function makeBox(now = () => performance.now(), later = (f) => setTimeout(f, 0)) {
  let shut = false, press = 0, pressing = false, turn = 0
  const refused = new Set() // what was refused since then
  return {
    /** A press of any kind: the finger, the mouse, Enter. */
    pressed() { press = now(); pressing = true; const mine = ++turn; later(() => { if (mine === turn) pressing = false }) },
    /** Closed without the password. The press that did it doesn't count. */
    closed() { shut = true; press = 0; pressing = false; refused.clear() },
    opened() { shut = false },
    /** Before a request goes out -> what mayAsk() wants to know about it. */
    begins: () => ({ at: now(), pressing }),
    /** It was refused: may the box come up for it? */
    mayAsk(name, { at, pressing: then }) {
      if (!shut) return true
      const before = refused.has(name)
      refused.add(name)
      if (!press || at < press) return false
      // What changes something is never sent by the clock. A lookup is: it counts if it began with the press itself, or if
      // it is a new one and came right after.
      return then || !name.startsWith('GET ') || (!before && at - press < SOON)
    },
  }
}

const box = makeBox(() => performance.now())
export default box
if (typeof window !== 'undefined') {
  for (const kind of ['pointerup', 'click', 'submit', 'popstate']) window.addEventListener(kind, box.pressed, true)
  window.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') box.pressed() }, true)
}
