// Levels of the two running games. They used to climb into the hundreds within
// a minute. Run with: node src/pages/__tests__/codex.runners.mjs

import assert from 'node:assert/strict'
import * as subway from '../arcade/subway-runner/rules.js'
import * as temple from '../arcade/temple-runner/rules.js'

for (const [name, { LEVEL_M, levelAt, RULES }] of Object.entries({ subway, temple })) {
  assert.equal(levelAt(0), 1)
  assert.equal(levelAt(LEVEL_M - 1), 1)
  assert.equal(levelAt(LEVEL_M), 2)
  assert.equal(levelAt(LEVEL_M * 9 + 1), 10)
  assert.ok(RULES.some((r) => r.body.includes(LEVEL_M.toLocaleString('en-US'))), 'the rules give the length of a level')
  console.log(`PASS ${name}: a level is ${LEVEL_M} m`)
}
