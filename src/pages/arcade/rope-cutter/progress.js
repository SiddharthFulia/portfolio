// How far somebody has come, kept in this browser: which levels are open, the
// most drops of water each flower got, and the level played last.
import { LEVELS } from './rules.js'

const KEY = 'codex.rope-cutter.levels'
export const OLD_BEST = 'rope-best'
export const readBest = () => { try { return Number(localStorage.getItem(OLD_BEST)) || 0 } catch { return 0 } }

// Up to 2026 only the best score was kept, and every run began at level 1. A
// level pays at least 1,000 points: what that score can reach is open.
const openFor = (best) => Math.max(1, Math.min(LEVELS.length, Math.floor(best / 1000) + 1))

export function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY))
    if (!p) return { open: openFor(readBest()), got: {}, last: 0 }
    const open = Math.max(1, Math.min(LEVELS.length, Math.floor(p.open) || 1))
    const got = Object.fromEntries(Object.entries(p.got || {}).filter(([i, n]) => LEVELS[i] && n >= 0 && n <= 3))
    return { open, got, last: Number.isInteger(p.last) && p.last >= 0 && p.last < open ? p.last : 0 }
  } catch { return { open: 1, got: {}, last: 0 } }
}
export const saveProgress = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* private window */ } }
