// How many steps of arithmetic this browser does in a millisecond, from the runs it has done. cost() of a model says how many
// a run needs; with both an estimate is honest. The server and the card say their own pace (GET /status, flow/need.js).
// A desktop does about 1.5 to 2 million, a phone perhaps a quarter of that. Before the first run: something between the two, rather too slow.
const KEY = 'sid-ml-speed', FIRST = 8e5, LEAST = 5e4, MOST = 3e6
// Nothing outside of these bounds is believed: neither one strange run, nor what was learned when cost() promised several times too many steps.
const sure = (v) => Math.min(MOST, Math.max(LEAST, v))

const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }
export const speed = () => { const { browser } = kept(); return browser > 0 ? sure(browser) : FIRST }
export const speeds = () => ({ browser: speed() }) // until studio/CardSet.jsx asks for none
export function learnSpeed(result) {
  const { cost, ms, stopped, stream } = result ?? {} // a file learned in pieces: its cost is that of training in memory, its time is not
  if (stopped || stream || !(cost?.ops > 1e6) || !(ms > 20)) return // too short to say anything
  try { localStorage.setItem(KEY, JSON.stringify({ browser: speed() * 0.6 + sure(cost.ops / ms) * 0.4 })) } catch { /* the next estimate is as good as this one */ }
}
