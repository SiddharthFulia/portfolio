// Drawings that are wider than the screen: where they are pushed to, so that one sees what the step is about.
//   node --test scripts/test-algorithm-rows.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { aim } from '../src/algorithms/scene/aim.js'

const put = (...xs) => xs.map((x) => [x, x + 50])
const view = { left: 0, width: 300 }, shows = (left, x) => x >= left && x + 50 <= left + 300
test('nothing is pushed while all of it is seen', () => { assert.equal(aim({ ...view, at: put(40, 200) }), null); assert.equal(aim({ ...view, at: [] }), null) })
test('two places that fit are both shown', () => { const left = aim({ ...view, at: put(400, 600) }); assert.ok(shows(left, 400) && shows(left, 600)) })
test('two places that are too far apart: the one that moved is shown, never the middle between them', () => {
  assert.ok(shows(aim({ ...view, at: put(0, 800), moved: put(800) }), 800))
  assert.ok(shows(aim({ left: 550, width: 300, at: put(40, 800), moved: put(40) }), 40))
})
test('both moved and neither fits with the other: one of them is shown, and if one is already seen nothing jumps', () => {
  assert.ok(shows(aim({ left: 300, width: 300, at: put(0, 800), moved: put(0, 800) }), 0))
  assert.equal(aim({ left: 550, width: 300, at: put(0, 700), moved: put(0, 700) }), null)
})
test('nothing moved and one of them is seen: it stays', () => { assert.equal(aim({ left: 550, width: 300, at: put(0, 700) }), null) })
test('a new value goes before the place in focus, if both do not fit', () => { assert.ok(shows(aim({ ...view, at: put(0), fresh: put(700) }), 700)) })
test('without a place in focus it is about the coloured ones, from their beginning', () => {
  assert.ok(shows(aim({ ...view, at: [], marked: put(500, 560) }), 500))
  const long = aim({ ...view, at: [], marked: put(500, 600, 700, 800, 900) }); assert.ok(shows(long, 500))
  assert.equal(aim({ left: 650, width: 300, at: [], marked: put(500, 600, 700, 800, 900) }), null)
})
test('a wide place is shown to its end, and of one that is wider than the screen the beginning', () => {
  const left = aim({ left: 68, width: 304, at: [[312, 386]] }); assert.ok(left <= 312 && left + 304 >= 386)
  assert.equal(aim({ left: 200, width: 300, at: [[120, 465]] }), 120)
})
test('a smaller drawing is measured at its size', () => { assert.equal(aim({ ...view, at: put(300), scale: 0.8 }), null); assert.notEqual(aim({ ...view, at: put(300) }), null); assert.equal(aim({ left: 250, width: 300, at: put(500), scale: 0.5 }), 112.5) })
