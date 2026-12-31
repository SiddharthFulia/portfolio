// The free valley: no end, no goal but your own. The flag stands near the end of
// the track that leads furthest, so an own track has a finish as well.

import { staysHere } from '../../../lib/player/travel.js'
import { createRide } from './ride.js'
import { curve, lengthOf, even, tidy, through } from './strokes.js'

export const DIFFICULTIES = {
  Easy:   { gravity: 0.22, lineFriction: 0.999, cameraLerp: 0.18 },
  Medium: { gravity: 0.28, lineFriction: 0.995, cameraLerp: 0.12 },
  Hard:   { gravity: 0.38, lineFriction: 0.985, cameraLerp: 0.06 },
}

export const CUSTOM_SCHEMA = {
  gravity:      { label: 'Gravity',        min: 0.10, max: 0.60, step: 0.02,  default: 0.28 },
  lineFriction: { label: 'Smooth snow',    min: 0.95, max: 1.00, step: 0.005, default: 0.995 },
  cameraLerp:   { label: 'Camera follows', min: 0.02, max: 0.30, step: 0.02,  default: 0.12 },
}

export const START = [120, 100]

export function valleyOf(strokes) {
  let flag = null, far = START[0] + 160, low = 0
  for (const s of strokes) {
    const pts = s.pts[0][0] <= s.pts[s.pts.length - 1][0] ? s.pts : [...s.pts].reverse()
    for (const p of pts) low = Math.max(low, p[1])
    const end = pts[pts.length - 1]
    if (end[0] <= far) continue
    far = end[0]
    const line = curve(pts)
    let i = line.length - 1
    while (i > 0 && lengthOf(line.slice(i)) < 46) i--
    flag = line[i].map(Math.round)
  }
  return { start: START, flag, floor: low + 420, ground: [] }
}

export const rideValley = (strokes, { gravity, lineFriction }) => createRide(valleyOf(strokes), strokes, {
  gravity: (gravity / 0.28) * 300, drag: 0.02 + (1 - lineFriction) * 3, hard: 900, endless: true, longest: 60 * 600,
})

// The demo: hills that always fall a little, a jump whose far side lies lower
// than the near one, a loop, and a long run to the flag.
export function demo() {
  const hills = (from, to, y, at = 0) => Array.from({ length: Math.round((to - from) / 40) + 1 }, (_, i) => [from + i * 40, y + i * 40 * 0.27 + 26 * (1 - Math.cos((at + i * 40) / 140))])
  const first = hills(120, 1240, 100), lip = first[first.length - 1]
  const jump = [[lip[0] + 44, lip[1] + 15], [lip[0] + 92, lip[1] + 21], [lip[0] + 140, lip[1] + 18]], edge = jump[2]
  const bank = [[90, 24], [180, 80], [290, 154], [400, 212], [520, 248], [640, 262]].map(([x, y]) => [edge[0] + x, edge[1] + y]), foot = bank[bank.length - 1]
  const r = 52, cx = foot[0] + 90, cy = foot[1] + 2 - r
  const loop = Array.from({ length: 15 }, (_, i) => { const a = Math.PI / 2 - (i + 0.5) * (Math.PI * 2 / 15); return [cx + r * Math.cos(a), cy + r * Math.sin(a)] })
  const out = [[cx + 40, foot[1] + 12], [cx + 130, foot[1] + 26], [cx + 260, foot[1] + 60], [cx + 400, foot[1] + 84], [cx + 560, foot[1] + 92], [cx + 760, foot[1] + 92]]
  const lines = [[...first, ...jump], [...bank, ...loop, ...out]]
  return lines.map((pts) => ({ kind: 'snow', pts: tidy(through(pts), [START]) }))
}

/* ── Saved in this browser ─────────────────────────── */

const TRACK_KEY = 'linerider-track'
const BEST_KEY = 'linerider-best'

// Tracks saved before there were levels have points as { x, y } and no kind.
export function loadTrack() {
  try {
    const raw = JSON.parse(localStorage.getItem(TRACK_KEY))
    if (!Array.isArray(raw)) return []
    return raw.map((t) => ({ kind: t.kind || 'snow', pts: (t.pts || []).map((p) => (Array.isArray(p) ? p : [p.x, p.y])).filter((p) => p.every(Number.isFinite)) }))
      .filter((t) => t.pts.length > 1 && lengthOf(t.pts) > 4)
      .map((t) => ({ ...t, pts: even(t.pts, 12) }))
  } catch { return [] }
}
export const saveTrack = (strokes) => { try { localStorage.setItem(TRACK_KEY, JSON.stringify(strokes.map(({ kind, pts }) => ({ kind, pts: pts.map(([x, y]) => ({ x, y })) })))) } catch { /* private mode */ } }
/** Somebody is logged in, and the track that has just been saved is too long to go along. */
export const onlyHere = () => { try { return Boolean(localStorage.getItem('sid-player')) && staysHere(TRACK_KEY, localStorage.getItem(TRACK_KEY)) } catch { return false } }
export const loadBest = () => { try { return Math.max(0, Number(localStorage.getItem(BEST_KEY)) || 0) } catch { return 0 } }
export const saveBest = (d) => { try { localStorage.setItem(BEST_KEY, String(d)) } catch { /* private mode */ } }
