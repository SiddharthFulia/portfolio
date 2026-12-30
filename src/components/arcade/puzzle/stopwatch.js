// Counts the seconds a puzzle is being solved. While it rests it remembers how
// much of a second had already begun, so nobody gains or loses time by opening
// the rules, changing the tab or loading the page again.
//
//   count(n)   n more seconds have passed, nearly always 1
//   part       ms of the second that had begun, from the last visit
const MOST = 2000 // ms one step may take: a computer that slept has not played

export default function stopwatch(count, part = 0, { now = () => performance.now(), later = setTimeout, never = clearTimeout } = {}) {
  let since = 0, timer = null
  const begun = () => (timer === null ? part : part + Math.min(now() - since, MOST))
  const go = () => {
    if (timer !== null) return
    since = now()
    timer = later(beat, Math.max(0, 1000 - part))
  }
  const rest = () => { part = begun(); never(timer); timer = null }
  const beat = () => {
    rest()
    const whole = Math.floor(part / 1000)
    part -= whole * 1000
    go()
    if (whole) count(whole)
  }
  return { go, rest, begun, reset: () => { rest(); part = 0 } }
}
