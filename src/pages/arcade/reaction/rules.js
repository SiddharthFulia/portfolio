// The rules of the three tests, without picture, sound or clock.
//   const run = newRun(mode, cfg)
//   arm(run)               ms until the next burst; in Stroop also run.word and run.ink
//   early(run)             pressed too soon: true when the run goes on
//   hit(run, ms)           a time counts: true when that was the last one
//   answer(run, name, ms)  Stroop: 'wrong', 'next' or 'done'
//   result(run)            the time of the whole run
//   limitOf(mode, cfg)     ms the result has to stay under

export const MODES = { single: 'Single', sequence: 'Average', stroop: 'Stroop' }
export const DIFFICULTIES = {
  Easy:   { minWait: 2000, maxWait: 4000, trialCount: 3,  falseStartPenalty: 0,   under: 400 },
  Medium: { minWait: 1200, maxWait: 3600, trialCount: 5,  falseStartPenalty: 100, under: 290 },
  Hard:   { minWait: 500,  maxWait: 1500, trialCount: 10, falseStartPenalty: 200, under: 260 },
}
// To choose among six colours takes more than twice as long as to press at once.
export const limitOf = (mode, { under }) => (mode === 'stroop' ? Math.round(under * 0.26) * 10 : under)
export const COLOURS = [
  { name: 'Red',    rgb: [232, 40, 52] },
  { name: 'Green',  rgb: [26, 176, 78] },
  { name: 'Blue',   rgb: [38, 104, 246] },
  { name: 'Yellow', rgb: [252, 204, 18] },
  { name: 'Purple', rgb: [150, 62, 226] },
  { name: 'Cyan',   rgb: [10, 200, 226] },
]

export const newRun = (mode, cfg, any = Math.random) => ({ mode, cfg, any, goal: mode === 'single' ? 1 : cfg.trialCount, times: [], owed: 0, word: null, ink: null })

export function arm(run) {
  const { any, cfg } = run
  if (run.mode !== 'stroop') return cfg.minWait + any() * Math.max(0, cfg.maxWait - cfg.minWait)
  run.word = COLOURS[Math.floor(any() * COLOURS.length)]
  run.ink = run.word
  if (any() > 0.35) {
    const others = COLOURS.filter((c) => c !== run.word)
    run.ink = others[Math.floor(any() * others.length)]
  }
  return 800 + any() * 1500
}
// In Average the false start is paid for on this try.
export function early(run) {
  if (run.mode !== 'sequence') return false
  run.owed += run.cfg.falseStartPenalty
  return true
}
export function hit(run, ms) {
  run.times.push(ms + run.owed)
  run.owed = 0
  return run.times.length >= run.goal
}
export const answer = (run, name, ms) => (name !== run.ink.name ? 'wrong' : hit(run, ms) ? 'done' : 'next')
export const result = (run) => run.times.reduce((a, b) => a + b, 0) / run.times.length
export const median = (list) => {
  const s = [...list].sort((a, b) => a - b), m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
