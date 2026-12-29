// Drawing on a grid game leaves no gap, however quick the stroke is.
// Run with: node src/pages/__tests__/codex.strokeCells.mjs

import assert from 'node:assert/strict'
import { strokeCells } from '../../components/arcade/strokeCells.js'

const at = (x, y) => ({ x, y })

assert.deepEqual(strokeCells(at(3, 3), at(3, 3)), [], 'no move, no cell')
assert.deepEqual(strokeCells(at(0, 0), at(3, 0)), [at(1, 0), at(2, 0), at(3, 0)])
assert.deepEqual(strokeCells(at(2, 5), at(2, 3)), [at(2, 4), at(2, 3)])

for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) {
  const path = [at(0, 0), ...strokeCells(at(0, 0), at(x, y))]
  assert.deepEqual(path.at(-1), at(x, y), 'ends under the pointer')
  assert.equal(path.length, 1 + Math.abs(x) + Math.abs(y), 'takes no detour')
  for (let i = 1; i < path.length; i++) assert.equal(Math.abs(path[i].x - path[i - 1].x) + Math.abs(path[i].y - path[i - 1].y), 1, 'cells share a side')
  // it stays beside the straight line
  const long = Math.hypot(x, y)
  for (const c of path) assert.ok(!long || Math.abs(c.x * y - c.y * x) / long <= 1, `(${c.x}, ${c.y}) is off the line to (${x}, ${y})`)
}

console.log('codex stroke cells ok')
