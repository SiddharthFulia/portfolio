// A tap on the star board goes to the hole that was meant.
// Run with: node src/pages/__tests__/codex.chineseCheckers.mjs

import assert from 'node:assert/strict'
import { nearestHole, SPACING } from '../arcade/chinese-checkers/nearest.js'

const row = (...uses) => uses.map((use, i) => ({ x: i * SPACING, y: 0, use }))

assert.equal(nearestHole(row('move', 'move'), 4, 3), 0)
assert.equal(nearestHole(row('move', 'move'), SPACING * 0.6, 0), 1, 'the nearer one wins')
assert.equal(nearestHole(row(null, 'land', null), SPACING * 2, 0), 1, 'an empty hole that leads nowhere gives way')
assert.equal(nearestHole(row('move', 'land'), SPACING * 0.48, 0), 1, 'in the middle, the landing place')
assert.equal(nearestHole(row('stuck', 'move'), 5, 5), 0, 'a stuck piece answers when it is hit')
assert.equal(nearestHole(row('stuck', 'move'), SPACING * 0.45, 0), 1, 'but not from the side')
assert.equal(nearestHole(row('move'), SPACING * 2, 0), -1, 'too far away is no hole')
assert.equal(nearestHole(row(null, null), 0, 0), -1)
console.log('PASS a tap finds the hole that was meant')
