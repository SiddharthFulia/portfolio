// When an effect may begin its heavier work. Run with: node scripts/test-quiet.mjs
import assert from 'node:assert/strict'
import { waitFor } from '../src/components/effects/quiet.js'

const same = (what, got, want) => { assert.equal(got, want, `${what}: ${got} instead of ${want}`); console.log(`ok  ${what}: ${got}`) }
const at = (more) => waitFor({ now: 10_000, since: 9_000, hand: 0, scroll: 0, held: false, work: 0, uneven: 9_950, heavy: 500, frame: 9_990, loading: false, ...more })

same('nothing going on', at(), 0)
same('the page is still loading', at({ loading: true }), 250)
same('pressed 100 ms ago', at({ hand: 9_900 }), 150)
same('pressed 250 ms ago', at({ hand: 9_750 }), 0)
same('scrolled 100 ms ago', at({ scroll: 9_900 }), 150)
same('scrolled 250 ms ago', at({ scroll: 9_750 }), 0)
same('scrolls, and the frames came evenly for 400 ms', at({ scroll: 9_999, uneven: 9_600 }), 0)
same('scrolls, and they did for 300 ms', at({ scroll: 9_999, uneven: 9_700 }), 100)
same('scrolls evenly, but something held the page up 200 ms ago', at({ scroll: 9_999, uneven: 0, work: 9_800 }), 200)
same('scrolls evenly on a slow machine', at({ scroll: 9_999, uneven: 0, heavy: 5_000 }), 599)
same('between two turns of the wheel on a slow machine', at({ scroll: 9_600, uneven: 0, heavy: 5_000 }), 200)
same('the same on a quick one', at({ scroll: 9_600, uneven: 9_950 }), 0)
same('a slow machine at rest', at({ heavy: 5_000 }), 0)
same('scrolls, and the frames have stopped', at({ scroll: 9_999, uneven: 0, frame: 9_900 }), 250)
same('a press counts on an even scroll too', at({ scroll: 9_999, uneven: 0, hand: 9_999 }), 249)
same('so does the loading', at({ scroll: 9_999, uneven: 0, loading: true }), 250)
same('a finger rests on the glass', at({ held: true }), 250)
same('the page was held up until just now', at({ work: 10_000 }), 250)
same('no frame for 100 ms: the graphics card is busy', at({ frame: 9_900 }), 250)
same('half a millisecond left', at({ work: 9_750.5 }), 1)
same('the later one of the two counts', at({ hand: 9_800, work: 9_900 }), 150)

same('a page that never ends loading', at({ since: 4_000, loading: true }), 0)
same('a page that always works', at({ since: 4_000, work: 10_000 }), 0)
same('a page without frames', at({ since: 4_000, frame: 0 }), 0)
same('a hand still counts after that', at({ since: 4_000, hand: 9_900 }), 150)
same('and an uneven scroll', at({ since: 4_000, scroll: 9_900 }), 150)
same('also where the frames have stopped', at({ since: 4_000, scroll: 9_999, uneven: 0, frame: 0 }), 249)
same('and so does a held finger', at({ since: 4_000, held: true }), 250)
console.log('all fine')
