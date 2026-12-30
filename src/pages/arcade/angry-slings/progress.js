// How far somebody has come, kept in this browser: which levels are open, the
// fewest stones each took, and the level played last.
import { LEVELS } from './rules.js'

const KEY = 'codex.angry-slings.levels'
export const OLD_BEST = 'slings-best'
export const readBest = () => { try { return Number(localStorage.getItem(OLD_BEST)) || 0 } catch { return 0 } }

// Up to 2026 only the best score was kept, and every run began at level 1. The
// levels it takes to earn that score are open from the start: a level pays at
// least 500 points a jar, so this is more than enough.
const openFor = (best) => {
  let open = 1, sum = 0
  LEVELS.forEach((l, i) => { sum += l.jars.length * 500; if (best >= sum) open = i + 2 })
  return Math.min(LEVELS.length, open)
}

export function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY))
    if (!p) return { open: openFor(readBest()), used: {}, last: 0 }
    const open = Math.max(1, Math.min(LEVELS.length, Math.floor(p.open) || 1))
    const used = Object.fromEntries(Object.entries(p.used || {}).filter(([i, n]) => LEVELS[i] && n >= 1))
    return { open, used, last: Number.isInteger(p.last) && p.last >= 0 && p.last < open ? p.last : 0 }
  } catch { return { open: 1, used: {}, last: 0 } }
}
export const saveProgress = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* private window */ } }
