// Every game card shows its game: a frame for the poster and one for the clip,
// inside the picture. Run with: node src/pages/__tests__/codex.cards.mjs

import assert from 'node:assert/strict'
import fs from 'node:fs'
import { cardFrame } from '../../components/arcade/cardFrames.js'

const read = (file) => fs.readFileSync(new URL(file, import.meta.url), 'utf8')
const slugs = [...read('../../components/arcade/gameRegistry.js').matchAll(/slug: '([^']+)'/g)].map((m) => m[1])
const media = JSON.parse(read('../../../public/media/manifest.json'))

assert.ok(slugs.length >= 55)
for (const slug of slugs) {
  if (!media[`codex-${slug}`]) continue
  const frame = cardFrame(slug)
  assert.ok(frame, `${slug} has no frame`)
  for (const [part, [left, top, width]] of Object.entries(frame)) {
    assert.ok(width >= 15 && width <= 100, `${slug} ${part}: width ${width}`)
    assert.ok(left >= 0 && left + width <= 100.1, `${slug} ${part}: left ${left}`)
    assert.ok(top >= 0 && top + width <= 100.1, `${slug} ${part}: top ${top}`)
  }
}
assert.equal(cardFrame('no-such-game'), undefined)
console.log(`PASS ${slugs.length} games have a frame for their card`)
