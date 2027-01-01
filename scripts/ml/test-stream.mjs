// Reading and learning in pieces: src/ml/data/pieces.js, bytes.js and src/ml/core/stream.js.
//
//   node scripts/ml/test-stream.mjs                 everything that takes seconds
//   … --only=reading,borders,damage,exact,pause,source,stop     --seed=5 for other damaged files
//   … --large=1000                                  a made file of so many MB (never as a whole on the disk or in memory), with the highest memory of the run
//
// What the reader gives is compared with the one that reads small files as a whole (reading.js, recipe.js), cell by cell and note by note.
import { existsSync, readdirSync } from 'node:fs'
import { openFile, openMade, printOf, samePrint, survey } from '../../src/ml/data/pieces.js'
import { prepare, readTable } from '../../src/ml/data/import.js'
import { plainDate, plainNumber } from '../../src/ml/data/bytes.js'
import { dateIn, numberIn } from '../../src/ml/data/cells.js'
import { makeRng } from '../../src/ml/core/rng.js'
import { runModel } from '../../src/ml/core/run.js'
import { planOf, rowsSource, runStream } from '../../src/ml/core/stream.js'

const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]
const only = option('only')?.split(','), large = Number(option('large') ?? 0)
let red = 0, checks = 0
const ok = (what, good, more = '') => { checks++; if (!good) { red++; console.log(`  RED  ${what}${more ? `\n         ${String(more).slice(0, 600)}` : ''}`) } return good }
async function part(name, work) {
  if (only && !only.includes(name)) return
  const t0 = performance.now(), c0 = checks, r0 = red
  await work()
  console.log(`${red > r0 ? 'RED ' : 'ok  '} ${name.padEnd(10)} ${String(checks - c0).padStart(6)} checks  ${((performance.now() - t0) / 1000).toFixed(1)} s`)
}

// ── comparing ──
const isNumber = (v) => typeof v === 'number'
function diff(a, b, at = '') {
  if (Object.is(a, b)) return null
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    if (ArrayBuffer.isView(a) || Array.isArray(a)) {
      if (a.length !== b.length) return `${at}.length ${a.length} ≠ ${b.length}`
      for (let i = 0; i < a.length; i++) { const d = diff(a[i], b[i], `${at}[${i}]`); if (d) return d }
      return null
    }
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = diff(a[k], b[k], `${at}.${k}`); if (d) return d }
    return null
  }
  if (isNumber(a) && isNumber(b) && Math.abs(a - b) <= 1e-9 * Math.max(1e-3, Math.abs(a), Math.abs(b))) return null
  return `${at}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`
}
async function rowsOf(source) {
  const X = [], y = []
  for (let p = 0; p < source.info.parts; p++) {
    const r = await source.next({ pass: 0, part: p })
    for (const v of r.X.subarray(0, r.n * source.info.d)) X.push(v)
    if (r.y) for (const v of r.y.subarray(0, r.n)) y.push(v)
  }
  return { X, y }
}
const own = (c) => { const { number, day, words, ...rest } = c; return rest }
const said = (e) => (e ? (e.friendly ? e.message : e.stack) : 'reads it')

/** One table both ways. wishes: what to learn from. Gives the survey, or null when both refuse it with the same sentence. */
async function same(name, content, wishes = [], options = {}) {
  const blob = content instanceof Blob ? content : new Blob([content])
  let a, b, ea, eb
  try { a = await readTable(blob) } catch (e) { ea = e }
  try { b = await survey(blob, options) } catch (e) { eb = e }
  if (ea || eb) { ok(name, ea?.message === eb?.message && eb?.friendly, `whole: ${said(ea)} | in pieces: ${said(eb)}`); return null }
  const d = diff(a.n, b.n, 'n') ?? diff(a.columns, b.columns.map(own), 'columns') ?? diff(a.notes, b.notes, 'notes')
  if (!ok(name, !d, d)) return b
  for (const wish of typeof wishes === 'function' ? wishes(a) : wishes) {
    let p, q, ep, eq
    try { p = prepare(a, wish) } catch (e) { ep = e }
    try { q = await openFile(blob, { survey: b, wish, ...options }) } catch (e) { eq = e }
    const at = `${name} ${JSON.stringify(wish)}`
    if (ep || eq) { ok(at, ep?.message === eq?.message, `whole: ${said(ep)} | in pieces: ${said(eq)}`); continue }
    const { X, y } = await rowsOf(q), { info } = q, t = p.data
    const e = diff(p.recipe, q.recipe, 'recipe') ?? diff(Array.from(t.X), X, 'X') ?? (t.y ? diff(Array.from(t.y), y, 'y') : null)
      ?? diff(t.columns, info.columns, 'columns') ?? diff(t.classes ?? null, info.classes ?? null, 'classes') ?? diff(t.target ?? null, info.target ?? null, 'target') ?? statsRight(info, X, y)
    ok(at, !e, e)
  }
  return b
}
// the numbers that models scale with have to be those of the rows that really come
function statsRight({ stats, rows, d, classes }, X, y) {
  const s = rowsSource({ X: Float64Array.from(X), y: y.length ? Float64Array.from(y) : null, n: rows, d, classes, target: y.length ? 'y' : null }).info.stats
  const rough = (a, b, at) => { for (let j = 0; j < a.length; j++) if (Math.abs(a[j] - b[j]) > 1e-7 * Math.max(1, Math.abs(b[j]))) return `${at}[${j}]: ${a[j]} ≠ ${b[j]}`; return null }
  return rough(stats.mean, s.mean, 'stats.mean') ?? rough(stats.scale, s.scale, 'stats.scale') ?? rough(stats.min, s.min, 'stats.min') ?? rough(stats.max, s.max, 'stats.max')
    ?? (s.classes ? diff(stats.classes, s.classes, 'stats.classes') : s.target ? rough(Object.values(s.target), ['mean', 'scale', 'min', 'max'].map((k) => stats.target[k]), 'stats.target') : null)
}

