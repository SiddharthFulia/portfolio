// Filters, orders and pages of a set of problems: node --test scripts/test-algo-set.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { arranged, fitting, isFiltered, pageOf, put, read, toggle, topicIn, TOPICS } from '../src/algorithms/ui/set/select.js'
import { LANGUAGES } from '../src/algorithms/code/languages.js'
import { LEVELS, SECTIONS } from '../src/algorithms/sections.js'

const P = (slug, section, level, tags = [], sections) => ({ slug, title: slug, section, level, tags, ...(sections && { sections }) })
const rows = [P('a1', 'arrays', 'easy', ['two pointers']), P('a2', 'arrays', 'very hard'), P('a3', 'arrays', 'easy'), P('h1', 'heaps', 'easy', ['heap'], ['arrays']), P('h2', 'heaps', 'medium', ['heap']), P('s1', 'strings', 'easy'), P('s2', 'strings', 'hard')]
const mine = { solved: { a1: 5, h2: 7 }, solvedIn: { a1: ['python', 'java'], h2: [] }, tried: { s1: { at: 0 }, a1: { at: 3 } }, stars: { s2: 1, h1: 2 } }
const f = (address) => read(new URLSearchParams(address)), slugs = (list) => list.map((p) => p.slug).join(' ')

test('the address', () => {
  assert.deepEqual(f(''), { levels: [], topics: [], technique: '', state: 'all', lang: '', order: 'topic', page: 1 })
  assert.deepEqual(f('level=very-hard,easy&section=heaps,arrays').levels, ['easy', 'very-hard'], 'always from the easiest on')
  assert.deepEqual([f('level=very hard').levels, f('level=Hard').levels, f('section=arrays').topics], [['very-hard'], [], ['arrays']], 'older addresses work')
  const odd = f('level=x,,&section=__proto__,nowhere&technique=magic&state=constructor&lang=cobol&order=9&page=-4')
  assert.equal(isFiltered(odd), false); assert.deepEqual([odd.order, odd.page], ['topic', 1])
  assert.deepEqual(['page=abc', 'page=1e9', 'page=2.7', 'page=0'].map((a) => f(a).page), [1, 1e9, 2, 1])
  const now = put(new URLSearchParams('q=sum&view=problems&page=4&state=new'), { levels: ['hard'] })
  assert.equal(now.toString(), 'q=sum&view=problems&state=new&level=hard', 'a new choice begins at the first page, and what belongs to others stays')
  assert.equal(put(now, { page: 3 }).get('page'), '3')
  assert.deepEqual(read(put(new URLSearchParams(), { levels: ['easy', 'hard'], topics: ['arrays'], technique: 'heap', state: 'tried', lang: 'cpp', order: 'turns', page: 2 })), { levels: ['easy', 'hard'], topics: ['arrays'], technique: 'heap', state: 'tried', lang: 'cpp', order: 'turns', page: 2 }, 'there and back')
  assert.deepEqual([toggle(['hard'], 'easy', ['easy', 'hard']), toggle(['easy', 'hard'], 'easy', ['easy', 'hard'])], [['easy', 'hard'], ['hard']])
})

test('every topic has a place in the order', () => assert.deepEqual([...TOPICS].sort(), SECTIONS.map((s) => s.id).sort()))

test('what fits', () => {
  const left = (address, but) => slugs(fitting(rows, f(address), mine, but))
  assert.equal(left(''), slugs(rows))
  assert.equal(left('level=easy,hard'), 'a1 a3 h1 s1 s2')
  assert.equal(left('section=arrays'), 'a1 a2 a3 h1', 'a guest belongs to it too')
  assert.equal(left('section=arrays&level=easy&technique=heap'), 'h1')
  assert.equal(left('state=new'), 'a2 a3 h1 s1 s2'); assert.equal(left('state=solved'), 'a1 h2'); assert.equal(left('state=starred'), 'h1 s2')
  assert.equal(left('state=tried'), 's1', 'what is solved is no longer only tried')
  assert.equal(left('lang=java'), 'a1'); assert.equal(left('lang=cpp'), '')
  assert.equal(left('level=easy&section=heaps', 'levels'), 'h1 h2', 'for the numbers of the levels their own filter is left out')
})

