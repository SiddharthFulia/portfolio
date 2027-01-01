// How many steps of arithmetic a place does in a millisecond, from the runs this browser has
// seen there. cost() of a model says how many a run needs; with both an estimate is honest.
const KEY = 'sid-ml-speed'
export const START = { browser: 4e5, server: 1e6, gpu: 1.6e8 } // before the first run: what the limits of the places stand for

export function speeds() {
  try { return { ...START, ...JSON.parse(localStorage.getItem(KEY)) } } catch { return START }
}
export function learnSpeed(where, result) {
  const { cost, ms, stopped, stream } = result ?? {} // a file learned in pieces: its cost is that of training in memory, its time is not
  if (stopped || stream || !(cost?.ops > 1e6) || !(ms > 20)) return // too short to say anything
  const now = speeds(), seen = cost.ops / ms
  try { localStorage.setItem(KEY, JSON.stringify({ ...now, [where]: now[where] * 0.6 + seen * 0.4 })) } catch { /* the next estimate is as good as this one */ }
}