const wishesOf = (target) => [{ target }, { target, missing: 'drop' }, { target, scale: 'standard' }, { target, scale: 'range', encode: 'order' }, { target, missing: 'median' }, { target, missing: 'most', scale: 'standard' }]
const table = (n, row, head, end = '\n') => head + end + Array.from({ length: n }, (_, i) => row(i)).join(end)
const two = (v) => String(v).padStart(2, '0')
const words = ['a', 'b ""q""', 'c, d', 'é\nü', '€ 5 𝄞']
const nasty = (n, end = '\n') => table(n, (i) => `${i},${(i * 7) % 11},"${words[i % 5]}",${i % 13 ? (i * 0.37).toFixed(2) : 'NA'},2021-${two(1 + i % 12)}-${two(1 + i % 28)}`, 'id,n,wörd,x,day', end)

await part('reading', async () => {
  await same('plain', 'a,b,c\n1,2,3\n4,5,6\n7,8,10\n', wishesOf('c'))
  await same('semicolons and commas', 'a;b;c\r\n1,5;2;x\r\n4;5,25;y\r\n7;;x\r\n', wishesOf('c'))
  await same('every kind of column', nasty(400), [...wishesOf('x'), ...wishesOf('wörd'), ...wishesOf('day'), ...wishesOf({ name: 'n', as: 'class' }), ...wishesOf(null)])
  await same('days first or months first', table(300, (i) => `${1 + i % 28}/${1 + i % 12}/2020\t${i % 3 ? i : ''}\t${i % 2 ? 'yes' : 'no'}\tsome free text number ${i}`, 'when\tv\tok\ttext', '\r\n'), [...wishesOf('ok'), ...wishesOf('v')])
  await same('framed', table(300, (i) => `| ${i * 2} | ${i % 5} | ${i % 2 ? 'x' : 'y'} |`, '| a | b | c |\n|---|:-:|---|'), wishesOf('c'))
  await same('set apart by spaces', table(300, (i) => `${i * 2}  ${i % 5} ${i % 2}`, 'a b   c'), wishesOf('c'))
  await same('rows of different length', `${table(50, (i) => `${i * 1.5},${i % 5},${i % 2 ? 'x' : 'y'}${i % 7 ? '' : ',more'}`, 'a,b,c')}\n1,2`, wishesOf('c'))
  await same('lines above', '# hello\n\n\na,b\n1,2\n\n3,5\n  \n5,6', wishesOf('b'))
  await same('no head', '1,2\n3,4\n5,7\n', wishesOf('column 2'))
  await same('a first column without a name', 'x,y\n1,2,3\n2,5,7\n3,9,1\n4,4,4\n', wishesOf('y'))
  const small = 'ä,b,c\n1,2,ß\n3,4,ö\n5,4,ö\n'
  await same('UTF-16', new Blob([Buffer.from(`\ufeff${small}`, 'utf16le')]), wishesOf('b'))
  await same('a mark for the letters', new Blob([Buffer.from(`\ufeff${small}`, 'utf8')]), wishesOf('b'))
  await same('Windows-1252', new Blob([Buffer.from(small, 'latin1')]), wishesOf('b'))
  await same('numbers out of reach', 'a,b\n1e300,2\n3,4\n5,-9e20\n1,1\n', wishesOf('b'))
  await same('a quote without an end', 'a,b\n"x,1\n2,3\n')
  await same('nothing', '')
  await same('only a head', 'a,b\n')
  await same('a web page', '<html><body>x</body></html>')
  await same('a name twice', 'a,a,b\n1,2,3\n3,4,4\n', wishesOf('b'))
  await same('many words', table(3000, (i) => `w${i},${i % 7},${i}`, 'name,k,v'), [...wishesOf('v'), ...wishesOf({ name: 'k', as: 'class' })])
  await same('200 columns', table(3000, (i) => Array.from({ length: 200 }, (_, j) => ((i * j) % 17) / 4).join(','), Array.from({ length: 200 }, (_, j) => `c${j}`).join(',')), [{ target: 'c7' }, { target: 'c7', missing: 'drop', scale: 'standard' }])
  await same('money and percent', table(100, (i) => `$${i}.50,${i}%,1 ${String(i).padStart(3, '0')},TRUE,-`, 'price,share,big,flag,gap'), [{ target: 'price' }, { target: 'share' }])
  await same('days as classes', table(300, (i) => `${i % 5},2021-03-${two(1 + i % 9)}`, 'v,day'), [{ target: 'v', features: [{ name: 'day', as: 'class' }] }, { target: { name: 'day', as: 'class' } }])
  await same('postcodes', table(200, (i) => `${String(i % 90).padStart(5, '0')},${10000 + i * 3},${i % 7},1234567890123456`, 'place,zip,v,account'), wishesOf('v'))
  await same('short years', table(60, (i) => `${two(1 + i % 28)}/${two(1 + i % 12)}/24,${i},${1 + i % 28}-Mar-26 ${i % 3 ? '' : 'x'}`, 'a,v,b'), wishesOf('v'))
  await same('first the day, then the month', table(60, (i) => (i % 9 ? `${13 + i % 9}/2/2024,${i}` : `2/${13 + i % 9}/2024,${i}`), 'a,v'), wishesOf('v'))
  await same('some with a sign', table(60, (i) => `${i}${i % 2 ? '%' : ''},${i % 3 ? '$' : '€'} ${i},${i % 4 ? 'yes' : 'Yes'}`, 'a,b,c'), wishesOf('a'))
  await same('rows without anything', `a,b,c\n${'1,2,3\n4,5,7\n,,\n'.repeat(20)},,\n,\nTotal,9,9\n,,`, wishesOf('c'))
  await same('Indian thousands', table(60, (i) => `"${1 + i % 9},23,4${i % 10}0","1,${100 + i},000",${i}`, 'rupees,dollars,v'), wishesOf('v'))
  await same('names of money', table(60, (i) => `${['USD 5', 'EUR 7.5', '8 GBP', 'Rs. 12', 'INR 1,20,000', '₹ 300', '-$4', '−6', 'CHF 9'][i % 9]},${i % 4},${i % 11 ? '' : '\u200b'}${i}`.replace('1,20,000', '120000'), 'amount,k,v'), wishesOf('v'))
  await same('names of months, morning and evening', table(60, (i) => `${1 + i % 28}-Dec-2026,"December ${1 + i % 28}, 2026",${1 + i % 12}/3/2026 ${1 + i % 12}:30 ${i % 2 ? 'PM' : 'a.m.'},${13 + i % 9}.02.26,${i}`, 'a,b,c,d,v'), wishesOf('v'))
  await same('codes with a 0 in front', table(200, (i) => `0${100 + i % 50},${i % 3 ? '' : '0'}${1000 + i},${i % 2 ? '007' : '123'},${i}`, 'a,b,c,v'), [...wishesOf('v'), ...wishesOf('c')])
  await same('a quote that swallows rows', 'a,b\n"Ann,1\nBob,2\n"Cid",3\nDan,4\n')
  await same('numbers of 16 digits and more', table(60, (i) => `${1234567890123456n + BigInt(i)},${i % 5 ? i : '99999999999999999999'},0.1234567890123456789${i},${i}`, 'account,some,long,v'), wishesOf('v'))
  await same('empty lines, set apart by spaces', '\n\na b\n1 2\n\n3 5\n   \n5 6 \n4 4 ', wishesOf('b'))
  await same('a frame around nothing', '| \r|\n|--NA--|\n| 1 | 2 |\n')
  await same('a cell full of spaces', `a,b\n1,2\n"5${' '.repeat(90000)}x",3\n4,5\n`, wishesOf('b'))
  await same('not clear which sign', 'a;b\n1.234;x\n5.678;y\n9.123;x\n', wishesOf('b'))
  const long = `a,text,b\n1,"${'x'.repeat(5e6)}",3\n2,short,4\n3,"${'y, '.repeat(1e6)}",9\n`
  await same('a row of 5 MB', long, wishesOf('b'))

  // numbers and dates out of bytes, against the reader of texts
  const rng = makeRng(11), buf = new Uint8Array(64), put = (t) => { for (let i = 0; i < t.length; i++) buf[i] = t.charCodeAt(i); return t.length }
  let wrong = null, plain = 0
  for (let i = 0; i < 200000 && !wrong; i++) {
    const v = (rng.next() - 0.5) * 10 ** rng.int(20), t = [String(v), v.toFixed(rng.int(8)), v.toExponential(rng.int(12)), String(Math.round(v)), `0${Math.abs(Math.round(v))}`][i % 5], n = put(t), got = plainNumber(buf, 0, n, 46)
    if (got === undefined) continue
    plain++
    if (!Object.is(got, numberIn(t, '.'))) wrong = `${t}: ${got} ≠ ${numberIn(t, '.')}`
  }
  ok('numbers out of bytes', !wrong && plain > 120000, wrong ?? plain)
  for (let i = 0; i < 40000 && !wrong; i++) {
    const t = `${1000 + rng.int(3000)}-${two(rng.int(14))}-${two(rng.int(33))}${['', ` ${two(rng.int(25))}:${two(rng.int(61))}`, `T${two(rng.int(25))}:${two(rng.int(61))}:${two(rng.int(61))}`][i % 3]}`, got = plainDate(buf, 0, put(t))
    if (got !== undefined && Math.abs(got - dateIn(t, 'dmy')) > 1e-9) wrong = `${t}: ${got} ≠ ${dateIn(t, 'dmy')}`
  }
  ok('dates out of bytes', !wrong, wrong)
})

