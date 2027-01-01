// What the page says while a run waits in the line of our server. No React, no clock of its own:
//
//   lineSaid(events, now) → "Number 37 in line, about 40 seconds"
//
//   events   what the server told, in order: { at, position, estimateMs, again }, `at` is when it arrived
//   now      on the same clock as `at`
//
// Nobody can know at the press who comes right behind, so the first two seconds have no time at all.
// Afterwards it counts down, and may grow once. Before it grows a second time a sentence takes its place.
const QUIET = 2000
const MANY = 'Many people are running programs right now, this takes a little longer.'

/** Seconds as they are shown: up to the next 5 below a minute, up to the next half minute above, never 0. */
export const shownSeconds = (ms) => (ms <= 60_000 ? Math.max(1, Math.ceil(ms / 5000)) * 5 : Math.ceil(ms / 30_000) * 30)
const spelled = (s) => (s < 60 ? `${s} seconds` : s === 60 ? '1 minute' : `${Math.floor(s / 60)}${s % 60 ? '½' : ''} minutes`)
const left = (e, now) => (Number.isFinite(e?.estimateMs) ? shownSeconds(e.estimateMs - (now - e.at)) : null)

export function lineSaid(events, now) {
  let since = null, last = null, grown = 0
  for (const e of events) {
    if (since === null || e.again) { since = e.at; grown = 0; last = null } // cut off by a restart: everything begins anew
    // Only what somebody has seen can grow before their eyes.
    const was = e.at - since >= QUIET ? left(last, e.at) : null, is = left(e, e.at)
    if (was !== null && is !== null && is > was) grown++
    last = e
  }
  if (!(last?.position > 0)) return 'It starts in a moment.'
  const place = last.position === 1 ? 'You are next' : `Number ${last.position.toLocaleString('en-US')} in line`, seconds = left(last, now)
  if (grown > 1) return `${place}. ${MANY}`
  return now - since < QUIET || seconds === null ? place : `${place}, about ${spelled(seconds)}`
}
