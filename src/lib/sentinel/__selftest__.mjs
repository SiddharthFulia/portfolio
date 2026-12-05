// Self-contained sanity tests for the pure sentinel modules — run with
// plain `node src/lib/sentinel/__selftest__.mjs` (no test runner in this
// repo, no JSX imports here).

import assert from 'node:assert/strict'
import { packFrame, parseFrame } from './framing.js'
import { buildEventsIndex } from './events.js'

let passed = 0
const test = (name, fn) => {
  fn()
  passed += 1
  console.log(`ok - ${name}`)
}

test('framing: pack/parse roundtrip', () => {
  const header = { kind: 'h264', seq: 7, pts: 1234, key: true, w: 1280, h: 720 }
  const payload = new Uint8Array([0, 0, 0, 1, 0x67, 0x42, 0xe0, 0x1f, 9, 8, 7])
  const packed = packFrame(header, payload)

  const headerLen = new DataView(packed.buffer).getUint32(0, false)
  const jsonLen = new TextEncoder().encode(JSON.stringify(header)).length
  assert.equal(headerLen, jsonLen)
  assert.equal(packed.length, 4 + jsonLen + payload.length)

  const buf = packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength)
  const { header: h2, payload: p2 } = parseFrame(buf)
  assert.deepEqual(h2, header)
  assert.deepEqual(Array.from(p2), Array.from(payload))
})

test('framing: multi-byte UTF-8 header survives', () => {
  const header = { kind: 'jpeg', seq: 0, pts: 1, sid: 'séssion-日本-🔥', w: 2, h: 2 }
  const { header: h2, payload } = parseFrame(
    packFrame(header, new Uint8Array([255])).buffer
  )
  assert.deepEqual(h2, header)
  assert.equal(payload[0], 255)
})

test('framing: empty payload', () => {
  const { header, payload } = parseFrame(packFrame({ kind: 'h264', seq: 1, pts: 0 }, new Uint8Array(0)).buffer)
  assert.equal(header.seq, 1)
  assert.equal(payload.length, 0)
})

test('framing: rejects truncated buffers', () => {
  assert.throws(() => parseFrame(new ArrayBuffer(2)))
  const bogus = new Uint8Array(8)
  new DataView(bogus.buffer).setUint32(0, 9999, false)
  assert.throws(() => parseFrame(bogus.buffer))
})

const jsonl = (events) => events.map((e) => JSON.stringify(e)).join('\n')

test('events: binary search floor + 250ms head tolerance', () => {
  const idx = buildEventsIndex(jsonl([
    { t: 'event', pts: 100, people: { count: 1, tracks: [] } },
    { t: 'event', pts: 300, people: { count: 2, tracks: [] } },
    { t: 'event', pts: 900, people: { count: 0, tracks: [] } },
  ]))
  assert.equal(idx.at(100).pts, 100)
  assert.equal(idx.at(299).pts, 100)
  assert.equal(idx.at(300).pts, 300)
  assert.equal(idx.at(5000).pts, 900)
  assert.equal(idx.at(0).pts, 100)      // 100ms ahead, inside 250ms tolerance
  assert.equal(idx.at(-200), null)      // 300ms ahead, outside tolerance
  assert.equal(buildEventsIndex('').at(0), null)
})

test('events: unsorted + torn lines handled', () => {
  const text = jsonl([{ pts: 500 }, { pts: 100 }]) + '\n{"pts": 42, "trunc'
  const idx = buildEventsIndex(text)
  assert.deepEqual(idx.all.map((e) => e.pts), [100, 500])
})

test('events: range window for trails', () => {
  const idx = buildEventsIndex(jsonl([{ pts: 0 }, { pts: 100 }, { pts: 200 }, { pts: 300 }]))
  assert.deepEqual(idx.range(100, 200).map((e) => e.pts), [100, 200])
  assert.deepEqual(idx.range(50, 99).map((e) => e.pts), [])
  assert.deepEqual(idx.range(-500, 5000).length, 4)
})

test('events: alerts flattened, counts max-pooled to ≤600', () => {
  const events = []
  for (let i = 0; i < 2000; i++) {
    events.push({
      pts: i * 50,
      people: { count: i === 1500 ? 9 : (i % 3), tracks: [] },
      alerts: i === 10 ? [{ type: 'fire', conf: 0.81, box: [0, 0, 5, 5] }] : [],
    })
  }
  const idx = buildEventsIndex(jsonl(events))
  assert.deepEqual(idx.alerts, [{ pts: 500, type: 'fire', conf: 0.81 }])
  assert.ok(idx.counts.length <= 600, `counts ${idx.counts.length} > 600`)
  assert.ok(idx.counts.some((c) => c.count === 9), 'peak lost in downsample')
})

console.log(`\n${passed} tests passed`)