// Every way to cut a file in two or more: letters of several bytes, quotes, "" and \r\n fall apart at some of them.
await part('borders', async () => {
  const texts = { 'line feeds': nasty(24), 'Windows line ends, no end': nasty(24, '\r\n').trimEnd(), 'empty cells at the end': 'a,b,\r\n1,"x ""y""",\r\n"2",,\r\n3,"","ö"', 'old Mac': nasty(12, '\r') }
  for (const [name, text] of Object.entries(texts)) for (const letters of ['utf8', 'utf16le', 'latin1']) {
    const t = letters === 'latin1' ? text.replace(/[€𝄞]/gu, 'ß') : text, blob = new Blob([Buffer.from(letters === 'utf16le' ? `\ufeff${t}` : t, letters)])
    const whole = await same(`${name}, ${letters}`, blob)
    if (!whole) continue
    const short = ({ print, seconds, ...rest }) => rest
    let wrong = null
    for (let chunk = 1; chunk < Math.min(blob.size, 400) && !wrong; chunk++) { const d = diff(short(whole), short(await survey(blob, { chunk }))); if (d) wrong = `cut every ${chunk} bytes: ${d}` }
    ok(`${name}, ${letters}, cut everywhere`, !wrong, wrong)
  }
  // many marks, so that pieces begin in the middle of the file
  for (const [letters, end] of [['utf8', '\r\n'], ['utf16le', '\n'], ['latin1', '\n']]) {
    const t = nasty(9000, end), blob = new Blob([Buffer.from(letters === 'utf16le' ? `\ufeff${t}` : letters === 'latin1' ? t.replace(/[€𝄞]/gu, 'ß') : t, letters)])
    for (const chunk of [4093, 65537]) await same(`9,000 rows, ${letters}, ${chunk}`, blob, [{ target: 'x' }, { target: 'wörd', missing: 'drop' }], { chunk, pieceBytes: 60000 })
  }
})

