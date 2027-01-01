// How many steps of arithmetic this browser does in a millisecond, from the runs it has done. cost() of a model says how many
// a run needs; with both an estimate is honest. The server and the card say their own pace (GET /status, flow/need.js).
const KEY = 'sid-ml-speed', FIRST = 4e5 // before the first run

const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }
export const speed = () => (kept().browser > 0 ? kept().browser : FIRST)
export const speeds = () => ({ browser: speed() }) // until studio/CardSet.jsx asks for none
export function learnSpeed(result) {
  const { cost, ms, stopped, stream } = result ?? {} // a file learned in pieces: its cost is that of training in memory, its time is not
  if (stopped || stream || !(cost?.ops > 1e6) || !(ms > 20)) return // too short to say anything
  try { localStorage.setItem(KEY, JSON.stringify({ browser: speed() * 0.6 + (cost.ops / ms) * 0.4 })) } catch { /* the next estimate is as good as this one */ }
}
