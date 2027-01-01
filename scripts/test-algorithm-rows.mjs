// Drawings that are wider than the screen: which rows stay, which are pushed sideways, and where to.
//   node --test scripts/test-algorithm-rows.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { aim } from '../src/algorithms/scene/aim.js'
import { LAYOUTS, rowsOf } from '../src/algorithms/scene/layouts/index.js'

const row = (...states) => ({ view: { type: 'row' }, states: states.map((s) => (Array.isArray(s) || typeof s === 'string' ? { cells: s } : s)) })
const plans = (W, ...parts) => { const rows = rowsOf(parts); return parts.map((p) => LAYOUTS.row.plan(p.states, W, p.view, rows)) }
const stay = (W, ...parts) => plans(W, ...parts).map((p) => p.full > W && p.w === W)
const places = (n) => Array.from({ length: n }, (_, i) => i)

test('a short word stays, the long text is pushed', () => {
  assert.deepEqual(stay(334, row('papa can plan'), row('pan')), [false, true])
})
test('where everything fits, no row is different from before', () => {
  const [a, b] = plans(700, row('papa can plan'), row('pan'))
  assert.equal(a.w, 700); assert.equal(b.w, 700); assert.equal(a.left, b.left); assert.equal(a.cell, b.cell)
})
test('what stays keeps its columns: place 2 stands below place 2 until somebody pushes', () => {
  const text = row('papa can plan'), word = row('pan'), [a, b] = plans(334, text, word), x = (s, p, k) => LAYOUTS.row.draw(s, p).filter((q) => q.t === 'cell')[k].v[0]
  assert.equal(x(text.states[0], a, 2), x(word.states[0], b, 2))
})
test('numbers and their sums stand place under place, with one or two places more', () => {
  const long = (n) => row(places(n).map((i) => 1000 + i)), six = plans(300, long(6), row(places(1)))[0]
  assert.equal(six.full, 300) // six fit, and seven do not
  assert.ok(plans(300, long(7), row(places(1)))[0].full > 302)
  assert.deepEqual(stay(300, long(6), long(7)), [false, false])
  assert.deepEqual(stay(300, long(6), long(8)), [false, false])
  assert.deepEqual(stay(300, long(6), long(9)), [true, false])
})
test('a row that grows is measured at its longest', () => {
  assert.deepEqual(stay(304, row(places(14)), row([], places(3), places(13))), [false, false])
})
test('a word that is moved along a text goes with it, and the text goes too; what belongs to neither stays', () => {
  const text = row('cocococoa'), word = row({ cells: 'coco', shift: 0 }, { cells: 'coco', shift: 9 }), border = row([0, 0, 1, 2])
  assert.deepEqual(stay(304, text, word, border), [false, false, true])
})
test('a short word that is moved only a little along a long text goes with it as well', () => {
  assert.deepEqual(stay(304, row(places(14)), row({ cells: 'abcd', shift: 0 }, { cells: 'abcd', shift: 3 })), [false, false])
})
test('a pointer behind the last place counts as a place', () => {
  assert.deepEqual(stay(304, row(places(14)), row({ cells: places(3), at: { end: 12 } })), [false, false])
})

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
