// Does the search of the algorithm library find what somebody means, also with a
// mistake in it, and is it quick with many more problems than there are today?
//   node scripts/test-algo-find.mjs            prints every search with what it found: --show
import { allProblems } from './algorithms/files.mjs'
import { away, makeIndex, plain } from '../src/algorithms/find/engine.js'
import { entryOf } from '../src/algorithms/find/entries.js'
import { otherNames, packed, unpacked } from '../src/algorithms/entry.js'

const show = process.argv.includes('--show'), wrong = []
let good = 0
const ok = (what, yes, more = '') => { if (yes) good += 1; else wrong.push(`${what}${more ? `: ${more}` : ''}`) }

/* Letters */
for (const [typed, word, most, want] of [['tree', 'tree', 1, 0], ['tere', 'tree', 1, 1], ['tre', 'tree', 1, 0.5], ['dijkstar', 'dijkstra', 2, 1], ['bin', 'binary', 1, 0.5], ['stack', 'queue', 2, 3], ['palindrom', 'palindrome', 2, 0.5], ['a'.repeat(50), 'a', 2, 3]]) {
  ok(`away(${typed.slice(0, 12)}, ${word})`, away(typed, word, most) === want, `${away(typed, word, most)} and not ${want}`)
}
ok('plain', plain('Dijkstra’s Floyd–Warshall, K-th 0/1') === 'dijkstras floyd warshall k th 0 1', plain('Dijkstra’s Floyd–Warshall, K-th 0/1'))

/* What people look for. The first hits are for the real problems, so a new one that fits better may change a line here. */
const real = (await allProblems()).map((p) => ({ ...unpacked(packed(p)), also: otherNames(p) })), index = makeIndex(real.map(entryOf))
const titles = (q, n = 3) => index.find(q).hits.slice(0, n).map((p) => p.title)
const has = (q, title, n = 3) => { const got = titles(q, n); if (show) console.log(`${q.padEnd(26)} ${got.join(' | ')}`); ok(`"${q}" finds "${title}"`, got.includes(title), got.join(' | ') || 'nothing') }
has('two sum', 'Pair with a given sum', 1)
has('twosum', 'Pair with a given sum', 1)
has('pair with a givne sum', 'Pair with a given sum', 1)
has('bianry serch', 'Find a number in a sorted list', 1)
has('longest palindrom', 'Longest palindrome inside a text', 1)
has('pallindrome', 'Linked list that reads the same both ways')
has('subarray sum equals k', 'Count the stretches with a given sum', 1)
has('trapping rain water', 'Rain that stays between the bars', 1)
has('linkedlist cycle', 'Does a linked list run in a circle', 1)
has('edit distanse', 'Fewest edits between two words')
has('n quens', 'Queens that leave each other alone', 1)
has('lru', 'A store that forgets the oldest use', 1)

// Everything is found by its own name, and by each name it is known by.
let late = 0
for (const p of real) {
  const { names } = entryOf(p)
  ok(`"${p.title}" finds itself`, index.find(p.title).hits[0] === p, titles(p.title).join(' | '))
  for (const name of names.slice(1)) if (plain(name)) {
    const at = index.find(name).hits.indexOf(p)
    ok(`"${name}" finds "${p.title}"`, at >= 0 && at < 40, `place ${at + 1}`)
    if (at > 7) late += 1
  }
}
ok('most known names lead to the first eight', late < real.length / 12, `${late} come later`)
ok('a level can be searched', index.find('hard tree').hits.slice(0, 8).every((p) => p.level.includes('hard')), titles('hard tree').join(' | '))
ok('all words have to be there', index.find('dijkstra matrix').hits.every((p) => /dijkstra|shortest/i.test(JSON.stringify(p))))
const close = index.find('zzzzqq tree')
ok('all words but one', close.near && close.hits.length > 0)
ok('nothing', !index.find('zzzzqq').hits.length && !index.find('zzzzqq').near && !index.find('  ').hits.length)
ok('signs only', !index.find('?!').hits.length)
ok('a very long text', Array.isArray(index.find('a'.repeat(5000)).hits))

/* Quick, with 2,500 */
const many = []
for (let k = 0; many.length < 2500; k += 1) for (const p of real) { if (many.length === 2500) break; many.push(k ? { ...p, slug: `${p.slug}-${k}`, title: `${p.title.split(' ').reverse().join(' ')} ${['again', 'twice', 'turned'][k - 1] ?? k}` } : p) }
let t = performance.now()
const large = makeIndex(many.map(entryOf)); large.grow()
const made = performance.now() - t
let slowest = [0, '']
for (const q of ['two sum', 'bianry serch', 'dijkstar', 'knapsak', 'pallindrome', 'o', 'e', 'zzzzqq tree', 'minimum spaning tree', 'longest increasing subsequnce in a listt', 'a b c d e f g h', 'topolgical']) {
  const took = Array.from({ length: 5 }, () => { t = performance.now(); large.find(q); return performance.now() - t }).sort((a, b) => a - b)[2]
  if (took > slowest[0]) slowest = [took, q]
}
console.log(`2,500 problems: index of ${large.words} words in ${made.toFixed(0)} ms, the slowest search ${slowest[0].toFixed(1)} ms ("${slowest[1]}")`)
ok('under 50 ms', slowest[0] < 50, `${slowest[0].toFixed(1)} ms`)

for (const w of wrong.slice(0, 25)) console.log(`✗ ${w}`)
console.log(wrong.length ? `${wrong.length} wrong, ${good} right` : `all ${good} right`)
process.exit(wrong.length ? 1 : 0)
