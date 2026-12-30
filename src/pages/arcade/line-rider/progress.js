// How far somebody has come, kept in this browser: which levels are open, the
// stars of each, the last place and what was drawn there.
import { LEVELS } from './levels'

const KEY = 'linerider-levels'
export const VALLEY = 'valley'

const fresh = () => ({ open: 1, stars: {}, last: 0, tracks: {} })

export function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY))
    if (!p || typeof p !== 'object') return fresh()
    const open = Math.max(1, Math.min(LEVELS.length, Math.floor(p.open) || 1))
    const stars = Object.fromEntries(Object.entries(p.stars || {}).filter(([i, n]) => LEVELS[i] && n >= 0 && n <= 3))
    const tracks = Object.fromEntries(Object.entries(p.tracks || {}).filter(([i, t]) => LEVELS[i] && Array.isArray(t) && t.every((s) => Array.isArray(s?.pts) && s.pts.length > 1 && s.pts.every((q) => Array.isArray(q) && q.every(Number.isFinite)))))
    return { open, stars, tracks, last: p.last === VALLEY || (Number.isInteger(p.last) && p.last >= 0 && p.last < open) ? p.last : open - 1 }
  } catch { return fresh() }
}

export const saveProgress = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* private mode */ } }

export const allStars = ({ stars }) => Object.values(stars).reduce((n, s) => n + s, 0)
