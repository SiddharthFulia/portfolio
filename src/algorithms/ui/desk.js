// How somebody has set up the desk, in their own browser: side by side or the page to
// read, where the dividers stand, the version of each language, and whose solutions were
// opened. From then on the hidden tests of such a problem show what is in them.
const KEY = 'algo-desk', MOST = 1500
export const USUAL = { split: 0.5, low: 0.46 }

const share = (x, usual) => (typeof x === 'number' && x > 0.05 && x < 0.95 ? x : usual)
const read = () => {
  let x
  try { x = JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { /* forbidden or broken */ }
  const versions = Object.fromEntries(Object.entries(x?.versions ?? {}).filter(([, v]) => typeof v === 'string'))
  return { view: x?.view === 'read' ? 'read' : 'desk', split: share(x?.split, USUAL.split), low: share(x?.low, USUAL.low), versions, seen: Array.isArray(x?.seen) ? x.seen.filter((s) => typeof s === 'string') : [] }
}
let now = null
export const deskNow = () => (now ??= read())
export function keepDesk(change) {
  now = { ...read(), ...change }
  try { localStorage.setItem(KEY, JSON.stringify(now)) } catch { /* full or forbidden: it lasts for this visit */ }
}

/** Was the solution of this problem opened once? */
export const wasOpened = (slug) => deskNow().seen.includes(slug)
export const markOpen = (slug) => { if (!wasOpened(slug)) keepDesk({ seen: [slug, ...deskNow().seen].slice(0, MOST) }) }
