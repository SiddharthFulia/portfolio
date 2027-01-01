// node scripts/ml/test-data.mjs      the data sets and the import of own tables (src/ml/data)
// Every set against its description, against numpy (scripts/ml/data/sets.py) and scikit-learn; over 100 files, many of them nasty, and the sample files;
// thousands of damaged files, none of which may end in anything but a table or a sentence a person understands.
// ML_PYTHON: a Python with numpy and scikit-learn. Without one the comparison with numpy is left out, and the test says so.
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { makeCutter, namesOf, numberIn, dateIn, dateText } from '../../src/ml/data/cells.js'
import { chance, cosTurn, exp, ln, sinTurn } from '../../src/ml/data/exact.js'
import * as I from '../../src/ml/data/import.js'
import { creditOf, loadSet, setOf, sets } from '../../src/ml/data/index.js'
import { LIMITS } from '../../src/ml/data/limits.js'
import { word } from '../../src/ml/data/reading.js'
import { makePart } from '../../src/ml/data/made.js'
import { samples } from '../../src/ml/data/samples.js'
import { SETS, makeSet, prepare as onServer } from '../../src/ml/data/server.js'
import { countsOf, vocabularyOf, wordsOf } from '../../src/ml/data/words.js'

const at = (path) => fileURLToPath(new URL(path, import.meta.url))
const started = performance.now()
let passed = 0
const wrong = []
const ok = (what, good, more = '') => { if (good) passed++; else { wrong.push(what); console.log(`  WRONG  ${what} ${more}`) } return good }
const same = (a, b) => a === b || (Number.isNaN(a) && Number.isNaN(b)) || (a !== null && b !== null && typeof a === 'object' && typeof b === 'object' && a.length === b.length && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => same(a[k], b[k])))
const is = (what, a, b) => ok(what, same(a, b), `\n         got  ${JSON.stringify(a)?.slice(0, 300)}\n         want ${JSON.stringify(b)?.slice(0, 300)}`)
const part = (name) => console.log(`${((performance.now() - started) / 1000).toFixed(1)} s  ${name}`)

// ---------------------------------------------------------------------------------------------------------------------
part('exact numbers')
{
  let far = 0
  for (let i = 1; i < 50000; i++) {
    const x = i / 50001, y = (x - 0.5) * 300, t = x * 7 - 3
    far = Math.max(far, Math.abs(ln(x) / Math.log(x) - 1), Math.abs(exp(y) / Math.exp(y) - 1), Math.abs(cosTurn(t) - Math.cos(t * 2 * Math.PI)) / 8, Math.abs(sinTurn(t) - Math.sin(t * 2 * Math.PI)) / 8)
  }
  ok('ln, exp, sine and cosine agree with Math to 1e-15', far < 1e-15, far)
  const c = chance(1, 'test'), n = 200000, bins = new Float64Array(64)
  let m = 0, s = 0, k = 0, l = 0, p = 0
  for (let i = 0; i < n; i++) { const g = c.normal(i); m += g / n; s += g * g / n; k += g ** 4 / n; l += g * p / n; p = g; bins[Math.floor(c.even(i) * 64)]++ }
  const chi = bins.reduce((a, b) => a + (b - n / 64) ** 2 / (n / 64), 0)
  ok('chance: normal numbers have mean 0, spread 1, fourth moment 3, no memory', Math.abs(m) < 0.01 && Math.abs(s - 1) < 0.015 && Math.abs(k - 3) < 0.08 && Math.abs(l) < 0.01, [m, s, k, l].join(' '))
  ok('chance: even numbers fill 64 boxes evenly', chi > 30 && chi < 110, chi)
}

