// The station hall of Wordle in every size of window: node --test scripts/test-wordle-places.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { places } from '../src/pages/arcade/wordle/places.js'

const ROWS = [5, 6, 8, 10]

test('no flap is ever smaller than one can draw, also while the page is still being laid out', () => {
  for (const rows of ROWS) for (let w = 60; w <= 1920; w += 10) for (let h = 20; h <= 1100; h += 10) {
    const { board, small } = places(w, h, rows)
    assert.ok(board.tw >= 10 && board.th >= 12 && small(0).w > 0, `${w}x${h}, ${rows} rows: ${board.tw} x ${board.th}`)
  }
})

test('from the smallest phones on every flap stands clear of the machine and inside the window', () => {
  for (const rows of ROWS) for (const [w, h] of [[320, 274], [360, 374], [375, 367], [360, 398], [390, 478], [667, 267], [844, 326], [1100, 560], [1600, 900]]) {
    const { board, machine, wide, tile } = places(w, h, rows), name = `${w}x${h}, ${rows} rows`
    const ends = Array.from({ length: rows }, (_, r) => tile(r, 4)), right = Math.max(...ends.map((t) => t.x + t.w)), low = Math.max(...ends.map((t) => t.y + t.h))
    assert.ok(board.x >= 0 && tile(0, 0).x > 0 && right < w && tile(0, 0).y > 0, `${name}: out of the window`)
    if (wide) assert.ok(board.x + board.w <= machine.x + 0.5, `${name}: it lies under the machine`)
    else assert.ok(low <= machine.y, `${name}: ${low} of ${machine.y}`)
  }
})
