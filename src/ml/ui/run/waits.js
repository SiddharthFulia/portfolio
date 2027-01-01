// Does a run on the server or the card take so long because its file goes out slowly? Then the page says so.
//   const waits = makeWaits();  waits(report, now) → true | false        report: of data/send.js; null while the run isn't at work
// That the model waits is not enough: a quick one waits for every line, 99 % of the time also at 14 MB a second. So both
// have to be true for a while: the part that is needed next is not there yet, nearly always, and little of the file gets through.
export const SPAN = 15_000
const USUAL = 2.5e6 // bytes of the file in a second: the 20 Mbit/s the page reckons with (flow/need.js). Said below half of it, and no more once it is reached

export function makeWaits() {
  let marks = [], waited = 0, open = false, says = false
  return (r, now) => {
    if (!r || r.phase !== 'train') { marks = []; waited = 0; open = false; says = false; return says }
    if (open && marks.length) waited += now - marks.at(-1).now
    open = r.piecesNow.some((p) => p.pass === r.pass && p.number === r.piece && p.state !== 'released')
    marks.push({ now, waited, bytes: r.pass * r.bytesAll + r.bytes })
    while (marks.length > 2 && now - marks[1].now >= SPAN) marks.shift()
    const from = marks[0], ms = now - from.now
    if (ms >= SPAN) { const share = (waited - from.waited) / ms, speed = (marks.at(-1).bytes - from.bytes) / (ms / 1000); says = says ? share > 0.66 && speed < USUAL : share >= 0.9 && speed < USUAL / 2 }
    return says
  }
}