// ---------------------------------------------------------------------------------------------------------------------
part('every set against its description')
const hash = (a) => createHash('sha256').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 20)
const asked = [], mine = new Map()
const TASKS = ['regression', 'classification', 'clustering', 'reduction', 'anomaly', 'sequence', 'pictures', 'generation', 'control', 'recommend', 'lesson']
ok('ids are different and plain', new Set(sets.map((s) => s.id)).size === sets.length && sets.every((s) => /^[a-z][a-z0-9-]+$/.test(s.id)))
for (const s of sets) {
  ok(`${s.id}: title, text, task, source and licence`, s.title && s.about.length > 30 && s.about.length <= 130 && !/[\u2013\u2014]/.test(s.about) && [s.task, ...s.also].every((t) => TASKS.includes(t)) && s.source?.name && s.licence?.name && setOf(s.id) === s)
  if (!s.made) ok(`${s.id}: a licence that allows it, with its address`, ['messages', 'sentences'].includes(s.id) || (s.id === 'co2' && /^https:\/\/gml\.noaa\.gov\//.test(s.licence.url) && /^https:\/\/gml\.noaa\.gov\//.test(s.source.url)) || (/^(CC0 1\.0|CC BY 4\.0|MIT|Public domain)$/.test(s.licence.name) && /^https:/.test(s.licence.url) && /^https:/.test(s.source.url)))
  if (!s.made) ok(`${s.id}: credit with makers, both links and the changes`, s.source.url ? [s.source.name, s.source.url, s.licence.name, s.licence.url, s.changes].every((v) => v && creditOf(s.id).includes(v)) && s.changes.length < 200 && !/[\u2013\u2014]/.test(creditOf(s.id)) && (s.licence.name !== 'MIT' || /Copyright/.test(s.notice)) : creditOf(s.id) === '')
  if (s.only) { const e = await s.load().catch((x) => x); ok(`${s.id}: says where it is`, e.friendly === true && e.message.length > 30); continue }
  for (const options of s.made ? [{}, { seed: 77, rows: s.large ? 100000 : Math.min(1000, s.rowsTo), noise: 0.5 }] : [{}]) {
    const d = await s.load(options)
    const fine = d.id === s.id && d.title === s.title && d.X instanceof Float64Array && d.X.length === d.n * d.d && d.y.length === d.n && d.columns.length === d.d && same(d.names, d.columns.map((c) => c.name))
      && new Set(d.names).size === d.d && d.X.every(Number.isFinite) && d.y.every(Number.isFinite) && d.target.name.length > 0 && (d.classes === null) === (d.target.kind === 'number')
    ok(`${s.id} ${JSON.stringify(options)}: shape`, fine)
    if (d.classes) ok(`${s.id}: y are places in classes, and every class occurs`, same([...new Set(d.y)].sort((a, b) => a - b), d.classes.map((_, i) => i)))
    d.columns.forEach((c, j) => { if (c.kind === 'class') { let good = true; for (let i = 0; i < d.n; i++) { const v = d.X[i * d.d + j]; if (!Number.isInteger(v) || v < 0 || v >= c.classes.length) good = false } ok(`${s.id}: column ${c.name} holds places`, good) } })
    if (!options.rows) is(`${s.id}: as many rows, columns and classes as the list says`, [d.n, d.d, d.classes?.length ?? 0], [s.rows, s.columns, s.classes])
    else is(`${s.id}: rows on request`, d.n, options.rows)
    const key = JSON.stringify([s.id, options])
    asked.push([s.id, options]); mine.set(key, [[d.n, d.d], hash(d.X), hash(d.y), d.hidden ? hash(d.hidden) : null, d.names, d.classes])
    const e = makeSet(s.id, { rows: options.rows, seed: options.seed, options: options.noise === undefined ? undefined : { noise: options.noise } })
    ok(`${s.id} ${JSON.stringify(options)}: the server makes the same`, hash(e.X) === hash(d.X) && hash(e.y) === hash(d.y) && same(e.names.x, d.names) && e.names.y === d.target.name)
  }
  if (s.size) {
    const real = gzipSync(readFileSync(at(`../../src/ml/data/real/${s.id}.js`)), { level: 9 }).length
    ok(`${s.id}: size in the list is the size of the file (${real})`, Math.abs(real / s.size - 1) < 0.03 && real < 61440)
  } else ok(`${s.id}: no size only for made sets`, s.made)
}
{
  const a = await loadSet('blobs', { seed: 1 }), b = await loadSet('blobs', { seed: 2 }), c = await loadSet('blobs', { rows: 1e12, seed: 'x', noise: NaN })
  ok('another seed gives other numbers', hash(a.X) !== hash(b.X)); is('wishes out of range are brought back', c.n, setOf('blobs').rowsTo)
  for (const id of ['line-large', 'mixture-large', 'moons-large', 'blobs-large', 'flats', 'counts']) {
    const whole = await loadSet(id, { rows: 1000, seed: 5, noise: 1 }), one = makePart(id, { seed: 5, noise: 1 }), row = new Float64Array(one.d)
    let good = true
    for (let i = 999; i >= 0; i -= 7) { const y = one.put(i, row); if (y !== whole.y[i] || row.some((v, j) => v !== whole.X[i * one.d + j])) good = false }
    ok(`${id}: single rows are those of the set`, good)
  }
  for (const s of SETS) ok(`${s.id}: limits of the server fit`, s.rows.server * s.features <= LIMITS.places.server.cells && s.rows.gpu * s.features <= LIMITS.places.gpu.cells)
  for (const bad of [['nope'], ['__proto__'], ['blobs', { rows: 1e9 }], ['blobs', { rows: 1.5 }], ['blobs', { seed: -1 }], ['blobs', { options: { noise: 'x' } }], ['fashion-mnist']]) { let e; try { makeSet(...bad) } catch (x) { e = x } ok(`server refuses ${JSON.stringify(bad)}`, e?.friendly === true && e.code === 'input') }
  const unknown = await loadSet('nope').catch((x) => x); ok('an unknown set is an error', unknown instanceof Error)
  const mail = await loadSet('messages'); ok('messages: counts of their own words', same(mail.names, vocabularyOf(mail.texts)) && hash(countsOf(mail.texts, mail.names)) === hash(mail.X) && mail.texts.every((t) => !/https?:|www\.|@|\d{5,}(?!0)/.test(t.replace('1000000', ''))))
  is('words', wordsOf('I\u2019m here: \'free\' TEA, 2 caf\u00e9s_now!'), ['i\'m', 'here', 'free', 'tea', '2', 'caf\u00e9s', 'now'])
  const plain = await loadSet('sentences'), signs = plain.text.split('\n').flatMap((l) => [...l.split(' '), '.'])
  ok('sentences: 2,400 of them, in small letters, and X and y are their words', plain.text.split('\n').length === 2400 && /^[a-z \n]+$/.test(plain.text) && plain.X.every((v, i) => plain.classes[v] === signs[i]) && plain.y.every((v, i) => plain.classes[v] === signs[i + 1]) && signs.length === plain.n + 1)
  const air = await loadSet('co2'); ok('co2: 51 years, month after month, rising from about 330 to about 427', air.n === 51 * 12 && air.X.every((v, i) => v === i) && air.y[0] === 330.73 && air.y[611] > 420 && air.y[611] < 432)
  const poems = await loadSet('sonnets'); ok('sonnets: 154 poems, and the letters are the text', poems.text.trim().split('\n\n').length === 154 && poems.X.every((v, i) => poems.classes[v] === poems.text[i].toLowerCase()) && poems.y.every((v, i) => poems.classes[v] === poems.text[i + 1].toLowerCase()) && !/gutenberg/i.test(poems.text))
}

// ---------------------------------------------------------------------------------------------------------------------
part('the same numbers in numpy and scikit-learn')
{
  const python = [process.env.ML_PYTHON, 'E:/Siddharth/local-gpu-worker/venv/Scripts/python.exe'].find((p) => p && existsSync(p))
  if (!python) console.log('  LEFT OUT: no Python with numpy here. Set ML_PYTHON to compare.')
  else {
    const run = spawnSync(python, [at('data/check.py')], { input: JSON.stringify(asked), encoding: 'utf8', maxBuffer: 1e8 })
    if (ok('check.py runs', run.status === 0, run.stderr?.slice(-400))) {
      const theirs = JSON.parse(run.stdout)
      for (const [key, want] of mine) is(`numpy: ${key}`, theirs.sets[key], want)
      is('scikit-learn holds the same iris, wine, breast cancer and digits', theirs.sklearn, { iris: true, wine: true, 'breast-cancer': true, digits: true })
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------------
part('single cells')
for (const [text, want, decimal] of [['1', 1], ['-1.5', -1.5], ['+2', 2], ['.5', 0.5], ['5.', 5], ['1e3', 1000], ['1E-2', 0.01], ['1,234', 1234], ['1,234,567.89', 1234567.89], ['12,34', NaN], ['1,2345', NaN], ['12 %', 12], ['12%', 12], ['$1,200.50', 1200.5], ['-\u20ac5', -5], ['5 \u20ac', 5],
  ['\u20b9 1,000', 1000], ['007', NaN], ['0', 0], ['0.5', 0.5], ['-0', -0], ['1 234', 1234], ['1\u00a0234\u00a0567', 1234567], ['1\'234.5', 1234.5], ['1e999', Infinity], ['-1e999', -Infinity], ['0x10', NaN], ['Infinity', NaN], ['1.2.3', NaN], ['--1', NaN], ['1-2', NaN], ['', NaN], ['abc', NaN], ['12abc', NaN], ['\u0661', NaN],
  ['1,5', 1.5, ','], ['1.234,5', 1234.5, ','], ['1.234', 1234, ','], ['1.5', NaN, ','], ['-0,25', -0.25, ','], ['12,5 %', 12.5, ','], ['1 234,5', 1234.5, ','], ['1,2,3', NaN, ','], ['1,5e3', 1500, ',']]) is(`number ${JSON.stringify(text)} ${decimal ?? ''}`, numberIn(text, decimal), want)
for (const [text, want, order] of [['1970-01-01', 0], ['1970-01-02', 1], ['2020-02-29', 18321], ['2021-02-29', NaN], ['2020/3/1', 18322], ['1.3.2020', 18322], ['3/1/2020', 18322, 'mdy'], ['13/1/2020', NaN, 'mdy'], ['1970-01-01T12:00:00Z', 0.5], ['1970-01-01 06:00', 0.25], ['1970-01-01T01:00:00+01:00', 0], ['2020-13-01', NaN], ['2020-02', 18293], ['2020.02', NaN], ['12:30', NaN], ['20200229', NaN]]) is(`date ${text}`, dateIn(text, order), want)
is('date back to text', [dateText(18321), dateText(0.5), dateText(NaN), dateText(1e99)], ['2020-02-29', '1970-01-01 12:00', '', ''])
is('names', namesOf(['a', '', 'a', 'a (2)', ' x\u0000\ny '], 6), ['a', 'column 2', 'a (2)', 'a (2) (2)', 'x y', 'column 6'])

// ---------------------------------------------------------------------------------------------------------------------
part('files')
const bytes = (...list) => new Uint8Array(list)
const utf16 = (text, big = false, mark = true) => { const b = Buffer.from((mark ? '\ufeff' : '') + text, 'utf16le'); return big ? b.swap16() : b }
const many = (n, row) => Array.from({ length: n }, (_, i) => row(i)).join('\n')
const kindsOf = (t) => t.columns.map((c) => c.kind).join(' ')
const column = (t, name) => { const c = t.columns.find((x) => x.name === name); return Array.from({ length: t.n }, (_, i) => t.values[i * t.slots + c.slot]) }
const people = 'name,age,city,member\nAda,31,Pune,yes\nBen,44,Oslo,no\nCleo,27,Pune,yes\nDan,,Oslo,no\n'
let files = 0
// a file that must be read: what, content, check(table), options
async function good(what, content, check, options = {}) {
  files++
  try { const t = await I.readTable(new File([content], options.name ?? 'table.csv'), options); ok(what, await check(t), `\n         ${kindsOf(t)} | ${t.n} × ${t.d} ${JSON.stringify(t.separator)} ${t.decimal} ${t.encoding} | ${JSON.stringify(I.cells(t, 0, 3))} | ${t.notes.join(' ')}`) } catch (e) { ok(what, false, e.friendly ? e.message : e.stack) }
}
// a file that must be refused with a sentence that holds `word`
async function bad(what, content, word, options = {}) {
  files++
  try { const t = await I.readTable(new File([content], options.name ?? 'table.csv'), options); ok(what, false, `was read as ${t.n} × ${t.d}`) } catch (e) { ok(what, e.friendly === true && word.test(e.message) && e.message.length < 300 && /[.?…]$/.test(e.message), e.friendly ? e.message : e.stack) }
}
const hasNote = (t, word) => t.notes.some((n) => word.test(n))

await good('plain CSV', people, (t) => t.n === 4 && kindsOf(t) === 'id number class class' && t.header && t.columns[1].missing === 1 && same(t.columns[2].classes, ['Oslo', 'Pune']) && t.notes.length === 0)
await good('byte order mark', `\ufeff${people}`, (t) => t.columns[0].name === 'name')
await good('Windows line ends', people.replaceAll('\n', '\r\n'), (t) => t.n === 4 && t.columns[3].classes.length === 2)
await good('old Mac line ends', people.replaceAll('\n', '\r'), (t) => t.n === 4)
await good('mixed line ends and empty lines', 'a,b\r\n1,2\n\n3,4\r\r5,6\n\n\n', (t) => t.n === 3 && same(column(t, 'b'), [2, 4, 6]))
await good('no line end at the end', 'a,b\n1,2\n3,4', (t) => t.n === 2)
await good('tabs', people.replaceAll(',', '\t'), (t) => t.separator === '\t' && t.n === 4, { name: 'x.tsv' })
await good('semicolons and decimal commas', 'x;y\n1,5;2,25\n2,5;3,75\n-3,5;1.234,5\n', (t) => t.separator === ';' && t.decimal === ',' && same(column(t, 'y'), [2.25, 3.75, 1234.5]) && hasNote(t, /decimal sign is a comma/))
await good('semicolons and decimal points', 'x;y\n1.5;2.25\n2.5;3.75\n', (t) => t.decimal === '.' && same(column(t, 'x'), [1.5, 2.5]))
await good('commas with decimal commas in quotes', 'x,y\n"1,5","2,25"\n"2,5","3,75"\n', (t) => t.separator === ',' && t.decimal === ',' && same(column(t, 'y'), [2.25, 3.75]))
await good('bars', 'a|b\n1|2\n3|4\n', (t) => t.separator === '|' && t.n === 2)
await good('a table of letters and lines', '| a | b |\n|---|:--:|\n| 1 | 2 |\n| 3 | 4 |\n', (t) => t.d === 2 && t.n === 2 && same(column(t, 'b'), [2, 4]))
await good('columns set apart by spaces', 'a   b    c\n1   2    3\n4   5    6\n10  11   12\n', (t) => t.d === 3 && t.n === 3 && same(column(t, 'c'), [3, 6, 12]))
await good('sep= in the first line', 'sep=;\na;b\n1;2\n3;4\n', (t) => t.separator === ';' && t.n === 2 && t.columns[0].name === 'a')
await good('quotes with separators, line ends and quotes inside', 'text,n\n"a, b",1\n"two\nlines",2\n"say ""hi""",3\n', (t) => t.n === 3 && I.cells(t)[1][0] === 'two\nlines' && I.cells(t)[2][0] === 'say "hi"')
await good('a quote in the middle of a cell', 'size,n\n5" pipe,1\n7" pipe,2\n', (t) => t.n === 2 && I.cells(t)[0][0] === '5" pipe')
await good('letters after a closing quote', 'a,b\n"x"y,1\n"z",2\n', (t) => I.cells(t)[0][0] === 'xy' && t.n === 2)
await good('no header', '1,2,3\n4,5,6\n7,8,9\n', (t) => !t.header && t.n === 3 && t.columns[0].name === 'column 1' && hasNote(t, /first row holds data/))
await good('no header, words and numbers', 'red,1\nblue,2\nred,3\nblue,4\n', (t) => !t.header && t.n === 4)
await good('header by hand', 'red,1\nblue,2\nred,3\n', (t) => t.header && t.n === 2 && t.columns[0].name === 'red', { header: true })
await good('years as names', 'country,2019,2020\nA,1.5,2\nB,3,4\nC,5,6\n', (t) => t.header && t.columns[1].name === '2019' && t.n === 3)
await good('all words', 'colour,shape\nred,round\nblue,square\nred,square\nblue,round\n', (t) => t.header && kindsOf(t) === 'class class')
await good('a title above the table', 'Sales of 2026\n\nmonth,sales\n1,20\n2,30\n3,25\n', (t) => t.columns[1].name === 'sales' && t.n === 3 && hasNote(t, /1 line above/))
await good('remarks with #', '# made by a machine\n# second remark\na,b\n1,2\n3,4\n', (t) => t.columns[0].name === 'a' && t.n === 2)
await good('names that come twice or not at all', 'a,a,,b\n1,2,3,4\n5,6,7,8\n', (t) => same(t.columns.map((c) => c.name), ['a', 'a (2)', 'column 3', 'b']) && hasNote(t, /twice/))
await good('dangerous names', '__proto__,constructor,toString,hasOwnProperty\n1,2,3,4\n5,6,7,9\n2,2,2,2\n', (t) => { const p = I.prepare(t, { target: 'hasOwnProperty' }); return p.data.names[0] === '__proto__' && p.data.d === 3 && ({}).polluted === undefined && I.rowOf(p.recipe, { constructor: 1, toString: 2 }).missing.length === 1 && I.rowOf(p.recipe, JSON.parse('{"__proto__":1,"constructor":1,"toString":2}')).x?.length === 3 })
await good('classes with dangerous names', 'k,y\n__proto__,1\nconstructor,2\n__proto__,7\nconstructor,4\n', (t) => t.columns[0].kind === 'class' && I.prepare(t, { target: 'k' }).data.classes.length === 2)
await good('rows that are too short or too long', 'a,b,c\n1,2,3\n4,5\n6,7,8,9\n1,1,1\n2,2,2\n', (t) => t.n === 5 && t.columns[2].missing === 1 && hasNote(t, /1 row has fewer/) && hasNote(t, /1 row has more/))
await good('empty cells at the end of each row', 'a,b,c,,\n1,2,3,,\n4,5,6,,\n', (t) => t.n === 2 && t.columns[3].kind === 'empty' && !t.columns[3].use)
await good('as R writes it', 'x y\n1 2 3\n2 4 5\n3 6 7\n', (t) => t.d === 3 && t.columns[0].name === 'row' && t.columns[0].kind === 'id' && same(column(t, 'y'), [3, 5, 7]))
await good('as pandas writes it', ',a,b\n0,1.5,2\n1,2.5,3\n2,3.5,5\n3,1,1\n', (t) => t.columns[0].kind === 'id' && !t.columns[0].use)
await good('words for missing values', 'x\n1\nNA\nn/a\nNaN\nnull\n?\n-\nNone\n#N/A\n3\n', (t) => t.n === 10 && t.columns[0].missing === 8 && t.columns[0].kind === 'number')
await good('NaN and infinity among numbers', `x,y\n${many(40, (i) => `${i % 7},${i}`)}\nNaN,1\ninf,2\n1e999,3\n`, (t) => t.columns[0].kind === 'number' && t.columns[0].max === 6 && t.columns[0].missing === 3 && hasNote(t, /beyond/) && hasNote(t, /without a number/))
await good('only numbers that are too large', 'x,y\n1e999,1\n-1e999,2\n1e400,3\n', (t) => !t.columns[0].use && /beyond/.test(t.columns[0].note) && I.cells(t, 0, 1)[0][0] === '1e999')
// numbers, dates and codes as people of different countries write them: right, or a note that says what was taken
await good('spaces between thousands, comma for decimals', 'a;b\n1 234,5;1\n2 345,75;2\n12 345;3\n', (t) => same(column(t, 'a'), [1234.5, 2345.75, 12345]))
await good('thousands as in India', 'city;price\nPune;\u20b9 12,34,567\nDelhi;\u20b9 1,23,456\nAgra;\u20b9 99,999\n', (t) => same(column(t, 'price'), [1234567, 123456, 99999]))
await good('names of money', 'a;b;c\nUSD 1,234.50;Rs. 500;5.10 EUR\nUSD 99.00;Rs 750;7.25 EUR\nUSD 5.10;Rs. 20;1,000.00 EUR\n', (t) => same(column(t, 'a'), [1234.5, 99, 5.1]) && same(column(t, 'b'), [500, 750, 20]) && same(column(t, 'c'), [5.1, 7.25, 1000]))
await good('two kinds of money in one column', 'a,b\n$5,1\n\u20ac7,2\n$9,3\n', (t) => same(column(t, 'a'), [5, 7, 9]) && hasNote(t, /nothing is converted/))
await good('a real minus, and signs without width', 'a,b\n\u22125,1\n\u22127.5,2\n\u200b3,3\n4\u200e,4\n', (t) => same(column(t, 'a'), [-5, -7.5, 3, 4]))
await good('1.234 that can be two things', 'a;b\n1.234;5\n2.345;6\n12.000;7\n', (t) => hasNote(t, /not clear whether the point in "1.234"/) && same(column(t, 'a'), [1.234, 2.345, 12]))
await good('1.234 when another number tells', 'a;b\n1.234;5\n2,5;6\n12,75;7\n', (t) => !hasNote(t, /not clear/) && same(column(t, 'a'), [1234, 2.5, 12.75]))
await good('postcodes with one zero among many', `plz,v\n${many(100, (i) => `${i === 5 ? '01067' : 10000 + i * 7},${i}`)}\n`, (t) => t.columns[0].kind !== 'number' && t.columns[0].missing === 0 && I.cells(t, 5, 6)[0][0] === '01067')
await good('postcodes without a zero, by their name', `Postal Code,v\n${many(60, (i) => `${10000 + (i % 30) * 7},${i % 9}`)}\n`, (t) => t.columns[0].kind !== 'number')
await good('long numbers of accounts', 'account,v\n12345678901234567890,1\n12345678901234567891,2\n12345678901234567892,3\n', (t) => !t.columns[0].use && I.cells(t, 1, 2)[0][0] === '12345678901234567891')
await good('dates in both orders', 'd,v\n25/12/2026,1\n12/25/2026,2\n03/04/2026,3\n14/04/2026,3\n', (t) => t.columns[0].kind === 'date' && t.columns[0].missing === 1 && hasNote(t, /some with the month/))
await good('dates with names of months', 'd,v\n25-Dec-2026,1\n1 Feb 2026,2\n"March 4, 2026",3\n4-Apr-2026,7\n', (t) => same(I.cells(t, 0, 4).map((r) => r[0]), ['2026-12-25', '2026-02-01', '2026-03-04', '2026-04-04']))
await good('dates with two digits for the year', 'd,v\n25/12/26,1\n01/02/26,2\n03/04/99,3\n', (t) => same(I.cells(t, 0, 3).map((r) => r[0]), ['2026-12-25', '2026-02-01', '1999-04-03']) && hasNote(t, /two digits/))
await good('numbers of versions are no dates', 'v,x\n1.2.10,1\n1.3.11,2\n1.2.12,3\n2.1.10,4\n', (t) => t.columns[0].kind !== 'date')
await good('dates with AM and PM', 'd,v\n12/25/2026 1:30 PM,1\n12/26/2026 11:30 AM,2\n12/27/2026 12:05 AM,2\n', (t) => same(I.cells(t, 0, 3).map((r) => r[0]), ['2026-12-25 13:30', '2026-12-26 11:30', '2026-12-27 00:05']))
await good('the empty end of a table program', `a,b\n1,2\n3,4\n5,8\n${',\n'.repeat(1000)}`, (t) => t.n === 3 && hasNote(t, /1,000 rows without any value/))
await good('a title filled up with empty cells', 'Sales 2026,,\n,,\nmonth,sales,rain\n1,20,3\n2,30,4\n3,25,9\n', (t) => t.n === 3 && t.columns[1].name === 'sales')
await good('a first column without a name', ',city\na,Pune\nb,Oslo\nc,Pune\n', (t) => t.n === 3 && t.columns[1].name === 'city')
await good('empty lines in a table set apart by spaces', 'a b\n1 2\n\n3 4\n\n5 9\n', (t) => t.n === 3 && t.separator === ' ' && !hasNote(t, /without any value/))
await good('a frame around nothing', '| \r|\n|--NA--|\n| 1 | 2 |\n', (t) => t.d === 2 && t.columns.length === 2)
await good('a sum below the table', 'month,sales\nJan,20\nFeb,30\nMar,25\nTotal,75\n', (t) => hasNote(t, /"Total"/))
await good('yes in two ways', 'a,b\n1,Yes\n2,yes\n3,no\n4,no\n5,Yes\n6,no\n', (t) => hasNote(t, /"Yes" and "yes"/))
await good('long numbers in JSON', '[{"id":12345678901234567890,"v":1},{"id":12345678901234567891,"v":2}]', (t) => I.cells(t, 1, 2)[0][0] === '12345678901234567891', { name: 'x.json' })
await bad('a quote that swallows rows and ends in another cell', 'name,v\n"Ann,1\nBob,2\n"Cid",3\nDan,4\n', /row 2/)
await bad('JSON lines with a broken one', '{"a":1,"b":"x"}\n{"a":2,"b":"y"\n{"a":4,"b":"x"}\n', /Row 2/, { name: 'x.jsonl' })
await bad('a text document', '{\\rtf1\\ansi hello}', /RTF/)
{
  const begin = performance.now()
  await good('cells full of spaces are read at once', `a,b\n${many(40, (i) => `1${' '.repeat(30000)}x${i},${i}`)}\n`, (t) => t.n === 40 && performance.now() - begin < 3000)
}
await good('a few words among numbers', `x\n${many(99, (i) => i * 1.5)}\noops\n`, (t) => t.columns[0].kind === 'number' && t.columns[0].missing === 1 && hasNote(t, /"oops"/))
await good('money and percent', 'price,share\n"$1,200.50",12%\n"$900.00",8 %\n"$1,000.00",80%\n', (t) => same(column(t, 'price'), [1200.5, 900, 1000]) && same(column(t, 'share'), [12, 8, 80]))
await good('postcodes keep their zeros', `code,v\n${many(30, (i) => `0${1000 + (i % 3)},${i * 2}`)}\n`, (t) => t.columns[0].kind === 'class' && t.columns[0].classes[0] === '01000')
await good('dates', 'day,v\n2024-01-31,1\n2024-02-29,2\n2024-03-01,4\n', (t) => t.columns[0].kind === 'date' && t.columns[0].from === '2024-01-31' && I.cells(t)[1][0] === '2024-02-29' && column(t, 'day')[1] - column(t, 'day')[0] === 29)
await good('dates with the day first', 'day,v\n31/01/2024,1\n05/02/2024,2\n', (t) => t.columns[0].order === 'dmy' && I.cells(t)[1][0] === '2024-02-05')
await good('dates with the month first', 'day,v\n01/31/2024,1\n05/02/2024,2\n', (t) => t.columns[0].order === 'mdy' && I.cells(t)[1][0] === '2024-05-02')
await good('dates that could be both', 'day,v\n01/02/2024,1\n05/02/2024,2\n', (t) => hasNote(t, /day or the month/))
await good('dates with a time and a zone', 'at,v\n2024-01-01T10:00:00+02:00,1\n2024-01-01T12:00:00Z,2\n', (t) => t.columns[0].kind === 'date' && Math.abs(column(t, 'at')[1] - column(t, 'at')[0] - 4 / 24) < 1e-9)
await good('a constant column', 'a,b,c\n1,x,5\n2,x,6\n3,x,9\n', (t) => t.columns[1].kind === 'constant' && !t.columns[1].use && /nothing to learn/.test(t.columns[1].note))
await good('a short table typed in', 'x,y\n1,2.1\n2,3.9\n3,6.2\n', (t) => t.columns[0].kind === 'number' && t.columns[0].use && /Counts up/.test(t.columns[0].note))
await good('numbers of rows', `id,v\n${many(50, (i) => `${i + 1},${(i * 7) % 11}`)}\n`, (t) => t.columns[0].kind === 'id' && !t.columns[0].use)
await good('long random ids', `uuid,v\n${many(300, (i) => `k${(i * 7919) % 100003}z,${i % 5}`)}\n`, (t) => t.columns[0].kind === 'id')
await good('free text', `review,stars\n${many(300, (i) => `this is review ${i} and I liked it,${i % 5}`)}\n`, (t) => t.columns[0].kind === 'text' && !t.columns[0].use && /Free text/.test(t.columns[0].note))
await good('200 classes', `k,v\n${many(800, (i) => `c${i % 200},${i % 13}`)}\n`, (t) => { const p = I.prepare(t, { target: 'v' }); return t.columns[0].classes.length === 200 && p.data.d === LIMITS.hot && p.notes.some((n) => /most frequent/.test(n)) && I.prepare(t, { target: 'k' }).data.classes.length === 200 })
await good('201 kinds of words are no classes', `k,v\n${many(804, (i) => `c${i % 201},${i % 13}`)}\n`, (t) => t.columns[0].kind === 'text')
await good('one column', 'x\n1\n2\n3.5\n', (t) => t.d === 1 && t.n === 3)
await good('one row', 'a,b\n1,2\n', (t) => t.n === 1)
await good('two rows, same numbers', 'a,b\n1,2\n1,2\n', (t) => t.n === 2 && t.columns[0].kind === 'constant')
await good('1,000 columns', `${Array.from({ length: 1000 }, (_, j) => `c${j}`).join(',')}\n${many(3, (i) => Array.from({ length: 1000 }, (_, j) => i * j).join(','))}\n`, (t) => t.d === 1000)
await good('signs of all languages', 'ville,\u540d\u524d,\u0928\u093e\u092e\nZ\u00fcrich,\u592a\u90ce,\u0930\u093e\u092e\nParis,\u82b1\u5b50,\u0938\u0940\u0924\u093e\nParis,\u592a\u90ce,\u0930\u093e\u092e\n', (t) => t.columns[1].name === '\u540d\u524d' && t.columns[1].classes.includes('\u592a\u90ce'))
await good('Windows-1252', Buffer.from('ville,n\nOrl\u00e9ans,1\nN\u00eemes,2\n', 'latin1'), (t) => t.encoding === 'windows-1252' && I.cells(t)[0][0] === 'Orl\u00e9ans' && hasNote(t, /not written in UTF-8/))
await good('a wrong byte far behind the beginning', Buffer.concat([Buffer.from(`v,w\n${many(60000, (i) => `${i % 90},a`)}\n`), Buffer.from('1,\u00e9\n', 'latin1')]), (t) => t.encoding === 'windows-1252' && t.n === 60001 && t.columns[1].classes.includes('\u00e9'))
await good('UTF-16 as Excel writes it', utf16('a\tb\r\n1\t2\r\n3\t4\r\n'), (t) => t.encoding === 'utf-16le' && t.separator === '\t' && t.n === 2)
await good('UTF-16, the other way round', utf16('a,b\n1,2\n3,4\n', true), (t) => t.encoding === 'utf-16be' && t.n === 2)
await good('UTF-16 without a mark', utf16('alpha,beta\n1,2\n3,4\n', false, false), (t) => t.encoding === 'utf-16le' && t.columns[1].name === 'beta')
await good('formulas stay text', 'a,b\n=1+1,1\n@SUM(A1),2\n=1+1,3\n@SUM(A1),4\n', (t) => t.columns[0].kind === 'class' && I.toCsv(t).includes('\'=1+1'))
await good('zero-width signs in names', '\u200ba\u200b,b\n1,2\n2,3\n4,4\n', (t) => t.columns[0].name === 'a')
await good('JSON, rows as objects', '[{"a":1,"b":"x"},{"a":2,"b":"y","c":true},{"b":"x"}]', (t) => t.format === 'json' && t.n === 3 && t.d === 3 && t.columns[0].missing === 1 && t.columns[2].missing === 2, { name: 'x.json' })
await good('JSON, rows as lists with names', '[["a","b"],[1,2],[3,4]]', (t) => t.n === 2 && same(column(t, 'b'), [2, 4]), { name: 'x.json' })
await good('JSON, rows as lists without names', '[[1,2],[3,4]]', (t) => t.n === 2 && t.columns[0].name === 'column 1', { name: 'x.json' })
await good('JSON, columns as lists', '{"a":[1,2,3],"b":["x","y"]}', (t) => t.n === 3 && t.d === 2 && t.columns[1].missing === 1, { name: 'x.json' })
await good('JSON as pandas writes it', '{"a":{"0":1,"1":2},"b":{"0":"x","1":"y"}}', (t) => t.n === 2 && same(column(t, 'a'), [1, 2]), { name: 'x.json' })
await good('JSON in parts: names and data', '{"columns":["a","b"],"index":[0,1],"data":[[1,2],[3,4]]}', (t) => same(column(t, 'b'), [2, 4]), { name: 'x.json' })
await good('JSON, the rows one level down', '{"data":[{"a":1},{"a":5}]}', (t) => t.n === 2 && same(column(t, 'a'), [1, 5]), { name: 'x.json' })
await good('JSON, one object in each line', '{"a":1,"b":2}\n{"a":3,"b":4}\n', (t) => t.n === 2 && same(column(t, 'b'), [2, 4]), { name: 'x.ndjson' })
await good('JSON with dangerous names', '[{"__proto__":1,"constructor":2},{"__proto__":3,"constructor":4}]', (t) => same(column(t, '__proto__'), [1, 3]) && ({}).a === undefined, { name: 'x.json' })
await good('JSON numbers keep every digit', `[${[0.1, 1 / 3, 1e-300, 123456789.125].map((v) => `{"v":${v}}`).join(',')}]`, (t) => same(column(t, 'v'), [0.1, 1 / 3, 1e-300, 123456789.125]), { name: 'x.json' })
await good('a list of numbers', '[1,2,3]', (t) => t.d === 1 && t.n === 3, { name: 'x.json' })
await good('a CSV that begins with a bracket', '[a],b\n1,2\n3,4\n', (t) => t.format === 'csv' && t.n === 2)
await good('pasted text', 'a\tb\n1\t2\n3\t4', (t) => t.n === 2 && t.separator === '\t')
await good('separator and kinds by hand', 'a:b\n1:2\n3:4\n', (t) => t.d === 2 && t.columns[0].kind === 'class' && same(t.columns[0].classes, ['1', '3']), { separator: ':', kinds: { 0: 'class' } })
await good('a million short rows are cut, and it says so', `a\n${'1\n2\n'.repeat(510000)}`, (t) => t.n === 1000000 && !t.whole && hasNote(t, /Only the first 1,000,000/))

await bad('an empty file', '', /nothing in here/)
await bad('only empty lines', '\n\n  \n\r\n', /empty lines|no rows/)
await bad('only a byte order mark', '\ufeff', /nothing in here/)
await bad('only names', 'a,b,c\n', /no rows under them/)
await bad('an Excel file', Buffer.concat([bytes(0x50, 0x4b, 3, 4, 20, 0), Buffer.from('....[Content_Types].xml....xl/workbook.xml')]), /Excel.*CSV UTF-8/, { name: 'book.xlsx' })
await bad('an Excel file with a wrong name', Buffer.concat([bytes(0x50, 0x4b, 3, 4, 20, 0), Buffer.from('....[Content_Types].xml....xl/workbook.xml')]), /Excel/, { name: 'book.csv' })
await bad('an old Excel file', Buffer.concat([bytes(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1), Buffer.alloc(600)]), /older Excel/, { name: 'book.xls' })
await bad('a LibreOffice table', Buffer.concat([bytes(0x50, 0x4b, 3, 4), Buffer.from('....mimetypeapplication/vnd.oasis.opendocument.spreadsheet')]), /LibreOffice/, { name: 'a.ods' })
await bad('a zip file', Buffer.concat([bytes(0x50, 0x4b, 3, 4), Buffer.from('....table.csv')]), /packed \(zip\)/, { name: 'a.zip' })
await bad('a gzip file', gzipSync(people), /gzip/, { name: 'a.csv.gz' })
await bad('a PDF', '%PDF-1.7\n1 0 obj', /PDF/)
await bad('a picture', bytes(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13), /picture/)
await bad('a Parquet file', 'PAR1\u0015\u0004', /Parquet.*CSV/)
await bad('a SQLite database', 'SQLite format 3\u0000', /SQLite/)
await bad('any binary file', Buffer.from(Array.from({ length: 5000 }, (_, i) => (i * 7919 + (i >> 3)) % 256)), /no text|no table|very different/)
await bad('a web page', '<!DOCTYPE html><html><body><table><tr><td>1</td></tr></table></body></html>', /web page/)
await bad('XML', '<?xml version="1.0"?><rows><row a="1"/></rows>', /XML/)
await bad('a quote that never closes', `a,b\n1,"2\n${many(3000, (i) => `${i},${i}`)}\n`, /quote that opens in row 2 is never closed/)
await bad('1,001 columns', `${Array.from({ length: 1001 }, (_, j) => `c${j}`).join(',')}\n${Array(1001).fill(1).join(',')}\n`, /more than 1,000 columns/)
await bad('a million columns', `${'1,'.repeat(1000000)}1\n`, /more than 1,000 columns/)
await bad('a million names in JSON', `[{${Array.from({ length: 200000 }, (_, j) => `"k${j}":1`).join(',')}}]`, /more than 1,000 columns/, { name: 'x.json' })
await bad('a story', 'It was late, and the rain fell.\nNobody came.\nThen, at ten, the door, slowly, opened.\nA cat, wet, hungry, came in, and sat.\nThe end, she said, of a day.\nYes.\nGood night, all, sleep, well.\n', /very different numbers|no rows/)
await bad('broken JSON', '{"a":[1,2', /JSON can't be read/, { name: 'x.json' })
await bad('JSON without a table', '{"a":1,"b":"x"}', /holds no table/, { name: 'x.json' })
await bad('JSON, an empty list', '[]', /without rows|no table/, { name: 'x.json' })
await good('JSON, very deep', `${'['.repeat(200000)}${']'.repeat(200000)}`, (t) => t.n === 1 && !t.columns[0].use, { name: 'x.json' })
await bad('more than 50 MB', new Uint8Array(51 * 1048576).fill(49), /51 MB.*50 MB/)
await bad('more kinds than classes can be', `k\n${many(500, (i) => `w${i}`)}\n`, /more than 200 different/, { kinds: { 0: 'class' } })
{
  const stop = new AbortController(); stop.abort()
  await bad('stopped by the visitor', people, /stopped/, { signal: stop.signal })
  for (const source of [null, undefined, 5, {}]) { const e = await I.readTable(source).catch((x) => x); ok(`no source: ${source}`, e.friendly === true) }
  ok(`at least 60 files (${files})`, files >= 60)
}

// ---------------------------------------------------------------------------------------------------------------------
part('the same rows, cut anywhere')
{
  const text = 'a,b,c\r\n"x ""y"", z",2,"l1\r\nl2"\r\n,,\n"",5,6\r7,"8"9,\u00e9\n'
  const want = []; const all = makeCutter(',', (c, n) => { want.push(c.slice(0, n)) }); all.push(text); all.end()
  is('the whole text', want, [['a', 'b', 'c'], ['x "y", z', '2', 'l1\r\nl2'], ['', '', ''], ['', '5', '6'], ['7', '89', '\u00e9']])
  let good = true
  for (let i = 0; i <= text.length; i++) for (let j = i; j <= text.length; j++) {
    const got = [], cutter = makeCutter(',', (c, n) => { got.push(c.slice(0, n)) })
    cutter.push(text.slice(0, i)); cutter.push(text.slice(i, j)); cutter.push(text.slice(j)); cutter.end()
    if (!same(got, want)) { good = false; console.log('  cut at', i, j, JSON.stringify(got)); i = j = 1e9 }
  }
  ok('three pieces, cut at every pair of places, give the same rows', good)
}

// ---------------------------------------------------------------------------------------------------------------------
part('from the table to the numbers')
{
  const t = await I.readTable('size,kind,when,y\n1,a,2024-01-01,10\n2,b,2024-01-02,20\n,a,2024-01-03,30\n4,c,,40\n5,,2024-01-05,50\n6,a,2024-01-06,\n')
  const p = (wish) => I.prepare(t, { target: 'y', ...wish })
  is('rows with gaps are left out', [p().data.n, [...p().data.y], p().dropped], [2, [10, 20], 4])
  const mean = p({ missing: 'mean' })
  is('gaps are filled with the mean and the most frequent class', [mean.data.n, mean.filled, mean.data.names, [...mean.data.X.slice(10, 15)]], [5, 3, ['size', 'kind = a', 'kind = b', 'kind = c', 'when'], [3, 1, 0, 0, dateIn('2024-01-03')]])
  is('the median', p({ missing: 'median' }).data.X[10], 3)
  is('places of classes instead of columns', [p({ missing: 'mean', encode: 'order' }).data.names, p({ missing: 'mean', encode: 'order' }).data.columns[1].classes], [['size', 'kind', 'when'], ['a', 'b', 'c']])
  const scaled = p({ missing: 'mean', scale: 'standard', features: ['size'] })
  const sum = scaled.data.X.reduce((a, b) => a + b, 0)
  ok('standard scale', Math.abs(sum) < 1e-12 && Math.abs(scaled.recipe.columns[0].mean - 3) < 1e-12 && Math.abs(scaled.recipe.columns[0].scale - Math.sqrt(2.5)) < 1e-12)
  is('scale from 0 to 1', [...p({ missing: 'mean', scale: 'range', features: ['size'] }).data.X], [0, 0.25, 0.5, 0.75, 1])
  is('the answer as classes', [p({ target: { name: 'y', as: 'class' }, missing: 'mean' }).data.classes, [...p({ target: { name: 'y', as: 'class' }, missing: 'mean' }).data.y]], [['10', '20', '30', '40', '50'], [0, 1, 2, 3, 4]])
  is('by index too', p({ target: 3, features: [0, 1] }).recipe.columns.map((c) => c.name), ['size', 'kind'])
  ok('the answer is never a column to learn from', !p({ features: ['size', 'y'] }).data.names.includes('y') && p({ features: ['size', 'y'] }).notes.some((n) => /is the answer/.test(n)))
  // the recipe on new rows, after a trip through JSON
  for (const wish of [{ missing: 'mean' }, { missing: 'median', scale: 'standard' }, { missing: 'most', encode: 'order', scale: 'range' }, { target: { name: 'y', as: 'class' }, missing: 'mean' }]) {
    const a = p(wish), recipe = JSON.parse(JSON.stringify(a.recipe)), b = I.prepare(t, recipe)
    ok(`the recipe again gives the same ${JSON.stringify(wish)}`, hash(a.data.X) === hash(b.data.X) && hash(a.data.y) === hash(b.data.y))
    const c = onServer(I.forServer(t), JSON.parse(JSON.stringify(I.wishOf(a.recipe)))), d = onServer(I.forServer(t, I.wishOf(a.recipe)), I.wishOf(a.recipe))
    ok(`the server gets the same ${JSON.stringify(wish)}`, hash(a.data.X) === hash(c.X) && hash(a.data.y) === hash(c.y) && hash(a.data.X) === hash(d.X) && same(c.classes, a.data.classes))
    const row = I.rowOf(recipe, { size: '2', kind: 'b', when: '2024-01-02' }); ok('one row typed in gives the row of the table', same([...row.x], [...a.data.X.slice(a.data.d, 2 * a.data.d)]))
  }
  const other = await I.readTable('kind,y,size,when\nz,1,9,2024-01-01\nb,2,8,2024-02-01\nb,3,7,2024-02-01\nz,3,7,2024-02-01\n')
  const again = I.prepare(other, mean.recipe); is('a new class gives zeros, other columns are found by name', [...again.data.X.slice(0, 4)], [9, 0, 0, 0])
  const typed = I.rowOf(p().recipe, { size: 'abc', kind: 'q' }); ok('a row that can\'t be read says why', typed.x === null && typed.unknown.includes('size') && typed.unknown.includes('kind') && typed.missing.includes('when'))
  const iris = await loadSet('iris'), back = I.prepare(await I.readTable(I.toCsv(iris)), { target: 'species' })
  ok('a set written as CSV and read again is the same', hash(back.data.X) === hash(iris.X) && hash(back.data.y) === hash(iris.y))
  const shown = I.tableOf(iris), straight = I.prepare(shown, { target: 'species' }); ok('a set as a table is the same', hash(straight.data.X) === hash(iris.X) && shown.d === 5 && I.guessTarget(shown).name === 'species')
  const turned = await I.changeKind(t, 0, 'class'); ok('another kind by hand', turned.columns[0].kind === 'class' && turned.n === t.n); ok('and for a set', (await I.changeKind(shown, 0, 'class')).columns[0].kind === 'class')
  const one = await I.readTable('x,k\n1,a\n2,a\n3,a\n4,b\n,b\n')
  for (const [what, table, wish, word] of [['one class is left', one, { target: 'k', features: ['x'], missing: 'drop' }, null], ['no such column', t, { target: 'nope' }, /no column "nope"/], ['a word as a number', t, { target: { name: 'kind', as: 'number' } }, /holds words/], ['nothing to learn from', t, { target: 'y', features: ['y'] }, /no column left/], ['a wrong setting', t, { missing: 'x' }, /must be one of/],
    ['a wish that is none', t, { target: [] }, /can't be read|not named/], ['features that are none', t, { features: [null] }, /not named/], ['features that are a word', t, { features: 'size' }, /not named/]]) { let e = null; try { I.prepare(table, wish) } catch (x) { e = x } ok(`prepare: ${what}`, word === null ? e === null : e?.friendly === true && word.test(e.message), e?.message) }
  const same1 = await I.readTable('x,k,c\n1,a,q\n2,a,q\n3,b,q\n'); let e = null
  try { I.prepare({ ...same1, columns: same1.columns.map((c) => ({ ...c })), values: same1.values.map((v, i) => (i % same1.slots === 1 ? 0 : v)) }, { target: 'k' }) } catch (x) { e = x } ok('only one class', e?.friendly && /same answer/.test(e.message), e?.message)
  for (const [n, d, place, fits] of [[1000, 10, 'server', true], [200001, 1, 'server', false], [200000, 9, 'server', true], [200000, 20, 'server', false], [1000000, 10, 'browser', true], [1000000, 30, 'browser', false], [10, 1001, 'gpu', false]]) ok(`${n} × ${d} ${place}`, (I.tooBigFor(place, { n, d }) === null) === fits)
  for (const hostile of [{ n: -1, columns: [], values: [] }, { n: 2, columns: [{ name: 'a', kind: 'number' }], values: new Float64Array(3) }, { n: 1.5, columns: [], values: new Float64Array(0) }, { n: 3, columns: [{ name: 'a', kind: 'class', classes: null }, { name: 'b', kind: 'x' }], values: new Float64Array(6).fill(1e300) }]) { let x = null; try { onServer(hostile, { target: 'b' }) } catch (y) { x = y } ok('the server refuses a table that lies', x?.friendly === true, x?.stack) }
}

// ---------------------------------------------------------------------------------------------------------------------
part('the sample files, and a table with more columns')
{
  const KINDS = {
    penguins: ['class class number number number number class number', [0, 0, 2, 2, 2, 2, 11, 0], [], 9],
    cafe: ['date class number number number number', [0, 0, 4, 0, 0, 0], [/1 line above the table/, /decimal sign is a comma/], 11],
    customers: ['id date class constant class number number number class class', [0, 0, 0, 0, 0, 0, 0, 18, 49, 0], [], 17],
    machines: ['class number number number class class', [0, 0, 8, 6, 0, 0], [], 16],
    garden: ['text class number number number number', [0, 0, 1, 0, 1, 2], [/comes twice/, /fewer than 6/, /more than 6/, /cloudy/, /beyond/], 6],
  }
  is('five sample files', samples.map((s) => s.id), Object.keys(KINDS))
  for (const s of samples) {
    const f = await s.load(), t = await I.readTable(f), [kinds, gaps, notes, d] = KINDS[s.id], again = await s.load()
    ok(`${s.id}: a file of its name with texts for the page`, f.name === s.file && f.size > 1000 && f.size < 61440 && s.title && s.about && s.troubles.length > 2 && !/[\u2013\u2014]/.test(JSON.stringify(s)) && (s.id === 'penguins') === !!s.licence)
    is(`${s.id}: rows, kinds and gaps`, [t.n, kindsOf(t), t.columns.map((c) => c.missing)], [s.rows, kinds, gaps])
    ok(`${s.id}: the notes name its troubles`, t.notes.length === notes.length && notes.every((w) => t.notes.some((n) => w.test(n))), t.notes.join(' | '))
    is(`${s.id}: the guess is the column to learn`, I.guessTarget(t)?.name, s.target)
    const p = I.prepare(t, { target: s.target, missing: 'mean' }); ok(`${s.id}: ready to learn from`, p.data.d === d && p.data.n >= s.rows - 2 && p.data.X.every(Number.isFinite), `${p.data.n} × ${p.data.d}`)
    ok(`${s.id}: the same file each time`, await f.text() === await again.text())
    // back out with two columns behind it, and in again
    const blob = await I.withColumns(t, [{ name: 'answer', values: Float64Array.from({ length: t.n }, (_, i) => i + 0.5) }, { name: 'said', values: Array.from({ length: t.n }, (_, i) => [null, 'yes; no, "maybe"', 'two words'][i % 3]) }]), back = await I.readTable(blob)
    ok(`${s.id}: written with more columns and read again`, back.n === t.n && back.d === t.d + 2 && same(back.columns.slice(0, t.d).map((c) => c.name), t.columns.map((c) => c.name)) && column(back, 'answer').every((v, i) => v === i + 0.5) && same(back.columns.at(-1).classes, ['two words', 'yes; no, "maybe"'])
      && same(back.columns.slice(0, t.d).map((c) => [c.kind, c.missing, c.min, c.max, c.mean]), t.columns.map((c) => [c.kind, c.missing, c.min, c.max, c.mean])), JSON.stringify([kindsOf(back), back.n, back.d, (await blob.text()).slice(0, 300)]))
  }
  // texts after row 2,000 of a large file are not held in memory, but they come back from the file
  const long = ['who;what;much', ...Array.from({ length: 60000 }, (_, i) => `name ${i * 7919 % 60000} of the whole long list of everybody who came;${i % 3 ? 'a' : 'b'};${i},5`)].join('\n'), t = await I.readTable(new File([long], 'long.csv'))
  let told = 0
  const lines = (await (await I.withColumns(t, [{ name: 'p', values: new Float64Array(t.n).fill(0.25) }], { onProgress: () => { told++ } })).text()).split('\n')
  ok('a long file comes back whole', t.bytes > 3e6 && lines.length === 60002 && lines[0] === 'who;what;much;p' && lines[59001] === `${long.split('\n')[59001]};0,25` && told > 1, `${t.bytes} ${lines.length} ${lines[0]} | ${lines[59001]} | ${told}`)
  const odd = await (await I.withColumns(await I.readTable('a,b\n=1+1,1\n+91 98765 43210,2\n-5,3\n+cmd|x,4\n@SUM(A1),5\n'), [{ name: 'c', values: ['=2', -1, NaN, undefined, 'ok'] }])).text()
  is('cells that begin like a formula', ['=1+1', '+1+1', '-2+3+cmd|x', '-1-1', '@a', '\uff1d1+1', '-5', '-5,2', '+6', '-1.5e-3', '-12 %', '+49 170 1234567', '--'].map((v) => word(v, ';')), ["'=1+1", "'+1+1", "'-2+3+cmd|x", "'-1-1", "'@a", "'\uff1d1+1", '-5', '-5,2', '+6', '-1.5e-3', '-12 %', '+49 170 1234567', '--'])
  is('no formula leaves the house, numbers and telephones stay', odd, 'a,b,c\n\'=1+1,1,\'=2\n+91 98765 43210,2,-1\n-5,3,\n"\'+cmd|x",4,\n\'@SUM(A1),5,ok\n')
  const wine = await I.withColumns(I.tableOf(await loadSet('iris')), [{ name: 'said', values: new Array(150).fill('setosa') }]); ok('a sample set can be written the same way', (await wine.text()).split('\n')[1] === '5.1,3.5,1.4,0.2,setosa,setosa')
  const stop = new AbortController(); stop.abort(); const e = await I.withColumns(t, [], { signal: stop.signal }).catch((x) => x); ok('writing can be stopped', e.code === 'stopped')
  for (const [head, rows, name, as] of [
    ['age,income,city,children,bought', (i) => `${20 + i},${1000 * (i % 7)},${'PQR'[i % 3]},${i % 4},${i % 2 ? 'yes' : 'no'}`, 'bought', 'class'],
    ['age,price,note', (i) => `${i % 9},${100 + 3 * i},${i % 5}.5`, 'price', 'number'],
    ['kind,a,b', (i) => `${'xyz'[i % 3]},${i * 1.5},${i * i}.5`, 'kind', 'class'],
    ['town,size,rain,height', (i) => `${'xyz'[i % 3]},${i * 1.5},${i * i}.5,${(i * 37) % 11}.5`, 'town', 'class'],
    ['day,town,size,height', (i) => `2024-01-${10 + (i % 20)},${'xyz'[i % 3]},${i * 1.5},${(i * 37) % 11}.5`, 'height', 'number'],
    ['a,b,target', (i) => `${i * 1.5},${i * i}.5,${i % 2}`, 'target', 'class'],
    ['churn,a,city', (i) => `${i % 2},${i * i}.5,${'xyz'[i % 3]}`, 'churn', 'class'],
  ]) { const g = I.guessTarget(await I.readTable(`${head}\n${many(40, rows)}\n`)); is(`the answer in ${head}`, [g.name, g.as], [name, as]) }
}

// ---------------------------------------------------------------------------------------------------------------------
part('3,000 damaged files')
{
  const c = chance(4, 'damage'), seeds = [people, 'x;y\n1,5;2\n"a;b";3\n', '[{"a":1,"b":[1,2]},{"a":null}]', '| a | b |\n|--|--|\n| 1 | 2 |\n', '{"a":[1,2],"b":{"c":1}}', 'a\tb\n1\t2\n'], signs = ['"', ',', ';', '\n', '\r', '\u0000', '\t', '|', '[', '{', ']', '}', '1e999', '-', '\ufeff', '\ud800', ' ', '""', '#', '=', '9'.repeat(400), '\u202e', '__proto__']
  let at = 0, tables = 0, words = 0, broken = null, slowest = 0
  const roll = (n) => Math.floor(c.even(at++) * n)
  for (let i = 0; i < 3000 && !broken; i++) {
    let text = seeds[roll(seeds.length)]
    for (let k = 1 + roll(6); k > 0; k--) { const p = roll(text.length + 1); text = roll(3) ? text.slice(0, p) + signs[roll(signs.length)] + text.slice(p + roll(3)) : text.slice(0, p) + text.slice(roll(text.length + 1)) }
    const t0 = performance.now()
    try {
      const t = await I.readTable(text, roll(4) ? {} : { name: 'x.json' })
      if (t.columns.length !== t.d || t.values.length !== t.n * t.slots || new Set(t.columns.map((x) => x.name)).size !== t.d || I.cells(t, 0, 5).some((r) => r.length !== t.d)) throw new Error('a table that does not fit together')
      tables++
      const target = I.guessTarget(t)
      try { const p = I.prepare(t, { target, missing: ['drop', 'mean', 'median', 'most'][roll(4)] }); if (p.data.X.length !== p.data.n * p.data.d || !p.data.X.every(Number.isFinite) || (p.data.y && !p.data.y.every(Number.isFinite))) throw new Error('numbers that are none') } catch (e) { if (!e.friendly) throw e }
    } catch (e) { if (e.friendly) words++; else broken = `${JSON.stringify(text)}\n${e.stack}` }
    slowest = Math.max(slowest, performance.now() - t0)
  }
  ok(`each ends as a table (${tables}) or with a sentence (${words})`, !broken && tables > 500 && words > 200, broken)
  ok('none takes longer than half a second', slowest < 500, slowest)
}

// ---------------------------------------------------------------------------------------------------------------------
part('a large file')
{
  const row = makePart('mixture-large', { seed: 1, noise: 1 }), x = new Float64Array(8), lines = ['a,b,c,d,e,f,g,h,group']
  for (let i = 0; i < 100000; i++) { const y = row.put(i, x); lines.push(`${Array.from(x, (v) => v.toFixed(3)).join(',')},${row.classes[y]}`) }
  const blob = new Blob([lines.join('\n')]), t0 = performance.now()
  let first = null, told = 0
  const t = await I.readTable(blob, { onPiece: (p) => { first = p }, onProgress: () => { told++ } }), took = performance.now() - t0
  ok(`${(blob.size / 1048576).toFixed(1)} MB in ${(took / 1000).toFixed(2)} s`, t.n === 100000 && t.columns[8].classes.length === 10 && took < 8000, took)
  ok('the first piece comes as a table of its own, and progress is told', first && !first.whole && first.n > 1000 && first.n < 10000 && told > 5 && same(first.columns.map((c) => c.kind), t.columns.map((c) => c.kind)))
}

const took = (performance.now() - started) / 1000
console.log(`\n${wrong.length ? `${wrong.length} WRONG, ` : ''}${passed} right, ${files} files, ${sets.length} sets, ${took.toFixed(1)} s`)
process.exitCode = wrong.length ? 1 : 0