// Files that somebody has spoiled: both readers must end with the same table or the same sentence.
await part('damage', async () => {
  const people = 'name,age,city,member\nAda,31,Pune,yes\nBen,44,Oslo,no\nCleo,27,Pune,yes\nDan,,Oslo,no\n'
  const seeds = [people, 'x;y\n1,5;2\n"a;b";3\n', '| a | b |\n|--|--|\n| 1 | 2 |\n', 'a\tb\n1\t2\n', 'd,v\n2020-01-02,1\n2020-02-03,4\n,7\n', nasty(6)]
  const signs = ['"', ',', ';', '\n', '\r', '\r\n', '\u0000', '\t', '|', '1e999', '-', '\ufeff', '\ud800', ' ', '""', '#', '=', '9'.repeat(400), '\u202e', '__proto__', 'NA', '\u00a0', '0x1f', '1,234.5', '.']
  const rng = makeRng(Number(option('seed') ?? 4)).fork('damage')
  for (let i = 0; i < 4000; i++) {
    let text = seeds[rng.int(seeds.length)]
    for (let k = 1 + rng.int(6); k > 0; k--) { const p = rng.int(text.length + 1); text = rng.int(3) ? text.slice(0, p) + signs[rng.int(signs.length)] + text.slice(p + rng.int(3)) : text.slice(0, p) + text.slice(rng.int(text.length + 1)) }
    const pick = rng.int(20), missing = ['drop', 'mean', 'median', 'most'][rng.int(4)], scale = ['none', 'standard', 'range'][rng.int(3)], encode = ['one-hot', 'order'][rng.int(2)]
    await same(JSON.stringify(text), text, (t) => { const c = t.columns[pick % t.columns.length]; return [{ target: pick < 4 ? null : { at: c.at, name: c.name }, missing, scale, encode }] }, { chunk: 1 + rng.int(60) })
    if (red > 12) break
  }
})