test('orders', () => {
  const order = (address, counts) => arranged(fitting(rows, f(address), mine), f(address), { ...mine, counts }).map((g) => `${g.key}: ${slugs(g.rows)}`)
  assert.deepEqual(order(''), ['arrays: a1 a3 a2', 'strings: s1 s2', 'heaps: h1 h2'])
  assert.deepEqual(order('section=arrays'), ['arrays: a1 a3 h1 a2'])
  assert.deepEqual(order('order=steps'), ['easy: a1 a3 s1 h1', 'medium: h2', 'hard: s2', 'very-hard: a2'])
  assert.deepEqual(order('order=turns'), ['easy: a1 s1 h1 a3', 'medium: h2', 'hard: s2', 'very-hard: a2'])
  assert.deepEqual(order('order=stars', { s2: 9, a2: 9, h1: 1 }), ['all: s2 a2 h1 a1 a3 s1 h2'])
  assert.deepEqual(order('order=stars&lang=cpp'), [])
  assert.deepEqual(order('order=last'), ['all: h2 a1 h1 s2 a3 s1 a2'], 'solved at 7 and 5, starred at 2 and 1, then the rest')
  assert.equal(topicIn(rows[3], f('section=strings')), 'heaps')
})

test('pages', () => {
  const groups = [{ key: 'a', rows: [1, 2, 3] }, { key: 'b', rows: [4] }, { key: 'c', rows: [5, 6, 7] }]
  const page = (n, size) => { const p = pageOf(groups, n, size); return [p.groups.map((g) => `${g.key}${g.all}:${g.rows.join('')}`).join(' '), p.page, p.pages, p.from, p.to] }
  assert.deepEqual(page(1, 4), ['a3:123 b1:4', 1, 2, 1, 4]); assert.deepEqual(page(2, 4), ['c3:567', 2, 2, 5, 7]); assert.deepEqual(page(2, 2), ['a3:3 b1:4', 2, 4, 3, 4])
  assert.deepEqual(page(99, 4)[1], 2, 'past the end is the last one')
  assert.deepEqual([pageOf([], 1).pages, pageOf([], 1).from, pageOf([], 3).to], [1, 0, 0])
  const all = Array.from({ length: 2500 }, (_, i) => P(`p${i}`, TOPICS[i % 31], LEVELS[i % 4].id))
  for (const order of ['topic', 'steps', 'turns', 'stars', 'last']) {
    const t = performance.now(), sorted = arranged(all, { ...f(''), order }), seen = []
    for (let n = 1; n <= 100; n += 1) for (const g of pageOf(sorted, n).groups) seen.push(...g.rows)
    assert.equal(new Set(seen).size, 2500, 'every one stands on exactly one page'); assert.equal(seen.length, 2500)
    assert.ok(performance.now() - t < 400)
  }
})

test('the line under the title says only what is true of the languages', () => {
  const line = readFileSync(new URL('../src/pages/Algorithms.jsx', import.meta.url), 'utf8').match(/<p>(Watch how it works[^<]+)<\/p>/)[1], names = LANGUAGES.map((l) => l.name)
  const number = line.match(/ in (\w+) languages, from ([^ ]+) to ([^<]+)\./), some = line.match(/, in (.+) and more\./)
  assert.ok(number || some, `neither a number of languages nor some of their names: ${line}`)
  if (number) assert.deepEqual([{ eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 }[number[1]], names.includes(number[2]), names.includes(number[3])], [LANGUAGES.length, true, true])
  else { const said = some[1].split(', '); assert.deepEqual(said.filter((name) => !names.includes(name)), []); assert.ok(said.length < LANGUAGES.length) }
})
