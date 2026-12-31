// Which car parks a visitor has solved, and in how many moves at best:
// { Easy: { 4: 9 }, … }, counted from 0. Its own key; the other saved values of
// the game stay as they are.
const KEY = 'codex.rush-hour.done'
export const readDone = () => { try { const all = JSON.parse(localStorage.getItem(KEY)); return all && typeof all === 'object' ? all : {} } catch { return {} } }
export function markDone(all, mode, level, moves) {
  const old = all[mode]?.[level]
  if (level < 0 || (old !== undefined && old <= moves)) return all
  const next = { ...all, [mode]: { ...all[mode], [level]: moves } }
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* private window */ }
  return next
}
// The next one that is still to do, once round; the one after this when all are done.
export function nextLevel(done, level, many) {
  for (let k = 1; k < many; k++) if (done?.[(level + k) % many] === undefined) return (level + k) % many
  return (level + 1) % many
}