// ── learning ──
const people = (n, seed = 3) => {
  const rng = makeRng(seed), colours = ['red', 'green', '"dark, blue"', 'grün']
  return table(n, (i) => {
    const k = rng.int(3), a = (Math.abs(2 * k + rng.normal())).toFixed(3), b = (Math.abs(5 - k + 2 * rng.normal())).toFixed(2), c = rng.int(4)
    return `${a},${i % 97 ? b : ''},${colours[c]},${(3 * a - 0.7 * b + c + 0.3 * rng.normal()).toFixed(4)},${['low', 'middle', 'high'][k]},${Math.max(0, Math.round(Number(a) + rng.normal()))}`
  }, 'a,b,colour,y,kind,visits', '\r\n')
}
const modelOf = async (slug) => (await import(`../../src/ml/models/${slug}/model.js`)).default
const streams = async () => {
  const root = new URL('../../src/ml/models/', import.meta.url), out = []
  for (const s of readdirSync(root)) if (!s.startsWith('_') && existsSync(new URL(`${s}/model.js`, root))) { const m = await modelOf(s); if (m.stream) out.push(m) }
  return out
}
const wishFor = ({ needs }) => ({ target: needs?.y === 'none' ? null : needs?.y === 'class' ? 'kind' : needs?.low !== undefined ? 'visits' : 'y', features: ['a', 'b'] })
const walk = async (run, pauseAt = Infinity) => { let c = 0; for await (const _ of run) if (++c >= pauseAt) run.pause(); return run.result }
const near = (a, b, far) => { for (let i = 0; i < a.length; i++) if (!(Math.abs(a[i] - b[i]) <= far * Math.max(1, Math.abs(b[i])))) return `${i}: ${a[i]} ≠ ${b[i]}`; return null }

// What needs no more than sums over the rows must give the same model as all rows at once.
await part('exact', async () => {
  const n = 20000, file = new Blob([people(n)]), seen = await survey(file), whole = await readTable(file)
  let compared = 0
  const arrives = { 'logistic-regression': 'newton', 'poisson-regression': 'newton' } // not exact after any number of passes, but after enough of them
  for (const model of await streams()) for (const way of model.ways?.length ? model.ways.map((w) => w.id) : [null]) {
    const last = way !== null && arrives[model.slug] === way, { exact, most } = planOf(model, {}, way), passes = last ? most : null
    if (!exact && !last) continue
    const wish = wishFor(model), at = `${model.slug}${way ? `, ${way}` : ''}`, source = await openFile(file, { survey: seen, wish, pieceBytes: 40000 }), { data } = prepare(whole, wish)
    try {
      const a = await walk(runStream(model, source, { way, share: 0, ...(last && { passes }) })), b = await walk(runModel(model, { data, way, look: false, rows: { train: Int32Array.from({ length: data.n }, (_, i) => i), test: new Int32Array(0) } }))
      const some = data.X.subarray(0, 500 * data.d), said = (s) => (model.proba ?? model.predict)(s, some, 500), d = near(said(a.state), said(b.state), 1e-6)
      ok(`${at}: learned in ${source.info.parts} pieces as from all rows at once`, !d && a.stream.exact === exact && a.learned === data.n * a.stream.passes, d ?? `${a.learned} rows`)
      compared++
    } catch (e) { ok(at, false, e.stack) }
  }
  ok('some models are exact', compared >= 5, compared)
  // Steps that are far too long: it is said, and the model is still a sensible one.
  const model = await modelOf('logistic-regression'), from = () => openFile(file, { survey: seen, wish: wishFor(model), pieceBytes: 40000 }), best = await walk(runStream(model, await from(), { way: 'newton', seed: 2 }))
  for (const [way, params] of [['batch', { rate: 10, beta: 0.99 }], ['descent', { rate: 10 }]]) {
    const run = runStream(model, await from(), { way, params, seed: 2, look: true }); let told = 0
    for await (const f of run) if (f.say?.includes('too long')) told++
    const { scores } = await run.result
    ok(`logistic-regression, ${way}, rate 10: still a sensible model`, scores.test.accuracy > best.scores.test.accuracy - 0.03, `${scores.test.accuracy} against ${best.scores.test.accuracy}`)
    if (way === 'batch') ok('logistic-regression, batch, rate 10 with momentum 0.99: it says that the steps were too long', told > 0, told)
  }
})

