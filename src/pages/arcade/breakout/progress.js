// How far somebody has come, kept in this browser: which levels are open, the
// stars of each and the level played last.
import { savedCustom } from '../../../components/arcade/savedMode'
import { LEVELS, hitsIn, rowsOf } from './levels.js'
import { CUSTOM_SCHEMA } from './rules.js'

const KEY = 'codex.breakout.levels'

// Up to 2026 only the best score was kept. Whoever has it got through at least
// as many walls as it takes to earn it, so those levels are open from the start.
const openFor = (best) => {
  const rows = Math.min(5, rowsOf(savedCustom('breakout', CUSTOM_SCHEMA)))
  let open = 1, sum = 0
  for (const i of LEVELS.keys()) { sum += 20 * hitsIn(i, rows); if (best >= sum) open = i + 2 }
  return Math.min(LEVELS.length, open)
}

export function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY))
    if (!p) return { open: openFor(Number(localStorage.getItem('codex.breakout.best') ?? localStorage.getItem('arcade.breakout.best')) || 0), stars: {}, last: 0 }
    const open = Math.max(1, Math.min(LEVELS.length, Math.floor(p.open) || 1))
    const stars = Object.fromEntries(Object.entries(p.stars || {}).filter(([i, n]) => LEVELS[i] && n >= 1 && n <= 3))
    return { open, stars, last: Number.isInteger(p.last) && p.last >= 0 && p.last < open ? p.last : 0 }
  } catch { return { open: 1, stars: {}, last: 0 } }
}

export const saveProgress = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* private mode */ } }
export const allStars = ({ stars }) => Object.values(stars).reduce((n, s) => n + s, 0)
