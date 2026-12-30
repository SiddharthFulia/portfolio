// Tracks and points of Rhythm Tap, without picture, sound or clock.
//   const track = fitTrack(TRACKS[0], cfg)     for so many drums, at this tempo
//                         track.quiet are the notes the band plays itself
//   const run = newRun(track, cfg)      run.goal notes have to be hit
//   pass(run, t)          the notes that are lost at t (ms since the start)
//   tap(run, lane, t)     { note, judge, pts }, or null for a beat into nothing

export const DIFFICULTIES = {
  Easy:   { bpmMult: 0.8, laneCount: 3, hitTolerance: 160, comboBonus: 10, share: 0.7,  apart: 340, pairs: false },
  Medium: { bpmMult: 1.0, laneCount: 4, hitTolerance: 140, comboBonus: 20, share: 0.87, apart: 200, pairs: true },
  Hard:   { bpmMult: 1.3, laneCount: 5, hitTolerance: 80,  comboBonus: 30, share: 0.8,  apart: 160, pairs: true },
}
export const KEYS = ['d', 'f', 'j', 'k', 'l']
export const TRAVEL = 1400 // ms from the lamp down to the drum

// Windows in ms at a tolerance of 140; the others grow and shrink with it.
const PERFECT = 40, GREAT = 80, GOOD = 140, LATE = 40 // so far past the window a note is lost
const POINTS = { perfect: 300, great: 200, good: 100, miss: 0 }

// One character for a sixteenth: a lane, `.` for a rest, `*` for two lanes at once.
const INTRO = 2000, SCALE = [0, 3, 5, 7, 10, 12, 15, 12, 10, 7, 5, 3] // semitones above the root
function build(rows, step, root) {
  const notes = []
  let t = INTRO
  rows.join('').split('').forEach((ch, i) => {
    if (ch === '*') {
      const a = Math.floor(Math.random() * 4)
      let b = Math.floor(Math.random() * 4)
      if (b === a) b = (a + 1) % 4
      notes.push({ lane: a, t, melody: root }, { lane: b, t, melody: root * 1.5 })
    } else if (ch !== '.') notes.push({ lane: Number(ch), t, melody: root * 2 ** (SCALE[i % 12] / 12) })
    t += step
  })
  return { notes, root, duration: t + 2000 }
}
export const TRACKS = [
  {
    id: 'neon', name: 'Neon Pulse', bpm: 100, difficulty: 1,
    ...build(['0.1.2.3.', '0.2.1.3.', '01.23.01', '..2.3.1.', '3.2.1.0.', '.0.1.2.3', '0.1.2.3.', '..*...*.'], 150, 196),
  },
  {
    id: 'rush', name: 'Rush Hour', bpm: 132, difficulty: 2,
    ...build(['0.2.1.3.', '01.23.01', '0123.201', '.10.32.1', '2.0.1.3.', '*..*..*.', '0.1.2.3.', '3210.123', '01.10.23', '.0.1.2.3'], 60000 / 132 / 4, 261),
  },
  {
    id: 'storm', name: 'Storm Front', bpm: 156, difficulty: 3,
    ...build(['01230123', '32103210', '01.02.03', '*.*.*.*.', '0.1.2.3.', '01230123', '30201202', '*.1.*.3.', '01023012', '32.10.32', '01230123', '*..*..*.'], 60000 / 156 / 4, 330),
  },
]

// The tracks are written for four lanes at their own tempo. The first note waits
// for a whole number of half bars, so every note lies on the beat of the drums.
// Nobody has to hit more than one drum every `apart` ms, or two at once without
// `pairs`: what is too much for that, the band plays. Custom leaves out nothing.
export function fitTrack(track, { bpmMult, laneCount, apart = 0, pairs = true }) {
  const bpm = Math.round(track.bpm * bpmMult), bar = 120000 / bpm, intro = bar * Math.ceil(1700 / bar)
  const at = (t) => intro + ((t - INTRO) * track.bpm) / bpm, taken = new Set(), quiet = []
  let free = 0, before = -1
  const notes = track.notes.map((n, i) => {
    let lane = laneCount === 5 && i % 5 === 4 ? 4 : n.lane % laneCount
    if (taken.has(`${n.t}:${lane}`)) lane = (lane + 1) % laneCount // two at once stay on two lanes
    taken.add(`${n.t}:${lane}`)
    return { ...n, lane, t: at(n.t) }
  })
  const yours = notes.filter((n) => {
    const pair = n.t === before
    if (pair ? !pairs : n.t < free - 1) { quiet.push(n); return false }
    free = pair ? free + apart : n.t + apart
    before = n.t
    return true
  })
  return { ...track, bpm, intro, notes: yours, quiet, duration: at(track.duration) }
}

export const goalOf = (track, { share }) => Math.ceil(track.notes.length * share)
export const newRun = (track, cfg) => ({
  cfg, track, score: 0, combo: 0, most: 0, counts: { perfect: 0, great: 0, good: 0, miss: 0 },
  notes: track.notes.map((n, id) => ({ ...n, id, judge: null })), goal: goalOf(track, cfg),
})
export const hitsOf = ({ counts }) => counts.perfect + counts.great + counts.good
export const times = (run) => Math.min(4, 1 + Math.floor(run.combo / run.cfg.comboBonus))

function mark(run, note, judge) {
  const pts = POINTS[judge] * times(run)
  note.judge = judge
  run.counts[judge]++
  run.score += pts
  run.combo = judge === 'miss' ? 0 : run.combo + 1
  run.most = Math.max(run.most, run.combo)
  return { note, judge, pts }
}
export const pass = (run, t) => run.notes.filter((n) => !n.judge && t - n.t > run.cfg.hitTolerance + LATE).map((n) => mark(run, n, 'miss'))
export function tap(run, lane, t) {
  const tol = run.cfg.hitTolerance, k = tol / GOOD
  let note = null, off = Infinity
  for (const n of run.notes) { const d = Math.abs(t - n.t); if (!n.judge && n.lane === lane && d < off) { off = d; note = n } }
  if (!note || off > tol + LATE) return null
  return mark(run, note, off <= PERFECT * k ? 'perfect' : off <= GREAT * k ? 'great' : off <= tol ? 'good' : 'miss')
}
export function accuracy({ counts: { perfect, great, good, miss } }) {
  const all = perfect + great + good + miss
  return all ? Math.round((perfect * 100 + great * 75 + good * 40) / all) : 100
}