// A pause at a border, the page closed, the same file chosen again: the model has to be the same to the last digit.
await part('pause', async () => {
  const text = people(30000), file = new Blob([text]), seen = await survey(file)
  for (const slug of ['linear-regression', 'neural-network', 'k-means', 'gaussian-naive-bayes', 'pca', 'perceptron']) {
    const model = await modelOf(slug), wish = { ...wishFor(model), missing: 'drop', scale: 'standard' }, open = (survey2) => openFile(new Blob([text]), { survey: survey2, wish, pieceBytes: 60000 }), options = { passes: 2, seed: 7 }
    const once = await walk(runStream(model, await open(seen), options)), frames = once.frames
    for (const at of [1, Math.ceil(frames / 2), frames - 1]) {
      if (at < 1) continue
      const reports = [], half = await walk(runStream(model, await open(seen), { ...options, onReport: (r) => reports.push(r) }), at)
      if (!ok(`${slug}: pauses at ${at} of ${frames}`, half.paused, JSON.stringify(half).slice(0, 200))) continue
      const before = reports.at(-1), kept = structuredClone({ keep: half.paused.keep, survey: seen }), later = []
      const whole = await walk(runStream(model, await open(kept.survey), { resume: { keep: kept.keep }, onReport: (r) => later.push(r) }))
      ok(`${slug}: the same model after a pause at ${at}`, JSON.stringify(whole.save()) === JSON.stringify(once.save()) && JSON.stringify(whole.scores) === JSON.stringify(once.scores) && whole.learned === once.learned)
      const first = later.find((r) => r.phase === 'train'), [pass, piece] = kept.keep.at
      ok(`${slug}: the counts go on after a pause at ${at}`, first && first.pass === pass && first.piece === piece && first.rows === (piece ? before.rows : 0) && first.bytes === (piece ? before.bytes : 0), JSON.stringify([first, before, kept.keep.at]))
    }
    const run = runStream(model, await open(seen), { ...options, budget: {} }), stopped = []
    for await (const f of run) { stopped.push(f); if (stopped.length === 2) run.stop() }
    const r = await run.result
    ok(`${slug}: a stop gives the model so far`, r.stopped === 'user' && r.learned > 0 && (r.learned < once.learned || frames < 3) && typeof r.save() === 'object', `${r.stopped} ${r.learned}`)
  }
  const model = await modelOf('linear-regression'), half = await walk(runStream(model, await openFile(file, { survey: seen, wish: { target: 'y' }, pieceBytes: 60000 }), { way: 'batch' }), 2)
  const other = await openFile(new Blob([people(20000)]), { wish: { target: 'y' }, pieceBytes: 60000 })
  ok('what was kept does not go on with another file', await walk(runStream(model, other, { resume: half.paused })).then(() => false, (e) => /other data/.test(e.message)))
})

