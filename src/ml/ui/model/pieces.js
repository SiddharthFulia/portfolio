// A formula with several statements beside each other, cut where \quad or \qquad parts them,
// so that they can stand below each other where there is less room. Nothing is cut inside
// braces, environments or \left … \right.
const MARK = /\\(?:begin|left|end|right|qquad|quad)(?![a-zA-Z])|\\[a-zA-Z]+|\\.|[{}]/g
const DEEPER = new Set(['{', '\\begin', '\\left']), HIGHER = new Set(['}', '\\end', '\\right'])

/** [{ tex, gap }], gap in em to the next one. */
export function piecesOf(tex) {
  const out = []
  let depth = 0, from = 0
  for (const { 0: mark, index } of tex.matchAll(MARK)) {
    if (DEEPER.has(mark)) depth++
    else if (HIGHER.has(mark)) depth--
    else if (depth === 0 && (mark === '\\quad' || mark === '\\qquad')) {
      const piece = tex.slice(from, index).trim(), gap = mark === '\\quad' ? 1 : 2
      if (piece) out.push({ tex: piece, gap }); else if (out.length) out.at(-1).gap += gap
      from = index + mark.length
    }
  }
  const last = tex.slice(from).trim()
  if (last) out.push({ tex: last, gap: 0 })
  return out
}

const LEAST = 0.8, SMALLEST = 0.7
/** One formula's steps for `fitted` in stage/fitting.js. Gives every piece in `box` the room there is: smaller by up to a fifth, then broken after signs like = and +. A fraction that still is wider becomes a little smaller once more, and what then is left can be swiped. */
export function* fit(box, tell) {
  yield
  const s = getComputedStyle(box), room = box.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), all = [...box.children]
  tell(room)
  if (room <= 0) return
  yield
  for (const e of all) { e.style.removeProperty('--fit'); delete e.dataset.breaks }
  yield
  const wide = all.map((e) => e.firstElementChild.getBoundingClientRect().width)
  yield
  all.forEach((e, i) => { const by = room / wide[i]; if (by < 1) { e.style.setProperty('--fit', Math.max(LEAST, Math.floor(by * 200) / 200)); if (by < LEAST) e.dataset.breaks = '' } })
  yield
  const long = all.filter((e) => 'breaks' in e.dataset).map((e) => [e, e.firstElementChild.scrollWidth])
  yield
  for (const [e, w] of long) if (w > room + 1) e.style.setProperty('--fit', Math.max(SMALLEST, Math.floor(LEAST * (room / w) * 200) / 200))
  yield
  const more = box.scrollWidth > box.clientWidth + 1
  yield
  if (more) box.tabIndex = 0; else box.removeAttribute('tabindex')
}
