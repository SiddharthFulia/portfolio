// On a phone the hints under a game speak of fingers, never of keys.
// Run with: node src/pages/__tests__/codex.touchHints.mjs

import assert from 'node:assert/strict'
import fs from 'node:fs'
import { touchHints } from '../../components/arcade/touchHints.js'

const hint = (key, label, touch) => touchHints([{ key, label, touch }])

assert.deepEqual(hint('Click', 'Open'), [{ key: 'Tap', label: 'Open' }])
assert.deepEqual(hint('Right-click / hold', 'Flag'), [{ key: 'Hold', label: 'Flag' }])
assert.deepEqual(hint('Drag', 'Aim on mobile'), [{ key: 'Drag', label: 'Aim' }])
assert.deepEqual(hint('Space', 'Fire'), [], 'a key alone is no use on a phone')
assert.deepEqual(hint('Arrows', 'Move', 'Swipe'), [{ key: 'Swipe', label: 'Move' }], 'a game can name its own gesture')
assert.deepEqual(hint('Click', 'Open', false), [], 'or leave a hint out')
assert.equal(touchHints([{ key: 'Click', label: 'Flap' }, { key: 'Tap', label: 'Flap' }]).length, 1, 'said once')

// No game may show a keyboard key on a phone.
const dir = new URL('../arcade/', import.meta.url)
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.jsx'))) {
  const src = fs.readFileSync(new URL(file, dir), 'utf8')
  const controls = [...src.matchAll(/\{ key: '([^']+)',\s*label: '((?:[^'\\]|\\.)*)'(?:, touch: '([^']+)')? \}/g)].map(([, key, label, touch]) => ({ key, label, touch }))
  for (const { key, label } of touchHints(controls)) {
    assert.doesNotMatch(key, /arrow|space|enter|shift|wasd|esc|^[a-z0-9]$/i, `${file}: "${key}" is a key`)
    assert.doesNotMatch(label, /mobile|\(or space/i, `${file}: "${label}"`)
  }
}

console.log('codex touch hints ok')