// Files that answer slowly, change or go away, and a visitor who stops in the middle.
await part('source', async () => {
  const text = new TextEncoder().encode(people(30000)), model = await modelOf('linear-regression'), wish = { target: 'y', missing: 'drop' }
  // like a File whose disk does what we want; wait and fail look at the number of the read
  const disk = ({ wait = () => 0, fail = () => false } = {}) => { let reads = 0; return { size: text.length, name: 'disk.csv', lastModified: 1, slice: (a, b) => ({ arrayBuffer: async () => { const k = reads++, ms = wait(k); if (ms) await new Promise((r) => setTimeout(r, ms)); if (fail(k)) throw new DOMException('gone', 'NotReadableError'); return text.slice(a, b).buffer } }), get reads() { return reads } } }
  const options = { way: 'batch', passes: 2 }, small = { wish, pieceBytes: 60000 }, good = await walk(runStream(model, await openFile(disk(), small), options)), same2 = (r) => JSON.stringify(r.save()) === JSON.stringify(good.save())
  ok('a slow disk gives the same model', same2(await walk(runStream(model, await openFile(disk({ wait: (k) => (k * 7) % 30 }), small), options))))
  const seen = await survey(disk())
  for (const at of [0, 1, 2]) ok(`a file that goes away at read ${at} of the survey`, await survey(disk({ fail: (k) => k >= at })).then(() => false, (e) => e.friendly && /choose it again/.test(e.message)))
  const now = (k) => k % 7 === 3 || k % 7 === 4, moody = disk({ fail: now })                       // a computer with too much to do: two reads in a row fail, then it goes on
  ok('a file that can\'t be read for a moment', diff({ ...await survey(moody), seconds: 0 }, { ...seen, seconds: 0 }) === null && moody.reads > 4, moody.reads)
  ok('… and the same model', same2(await walk(runStream(model, await openFile(disk({ fail: now }), small), options))))
  const stale = Object.assign(disk({ fail: (k) => k > 1 }), { again: async () => { opened++; return disk() } }); let opened = 0       // the date of the file moved after two reads: only opening it anew helps, and once is enough
  ok('a text in the store whose date has moved is opened anew', diff({ ...await survey(stale), seconds: 0 }, { ...seen, seconds: 0 }) === null && opened === 1, opened)
  const shaky = disk({ fail: (k) => k >= 20 }), source = await openFile(shaky, { ...small, survey: seen })
  const broken = await walk(runStream(model, source, options)).then(() => null, (e) => e)
  ok('a file that goes away in the training', broken?.friendly && /choose it again/.test(broken.message) && broken.paused?.keep, said(broken))
  if (broken?.paused) ok('… and what was learned goes on when it is there again', same2(await walk(runStream(model, await openFile(disk(), { ...small, survey: seen }), { resume: broken.paused }))))
  const longer = new Blob([text, '\n1,2,red,3,low,1']), changed = new Blob([text.slice(0, 500000), text.slice(500000).map((v) => (v === 10 || v === 13 ? 32 : v))])
  ok('a file of another size is another file', await openFile(longer, { ...small, survey: seen }).then(() => false, (e) => e.reason === 'OTHER'))
  const wrong = await openFile(changed, { ...small, survey: seen }).then((s) => walk(runStream(model, s, options))).then(() => null, (e) => e)
  ok('a file that was changed further down', wrong?.friendly, said(wrong))
  ok('the print tells a changed beginning', samePrint(await printOf(new Blob([text])), await printOf(new Blob([text.map((v, i) => (i === 900 ? 55 : v))]))) === 'other')
  const control = { stopped: false }, stop = survey(disk({ wait: () => 10 }), { control, chunk: 20000, onReport: (r) => { if (r.rows > 3000) control.stopped = true } })
  ok('a stop in the survey', await stop.then(() => false, (e) => e.code === 'stopped'))
  let open = null, held = 0
  const gate = { stopped: false, wait: async () => { if (++held === 3) await new Promise((r) => { open = r; setTimeout(r, 60) }) } }, rest = await survey(disk(), { control: gate, chunk: 50000 })
  ok('a survey that waits goes on', diff({ ...rest, seconds: 0 }, { ...seen, seconds: 0 }) === null && open)
  const long = text.length, memory = await openMade({ id: 'moons-large', rows: 200000, seed: 4 }), again = await openMade({ id: 'moons-large', rows: 200000, seed: 4 }), p = await memory.next({ pass: 0, part: 1 }), x = p.X.slice(0, 50), q = await again.next({ pass: 1, part: 1 })
  ok('made rows are the same each time', x.every((v, i) => v === q.X[i]) && long > 0)
})

// After a stop by the visitor the scores end within three seconds, whenever it comes: the server ends the process after five. A model that needs 0.4 ms for a row, on a clock of its own.
await part('stop', async () => {
  const table = (n) => ({ X: Float64Array.from({ length: n }, (_, i) => i % 97), y: Float64Array.from({ length: n }, (_, i) => i % 89), n, d: 1, classes: null, target: { name: 'y', kind: 'number' }, columns: [{ name: 'a', kind: 'number' }] })
  const small = table(20000), many = table(120000), real = performance.now
  let now = 0
  const timed = async (data, rows, pieces, when) => {
    let run = null, asked = 0, stopped = null, slowest = 0
    const stop = () => { stopped = now; run.stop() }
    const model = {
      slug: 'x', task: 'regression', needs: { y: 'number', rows: [1, 1e9], features: [1, 1] }, params: [], save: () => null, cost: () => ({ ops: 1, bytes: 1 }), * train() { for (let i = 0; i < 3; i++) if (yield { phase: 'a', step: i, of: 3, values: {} }) break; return 1 },
      ...(pieces && { stream: { passes: [1, 1], exact: false, begin: () => ({}), piece: () => ({ phase: 'a', values: {} }), end: () => 1, keep: () => ({}), back: () => ({}) } }),
      predict(_, X, n) { now += 0.4 * n; slowest = Math.max(slowest, 0.4 * n); if (++asked === when) stop(); return new Float64Array(n) },
    }
    run = runStream(model, rowsSource(data, { rows }), { seed: 1 })
    for await (const _ of run) if (when === 0 && stopped === null) stop()
    const r = await run.result
    return { after: stopped === null ? null : now - stopped, slowest, asked, test: r.scored.test, train: r.scored.train, why: r.stopped }
  }
  performance.now = () => now
  try {
    for (const [what, data, rows, pieces, moments] of [['in pieces', small, 4096, true, [0, 5, 20]], ['a sample', small, 4096, false, [0, 5, 20]], ['in pieces, all held-out rows', many, 65536, true, [0, 5, 85, 100]]]) {
      const all = await timed(data, rows, pieces, -1)
      ok(`${what}: without a stop every row is scored`, all.why === null && all.test > 0.19 * data.n && all.train > 0, JSON.stringify(all))
      for (const when of moments) {
        const r = await timed(data, rows, pieces, when), late = r.after - 3000
        ok(`${what}, a stop ${when ? `in part ${when} of the scores` : 'in the training'}: the scores end in time`, r.why === 'user' && late <= 2 * r.slowest && r.test > 0 && r.train > 0, JSON.stringify(r))
      }
    }
  } finally { performance.now = real }
})

