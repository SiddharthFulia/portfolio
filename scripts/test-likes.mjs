// How long somebody played, and what is said about it: node scripts/test-likes.mjs
import assert from 'node:assert/strict'
import playClock, { LEAST, MOST, QUIET } from '../src/components/arcade/likes/playClock.js'
import { playedInWords, playsInWords, short, timeInWords } from '../src/components/arcade/likes/words.js'

let t = 0, n = 0
const later = (s) => { t += s * 1000 }
const clock = () => {
  const sent = [], own = []
  t = 0; n = 0
  return { c: playClock({ now: () => t, id: () => `round ${++n}`, send: (x) => sent.push([x.round, x.seconds]), keep: (s) => own.push(s) }), sent, own }
}

{ // nothing before the first move, nothing under ten seconds
  const { c, sent, own } = clock()
  c.run(true); later(60); c.flush()
  assert.deepEqual([sent, own], [[], []], 'an open page is no play')
  c.sign({ move: false }); later(60); c.flush()
  assert.deepEqual(sent, [], 'a mouse that passes is no move')
  c.sign(); later(LEAST - 1); c.flush()
  assert.deepEqual([sent, own], [[], [9]], "one's own time is kept, but it is no play yet")
  later(1); c.flush()
  assert.deepEqual([sent, own], [[['round 1', 10]], [9, 1]])
}
{ // one round is one play however often it is told, the next one is another
  const { c, sent } = clock()
  c.run(true); c.sign(); later(30.6); c.flush(); later(3.5); c.flush(); c.flush()
  c.run(false); c.end(); later(500); c.run(true); later(20); c.flush()
  assert.deepEqual(sent, [['round 1', 30], ['round 1', 4]], 'no split second is lost, and the new round waits for its first move')
  c.sign(); later(12); c.run(false); c.end()
  assert.deepEqual(sent.at(-1), ['round 2', 12])
}
{ // the time stands while the game rests
  const { c, sent } = clock()
  c.run(true); c.sign(); later(20); c.run(false); later(1000); c.sign(); later(1000); c.run(true); later(5); c.end()
  assert.deepEqual(sent, [['round 1', 25]])
}
{ // short rounds go on into the next one
  const { c, sent, own } = clock()
  for (let i = 0; i < 4; i++) { c.run(true); c.sign(); later(4); c.run(false); c.end() }
  assert.deepEqual(sent, [['round 1', 12]]); assert.equal(own.reduce((a, b) => a + b), 16)
}
{ // nobody there any more
  const { c, sent } = clock()
  c.run(true); c.sign(); later(3600); c.flush()
  assert.deepEqual(sent, [['round 1', QUIET / 1000]])
  later(3600); c.sign({ move: false }); later(10); c.flush()
  assert.deepEqual(sent.at(-1), ['round 1', 10], 'and back again')
  for (let i = 0; i < 24 * 60; i++) { c.sign({ move: false }); later(60) }
  c.flush()
  assert.equal(sent.at(-1)[1], MOST, 'never more than the server takes')
}

assert.deepEqual([0, 59, 60, 119, 3599, 3600, 7199, 360000].map(timeInWords), ['0 seconds', '59 seconds', '1 minute', '1 minute', '59 minutes', '1 hour', '1 hour', '100 hours'])
assert.deepEqual([[0, 0], [1, 240], [9, 5400], [10, 240], [1500, 10900]].map(([plays, seconds]) => playedInWords({ plays, seconds })), ['', '', '', 'Played 10 times, 4 minutes in all', 'Played 1,500 times, 3 hours in all'])
assert.deepEqual([0, 1, 9, 10, 12690].map(playsInWords), ['', '', '', '10 plays', '12.6K plays'])
assert.deepEqual([1, 9999, 12690, 999999, 1000000].map(short), ['1', '9,999', '12.6K', '999.9K', '1M'])
console.log('likes: the clock and the words are right')