// A table of any size that nobody writes down: one block of rows again and again. Shows how fast it is read and how much memory the whole run takes at most.
if (large) {
  const block = new TextEncoder().encode(`${people(120000, 9).split('\r\n').slice(1).join('\n')}\n`), head = new TextEncoder().encode('a,b,colour,y,kind,visits\n'), times = Math.ceil((large * 1e6) / block.length), size = head.length + times * block.length
  const read = (a, b) => { const out = new Uint8Array(b - a); for (let p = a; p < b;) { const inHead = p < head.length, from = inHead ? head : block, o = inHead ? p : (p - head.length) % block.length, k = Math.min(b - p, from.length - o); out.set(from.subarray(o, o + k), p - a); p += k } return out.buffer }
  const file = { size, name: 'large.csv', lastModified: 1, slice: (a, b) => ({ arrayBuffer: async () => read(a, Math.min(b, size)) }) }
  let most = 0
  const watch = () => { most = Math.max(most, process.memoryUsage().rss) }, timer = setInterval(watch, 100), mb = (v) => (v / 1e6).toFixed(0), base = process.memoryUsage().rss
  const s = await survey(file, { onReport: watch })
  console.log(`survey: ${mb(size)} MB, ${s.n.toLocaleString('en')} rows, ${s.seconds.toFixed(1)} s, ${(size / 1e6 / s.seconds).toFixed(0)} MB/s, ${Math.round(s.n / s.seconds).toLocaleString('en')} rows/s`)
  ok('every row is counted', s.n === times * 120000, s.n)
  for (const [slug, way, wish] of [['linear-regression', 'exact', { target: 'y', scale: 'standard' }], ['neural-network', null, { target: 'kind', scale: 'standard' }]]) {
    const model = await modelOf(slug), source = await openFile(file, { survey: s, wish }), t0 = performance.now(), first = runStream(model, source, { way, passes: 1, onReport: (r) => { watch(); if (r.piece >= r.pieces / 2) first.pause() } }), half = await walk(first), t1 = performance.now()
    const r = await walk(runStream(model, await openFile(file, { survey: s, wish }), { resume: JSON.parse(JSON.stringify(half.paused)), onReport: watch })), t2 = performance.now(), sec = (t2 - t0) / 1000, passes = r.stream.allScored ? 2 : 1
    console.log(`${slug}: ${source.info.parts} pieces, paused at piece ${half.paused.at[1]} after ${((t1 - t0) / 1000).toFixed(1)} s, ${sec.toFixed(1)} s in all with ${passes} passes, ${((passes * size) / 1e6 / sec).toFixed(0)} MB/s, ${Math.round((passes * s.n) / sec).toLocaleString('en')} rows/s, scores ${JSON.stringify(r.scores.test)} of ${r.scored.test.toLocaleString('en')} rows`)
    ok(`${slug}: all rows were learned`, Math.abs(r.learned + r.n.test - source.info.rows) < 0.01 * s.n, `${r.learned} + ${r.n.test} of ${source.info.rows}`)
  }
  clearInterval(timer)
  console.log(`memory: ${mb(base)} MB at the beginning, ${mb(most)} MB at most`)
  ok('not more than 300 MB on top', most - base < 300e6, mb(most - base))
}

console.log(red ? `\n${red} red of ${checks}` : `\nAll green, ${checks} checks`)
process.exitCode = red ? 1 : 0
