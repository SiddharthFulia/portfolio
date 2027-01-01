// Packed files, workbooks and the files of other programs (src/ml/data/files).
//
//   node scripts/ml/test-files.mjs                  --only=zip,xlsx,parquet,…     --seed=5 --many=200 for other damaged files
//   ML_PYTHON: a Python with pandas, openpyxl, pyarrow and numpy. It writes the files and says what it reads in them, value by value.
//   Without one only the files that are made here are read, and the test says so.
//
// Every file is read both ways: as a whole (readTable) and in pieces (survey, openFile). Both have to give what the same rows give as CSV.
import { gzipSync, deflateRawSync, crc32 } from 'node:zlib'
import { openFile, survey } from '../../src/ml/data/pieces.js'
import { cells, changeKind, prepare, readTable, withColumns } from '../../src/ml/data/import.js'
import { eachRow } from '../../src/ml/data/reading.js'
import { isMissing } from '../../src/ml/data/cells.js'
import { makeRng } from '../../src/ml/core/rng.js'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]
const only = option('only')?.split(','), MB = 1048576
let red = 0, checks = 0
const ok = (what, good, more = '') => { checks++; if (!good) { red++; console.log(`  RED  ${what}${more ? `\n         ${String(more).slice(0, 330)}` : ''}`) } return good }
async function part(name, work) {
  if (only && !only.includes(name)) return
  const t0 = performance.now(), c0 = checks, r0 = red
  await work()
  console.log(`${red > r0 ? 'RED ' : 'ok  '} ${name.padEnd(10)} ${String(checks - c0).padStart(6)} checks  ${((performance.now() - t0) / 1000).toFixed(1)} s`)
}

// ── comparing ──
function diff(a, b, at = '') {
  if (Object.is(a, b) || (a === 0 && b === 0)) return null
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    if (ArrayBuffer.isView(a) || Array.isArray(a)) {
      if (a.length !== b.length) return `${at}.length ${a.length} ≠ ${b.length}`
      for (let i = 0; i < a.length; i++) { const d = diff(a[i], b[i], `${at}[${i}]`); if (d) return d }
      return null
    }
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = diff(a[k], b[k], `${at}.${k}`); if (d) return d }
    return null
  }
  if (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-9 * Math.max(1e-3, Math.abs(a), Math.abs(b))) return null
  if (typeof a === 'string' && typeof b === 'string' && a && b && Number(a) === Number(b)) return null       // 1E-7 and 1e-7
  return `${at}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`
}
const own = (c) => { const { number, day, words, ...rest } = c; return rest }
const said = (e) => (e ? (e.friendly ? e.message : e.stack) : 'reads it')
const file = (content, name) => (content instanceof File && (!name || name === content.name) ? content : new File([content], name))
async function numbersOf(source) {
  const X = [], y = []
  for (let p = 0; p < source.info.parts; p++) { const r = await source.next({ pass: 0, part: p }); for (const v of r.X.subarray(0, r.n * source.info.d)) X.push(v); if (r.y) for (const v of r.y.subarray(0, r.n)) y.push(v) }
  return { X, y }
}

/** A file both ways. like: the CSV that holds the same. check(table): more. → the table */
async function good(what, content, { name = 'table.csv.gz', like = null, check = null, notes = null, asked = {} } = {}) {
  const f = file(content, name)
  let t, s
  try { t = await readTable(f, asked) } catch (e) { ok(what, false, said(e)); return null }
  try { s = await survey(f, { asked }) } catch (e) { ok(`${what}, in pieces`, false, said(e)); return t }
  const same = diff(t.n, s.n, 'n') ?? diff(t.columns, s.columns.map(own), 'columns') ?? diff(t.notes, s.notes, 'notes')
  ok(`${what}: both ways the same`, !same, same)
  if (like !== null) {
    const u = await readTable(like, { separator: asked.separator, decimal: asked.decimal, header: asked.header }), d = diff(u.n, t.n, 'n') ?? diff(u.columns, t.columns, 'columns') ?? diff(Array.from(u.values), Array.from(t.values), 'values') ?? (notes ? null : diff(u.notes, t.notes, 'notes'))
    ok(`${what}: as the CSV`, !d, d)
  }
  if (notes) ok(`${what}: notes`, notes.every((w) => t.notes.some((n) => w.test(n))), t.notes.join(' | '))
  if (check) { let yes = false, more = ''; try { yes = await check(t) } catch (e) { more = e.stack } ok(what, yes, more || `${t.columns.map((c) => `${c.name} ${c.kind}`).join(', ')} | ${t.n} × ${t.d} | ${t.notes.join(' | ')} | ${JSON.stringify(cells(t, 0, 3))}`) }
  if (t.columns.some((c) => c.use)) {                                            // and the numbers that a model gets
    let p, q, ep, eq
    const wish = { target: null, missing: 'mean' }
    try { p = prepare(t, wish) } catch (e) { ep = e }
    try { q = await openFile(f, { survey: s, wish }) } catch (e) { eq = e }
    if (ep || eq) ok(`${what}: to learn from`, ep?.message === eq?.message, `${said(ep)} | ${said(eq)}`)
    else { const d = diff(Array.from(p.data.X), (await numbersOf(q)).X, 'X'); ok(`${what}: to learn from`, !d, d) }
  }
  return t
}
/** A file that both ways refuse with a sentence. */
async function bad(what, content, word, { name = 'table.csv.gz', asked = {} } = {}) {
  const f = file(content, name), refused = (e) => e?.friendly === true && word.test(e.message) && /^[A-Z“"].*[.?!]$/s.test(e.message)
  let a, b
  try { const t = await readTable(f, asked); a = `read as ${t.n} × ${t.d}` } catch (e) { a = e }
  try { const t = await survey(f, { asked }); b = `read as ${t.n} × ${t.columns.length}` } catch (e) { b = e }
  ok(what, refused(a), a?.stack ?? a); ok(`${what}, in pieces`, refused(b), b?.stack ?? b)
}

// ── a zip, written by hand so that it can be odd ──
const le = (n, ...v) => { const b = Buffer.alloc(n * v.length); v.forEach((x, i) => (n === 2 ? b.writeUInt16LE(x, i * 2) : b.writeUInt32LE(x >>> 0, i * 4))); return b }
function zip(files, { comment = '', before = '', way = 8, flags = 0x800, sum = 0 } = {}) {
  const parts = [Buffer.from(before)], list = []
  let at = parts[0].length
  for (const [name, content, how = way] of files) {
    const raw = Buffer.from(content), body = how === 8 ? deflateRawSync(raw) : raw, n = Buffer.from(name), head = Buffer.concat([le(2, 20, flags, how, 0, 0), le(4, crc32(raw) + sum, body.length, raw.length), le(2, n.length, 0)])
    parts.push(le(4, 0x04034b50), head, n, body)
    list.push(le(4, 0x02014b50), le(2, 20), head, le(2, 0, 0, 0), le(4, 0, at - parts[0].length), n)
    at += 4 + head.length + n.length + body.length
  }
  const dir = Buffer.concat(list)
  return Buffer.concat([...parts, dir, le(4, 0x06054b50), le(2, 0, 0, files.length, files.length), le(4, dir.length, at - parts[0].length), le(2, comment.length), Buffer.from(comment)])
}

/** Every cell of both, as texts: the same letters, or the same number to the last bit. Of a long whole number every digit counts: two of them can be the same as numbers here. */
async function cellsOf(f, asked) { const rows = []; await eachRow(f, (cells) => rows.push(cells), { name: f.name, ...asked }); return rows }
function unlike(a, b) {
  if (a.length !== b.length) return `${a.length} rows ≠ ${b.length}`
  for (let i = 0; i < a.length; i++) for (let j = 0; j < Math.max(a[i].length, b[i].length); j++) {
    const v = a[i][j] ?? '', w = b[i][j] ?? ''
    if (v !== w && !(isMissing(v) && isMissing(w)) && !(v !== '' && w !== '' && Number(v) === Number(w) && !(/^-?\d{16,}$/.test(w) && /^-?\d+$/.test(v)))) return `row ${i + 1}, cell ${j + 1}: ${JSON.stringify(v)} ≠ ${JSON.stringify(w)}`
  }
  return null
}
/** Files that Python wrote, against what Python reads in them. */
function python(kind, cases) {
  return part(kind, async () => {
    const box = mkdtempSync(path.join(tmpdir(), 'ml-files-')), lines = execFileSync(process.env.ML_PYTHON, ['-I', path.join(path.dirname(fileURLToPath(import.meta.url)), 'data/files.py'), box, kind], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split(/\r?\n/).map((l) => JSON.parse(l))
    try {
      for (const { what, file: name, like, notes, refused, asked } of lines) {
        const f = file(readFileSync(path.join(box, name)), name)
        if (refused) { await bad(what, f, new RegExp(refused), { asked }); continue }
        const text = readFileSync(path.join(box, like), 'utf8')
        await good(what, f, { like: text, notes: notes?.map((n) => new RegExp(n)) ?? null, asked })
        let d
        try { d = unlike(await cellsOf(f, asked), await cellsOf(new File([text], 'like.csv'), { separator: ',', decimal: '.', header: asked.header })) } catch (e) { d = said(e) }
        ok(`${what}: every cell`, !d, d)
      }
      await cases?.(box)
    } finally { rmSync(box, { recursive: true }) }
  })
}

const people = 'name,age,city,member\nAda,31,Pune,yes\nBen,44,Oslo,no\nCleo,27,Pune,yes\nDan,,Oslo,no\n'
const rows = (n, seed = 1) => { const r = makeRng(seed), out = ['id,size,kind,day,price']; for (let i = 0; i < n; i++) out.push(`${i},${(r.next() * 100).toFixed(3)},${['red', 'green', 'blue, dark'][r.int(3)].replace(/^(.*,.*)$/, '"$1"')},2021-${String(1 + r.int(12)).padStart(2, '0')}-${String(1 + r.int(28)).padStart(2, '0')},${r.int(9) ? Math.round(r.next() * 1e6) / 100 : ''}`); return `${out.join('\n')}\n` }
const table = rows(3000)
const objects = people.trim().split('\n').slice(1).map((l) => l.split(',')).map(([name, age, city, member]) => ({ name, age: age ? Number(age) : null, city, member })), peopleJson = JSON.stringify(objects), peopleLines = objects.map((o) => JSON.stringify(o)).join('\n')

const objects1 = Array.from({ length: 12000 }, (_, i) => `{"number":${i},"size":${i / 7},"kind":"${['red', 'green', 'blue, dark'][i % 3]}","at":{"x":${i % 90},"y":null}}`).join(',')
await part('gzip', async () => {
  await good('gzip', gzipSync(people), { like: people })
  await good('gzip, a larger one', gzipSync(table), { like: table })
  await good('gzip with another name', gzipSync(people), { like: people, name: 'people.csv' })
  await good('gzip in two parts', Buffer.concat([gzipSync(table.slice(0, 70000)), gzipSync(table.slice(70000))]), { like: table })
  await good('gzip in many parts', Buffer.concat(Array.from({ length: Math.ceil(table.length / 1000) }, (_, i) => gzipSync(table.slice(i * 1000, i * 1000 + 1000)))), { like: table })
  await good('gzip in UTF-16', gzipSync(Buffer.from(`\ufeff${people}`, 'utf16le')), { like: people })
  await good('gzip with a mark for the letters', gzipSync(Buffer.from(`\ufeff${people}`)), { like: people })
  await good('gzip in Windows-1252', gzipSync(Buffer.from('ä,b\nß,1\nö,2\nß,4\n', 'latin1')), { like: 'ä,b\nß,1\nö,2\nß,4\n', notes: [/Windows-1252/] })
  await good('gzip twice', gzipSync(gzipSync(people)), { like: people, name: 'a.csv.gz.gz' })
  await good('gzip read another way', gzipSync('a;b\n1,5;x\n2,5;y\n3;x\n'), { like: 'a;b\n1,5;x\n2,5;y\n3;x\n', asked: { separator: ';', decimal: ',' } })
  await good('JSON in gzip', gzipSync(peopleJson), { name: 'a.json.gz', like: people })
  await good('JSON lines in gzip, known by their first letter', gzipSync(peopleLines), { name: 'a.gz', like: people })
  await good('a text in gzip that begins like JSON', gzipSync('[a],[b]\n1,2\n3,4\n'), { like: '[a],[b]\n1,2\n3,4\n' })
  await bad('nothing in gzip', gzipSync(''), /nothing in here/)
  await bad('five times gzip', gzipSync(gzipSync(gzipSync(gzipSync(gzipSync(people))))), /several times/)
  await bad('a gzip that was cut off', gzipSync(table).subarray(0, 20000), /damaged or not complete/)
  await bad('the last bytes of a gzip are gone', gzipSync(table).subarray(0, -3), /damaged or not complete/)
  const turned = Buffer.from(gzipSync(table)); turned[30000] ^= 4
  await bad('a gzip with a wrong bit', turned, /damaged or not complete|never closed/)
  const two = Buffer.concat([gzipSync(table), gzipSync(people)]); two[two.length - 8] ^= 1
  await bad('a wrong sum in the second part', two, /damaged or not complete/)
  await bad('a picture in gzip', gzipSync(Buffer.from([0x89, 0x50, 0x4e, 0x47, ...Array.from({ length: 99 }, (_, i) => i)])), /picture/)
  const tar = Buffer.alloc(1536); tar.write('table.csv'); tar.write('ustar', 257); tar.write(people, 512)
  await bad('a tar in gzip', gzipSync(tar), /tar archive/, { name: 'a.tar.gz' })
  // 1,000 times smaller than what comes out: zeros are no text, and lines of text stop at 512 MB
  await bad('many zeros', gzipSync(Buffer.alloc(300 * MB)), /holds no text/)
  const t0 = performance.now(), line = Buffer.from('1,2\n'.repeat(MB / 4)), one = gzipSync(line)
  await bad('a small file that gets huge', Buffer.concat(Array.from({ length: 3000 }, () => one)), /a hundred times as large|more than 50 MB/)
  ok('and that is soon said', performance.now() - t0 < 60000, `${Math.round(performance.now() - t0)} ms`)
})

await part('byhand', async () => {                                               // browsers without DecompressionStream
  const box = globalThis.DecompressionStream
  globalThis.DecompressionStream = undefined
  await good('gzip by hand', gzipSync(table), { like: table })
  await good('gzip in parts by hand', Buffer.concat([gzipSync(table.slice(0, 70000)), gzipSync(table.slice(70000))]), { like: table })
  await good('zip by hand', zip([['a.csv', table]]), { like: table, name: 'a.zip' })
  await bad('cut off, by hand', gzipSync(table).subarray(0, 20000), /damaged or not complete/)
  const wrong = gzipSync(table); wrong[wrong.length - 7] ^= 16
  await bad('a wrong sum by hand', wrong, /damaged or not complete/)
  globalThis.DecompressionStream = box
})

await part('zip', async () => {
  const at = { name: 'data.zip' }
  await good('zip', zip([['people.csv', people]]), { ...at, like: people })
  await good('zip, not made smaller', zip([['people.csv', people]], { way: 0 }), { ...at, like: people })
  await good('zip with folders and what a Mac adds', zip([['data/', ''], ['data/people.csv', people], ['__MACOSX/data/._people.csv', 'xx'], ['data/.DS_Store', 'yy']]), { ...at, like: people })
  await good('zip with words behind it', zip([['people.csv', people]], { comment: 'made by PK\u0005\u0006 me' }), { ...at, like: people })
  await good('zip with something before it', Buffer.concat([Buffer.from('PK\u0003\u0004'), zip([['people.csv', people]], { before: 'x'.repeat(99) })]), { ...at, like: people })
  await good('zip with words and pictures beside the table', zip([['README.md', '# hello'], ['a.png', 'x'], ['people.csv', people]]), { ...at, like: people })
  await good('a table without an ending', zip([['people', people], ['a.pdf', 'x']]), { ...at, like: people })
  await good('tables in a zip: the one to learn from', zip([['gender_submission.csv', 'a,b\n1,2\n2,3\n'.repeat(900)], ['test.csv', table], ['train.csv', people]]), { ...at, like: people, notes: [/3 tables in this file. This is "train.csv"/], check: (t) => t.tables.length === 3 && t.part === 'train.csv' })
  await good('another one of them', zip([['test.csv', table], ['train.csv', people]]), { ...at, like: table, notes: [/This is "test.csv"/], asked: { part: 'test.csv' }, check: (t) => t.part === 'test.csv' })
  await good('a part that is not there', zip([['test.csv', table], ['train.csv', people]]), { ...at, like: people, notes: [/train/], asked: { part: 'other.csv' } })
  await good('zip in a zip', zip([['in.zip', zip([['x.csv', 'a,b\n1,2\n'], ['y.csv', people]])], ['z.csv', 'a,b\n1,2\n2,3\n']]), { ...at, like: 'a,b\n1,2\n2,3\n' })
  await good('gzip in a zip', zip([['people.csv.gz', gzipSync(people)]]), { ...at, like: people })
  await good('JSON in a zip', zip([['people.json', peopleJson]]), { ...at, like: people })
  await good('JSON in a zip, not made smaller', zip([['people.json', peopleJson]], { way: 0 }), { ...at, like: people })
  await good('a table of a JSON in a zip', zip([['a.csv', 'a\n1\n2\n'], ['in.json', '{"x":[{"a":1},{"a":2},{"a":3}],"y":[{"b":4},{"b":5}]}']]), { ...at, like: 'b\n4\n5\n', notes: [/3 tables in this file. This is "in.json › y"/], asked: { part: 'in.json › y' }, check: (t) => t.tables.length === 3 })
  await good('names in other letters', zip([['таблица.csv', people], ['ä.csv', 'a,b\n1,2\n']]), { ...at, like: people, notes: [/таблица/], check: (t) => t.part === 'таблица.csv' })
  await bad('zip with a password', zip([['people.csv', people]], { flags: 0x801 }), /password/, at)
  await bad('zip packed in another way', zip([['people.csv', people, 14]]), /can't be read here/, at)
  await bad('zip without a table', zip([['a.png', 'x'], ['b.pdf', 'y']]), /no table in this zip/, at)
  await bad('an empty zip', zip([]), /empty/, at)
  await bad('a zip that was cut off', zip([['people.csv', table]]).subarray(0, 5000), /damaged or not complete/, at)
  await bad('a zip with a wrong sum', zip([['people.csv', table]], { sum: 1 }), /damaged or not complete/, at)
  await bad('a document of Word', zip([['[Content_Types].xml', '<a/>'], ['word/document.xml', '<a/>']]), /Word/, at)
  await bad('a table of LibreOffice', zip([['mimetype', 'application/vnd.oasis.opendocument.spreadsheet'], ['content.xml', '<a/>']]), /LibreOffice/, at)
})

// ── a workbook, written by hand as other programs write it ──
const book = (sheet, { strings = '', styles = '', x = '', more = [], rels = '', names = '<sheet name="One" sheetId="1" r:id="rId1"/>', kind = 'spreadsheetml.sheet.main', main = 'xl/workbook.xml' } = {}) => {
  const tag = (s) => (x ? s.replace(/<(\/?)(?=[a-z])/gi, `<$1${x}:`) : s), head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', to = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', folder = main.slice(0, main.lastIndexOf('/') + 1)
  return zip([
    ['[Content_Types].xml', `${head}<Types><Override PartName="/${main}" ContentType="application/vnd.openxmlformats-officedocument.${kind}+xml"/></Types>`], ['_rels/.rels', `${head}<Relationships><Relationship Id="a" Type="${to}/officeDocument" Target="/${main}"/></Relationships>`],
    [main, head + tag(`<workbook xmlns:r="${to}"><sheets>${names}</sheets></workbook>`)],
    [main.replace(/([^/]+)$/, '_rels/$1.rels'), `${head}<Relationships><Relationship Target='/${folder}worksheets/sheet1.xml' Type='${to}/worksheet' Id='rId1'/><Relationship Id="rId8" Type="${to}/styles" Target="styles.xml"/><Relationship Id="rId9" Type="${to}/sharedStrings" Target="./sharedStrings.xml"/>${rels}</Relationships>`],
    [`${folder}worksheets/sheet1.xml`, Buffer.isBuffer(sheet) ? sheet : head + tag(`<worksheet><dimension ref="A1:XFD1048576"/>${sheet}</worksheet>`)], [`${folder}styles.xml`, head + tag(`<styleSheet>${styles}</styleSheet>`)], [`${folder}sharedStrings.xml`, head + tag(`<sst>${strings}</sst>`)], ...more])
}
await part('workbook', async () => {
  const at = { name: 'book.xlsx' }, v = (x) => `<c><v>${x}</v></c>`, t = (x, a = '') => `<c t="inlineStr"${a}><is><t>${x}</t></is></c>`, row = (...c) => `<row>${c.join('')}</row>`, simple = `<sheetData>${row(t('a'), t('b'))}${row(v(1), v(2.5))}${row(v(3), v(-4))}</sheetData>`, like = 'a,b\n1,2.5\n3,-4\n'
  await good('cells and rows without places', book(simple), { ...at, like })
  await good('tags with letters before their names', book(`<sheetData>${row('<c t="s"><v>0</v></c>', '<c t="s"><v> 1 </v></c>')}${row(v(1), v(2.5))}${row(v(3), v(-4))}</sheetData>`, { x: 'x', strings: '<si><t>a</t></si><si><r><rPr><b/></rPr><t>b</t></r></si>' }), { ...at, like })
  await good('the workbook lies in another folder', book(simple, { main: 'office/book/wb.xml' }), { ...at, like })
  await good('a workbook with macros', book(simple, { kind: 'x' }), { name: 'book.xlsm', like })
  await good('Japanese with how it is spoken, escapes, line ends, an empty text', book(`<sheetData>${row('<c t="s"><v>0</v></c>', t('b'))}${row('<c t="s"><v>1</v></c>', v(2))}${row('<c t="s"><v>2</v></c>', v(3))}${row('<c t="s"><v>3</v></c>', v(4))}</sheetData>`, { strings: '<si><t>東京</t><rPh sb="0" eb="2"><t>トウキョウ</t></rPh><phoneticPr fontId="1"/></si><si><t xml:space="preserve"> x_x005F_x0041_&#x41;&#66;&amp;amp; </t></si><si><t/></si><si><r><t>p,</t></r><r><t>"q"\r\nz</t></r></si>' }), { ...at, like: '東京,b\nx_x0041_AB&amp;,2\n,3\n"p,""q""\nz",4\n' })
  await good('cells in any order of their letters, and one twice', book(`<sheetData><row r="2"><c s='0' r='B2' t='inlineStr'><is><t>a</t></is></c><c r="D2" t="str"><f>"b"</f><v>b</v></c></row><row spans="1:2" r="4"><c r="B4"><v>1</v></c><c r="B4"><v>9</v></c><c r="D4" cm="1" t="n"><v>2</v></c><extLst><ext/></extLst></row><row r="5"/><row r="6"><c r="C6"/><c r="D6" t="b"><v>1</v></c></row></sheetData>`), { ...at, like: 'a,,b\n1,,2\n,,true\n' , notes: [/^2 rows without any value are left out/] })
  await good('a date as text, as ISO 8601 has it', book(`<sheetData>${row(t('d'), t('x'))}${row('<c t="d"><v>2021-03-04T05:06:07.000Z</v></c>', v(1))}${row('<c t="d"><v>2022-03-04</v></c>', v(2))}</sheetData>`), { ...at, like: 'd,x\n2021-03-04 05:06:07,1\n2022-03-04,2\n' })
  await good('a date that is none for Excel', book(`<sheetData>${row(t('d'), t('x'))}${row('<c s="1"><v>44197</v></c>', v(1))}${row('<c s="1"><v>-5</v></c>', v(2))}${row('<c s="7"><v>60</v></c>', v(2))}</sheetData>`, { styles: '<cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14" xfId="0"/></cellXfs>' }), { ...at, like: 'd,x\n2021-01-01,1\n-5,2\n60,2\n' })
  await good('numbers as they are written', book(`<sheetData>${row(t('n'), t('x'))}${['0.1', '-0', '1E-7', '1.7976931348623157E+308', '12345678901234567', '0.30000000000000004', '+5'].map((n) => row(v(n), v(1))).join('')}</sheetData>`), { ...at, like: 'n,x\n0.1,1\n0,1\n1e-7,1\n1.7976931348623157e308,1\n12345678901234567,1\n0.30000000000000004,1\n5,1\n' })
  await good('the first row is no head', book(`<sheetData>${row(t('p'), v(1))}${row(t('q'), v(2))}</sheetData>`), { ...at, asked: { header: false }, like: 'p,1\nq,2\n' })
  await good('a comment and a sheet without an end of its rows', book(`<!-- <c> --><sheetData><!-- > -->${row(t('a'), t('b'))}<row>${v(1)}${v(2)}</row></sheetData><!--`), { ...at, like: 'a,b\n1,2\n' })
  await good('the first text of all is empty', book(`<sheetData>${row(t('a'), t('b'))}${row('<c t="s"><v>0</v></c>', v(1))}${row('<c t="s"><v>1</v></c>', v(2))}</sheetData>`, { strings: '<si><t></t></si><si><t>x</t></si>' }), { ...at, like: 'a,b\n,1\nx,2\n' })
  await bad('text in UTF-16', book(Buffer.from('\ufeff<worksheet><sheetData/></worksheet>', 'utf16le')), /unusual way/, at)
  await bad('a text that is not there', book(`<sheetData>${row(t('a'), t('b'))}${row('<c t="s"><v>7</v></c>', v(1))}</sheetData>`), /damaged or not complete/, at)
  await bad('the sheet ends in the middle', book(`<sheetData>${row(t('a'), t('b'))}${row(v(1), v(2))}<row><c><v>1`), /damaged or not complete/, at)
  await bad('no sheet at all', book(simple, { names: '' }), /no sheet with cells/, at)
  await bad('a sheet without cells', book('<sheetData/>'), /nothing in this workbook/, at)
  await bad('a column far out', book('<sheetData><row r="1"><c r="A1"><v>1</v></c><c r="ZZZZ1"><v>1</v></c></row></sheetData>'), /damaged|1,000 columns/, at)
  await bad('a binary workbook', zip([['[Content_Types].xml', '<a/>'], ['xl/workbook.bin', 'x']]), /binary Excel file/, { name: 'a.xlsb' })
  await bad('a presentation', book(simple, { kind: 'presentationml.presentation.main', main: 'ppt/p.xml' }), /Word or PowerPoint/, at)
  await good('a workbook in a zip, beside a table', zip([['notes.txt', 'x'], ['in/book.xlsx', book(simple, { names: '<sheet name="One" sheetId="1" r:id="rId1"/><sheet name="Two" sheetId="2" r:id="rId2"/>', rels: '<Relationship Id="rId2" Type="x/worksheet" Target="worksheets/two.xml"/>', more: [['xl/worksheets/two.xml', `<worksheet>${simple}</worksheet>`]] })]]), { name: 'a.zip', like, asked: { part: 'in/book.xlsx › Two' }, notes: [/3 tables in this file. This is "in\/book.xlsx › Two"/], check: (t) => t.part === 'in/book.xlsx › Two' && t.tables.length === 3 && t.format === 'xlsx' })
  const many = `<sheetData>${row(t('name'), t('x'))}${Array.from({ length: 30000 }, (_, i) => row(`<c t="s"><v>${(i * 7919) % 30000}</v></c>`, v(i / 8))).join('')}</sheetData>`, strings = Array.from({ length: 30000 }, (_, i) => `<si><t>word ${i} ${'é'.repeat(i % 40)}</t></si>`).join('')
  await good('many texts in any order', book(many, { strings }), { ...at, like: `name,x\n${Array.from({ length: 30000 }, (_, i) => { const k = (i * 7919) % 30000; return `word ${k} ${'é'.repeat(k % 40)},${i / 8}` }).join('\n')}\n` })
})

await part('forms', async () => {                                                // JSON in every form that holds a table
  const at = { name: 'a.json' }, j = (v) => JSON.stringify(v), ab = 'a,b\n1,x\n2,y\n3,x\n'
  for (const [what, text, more] of [
    ['a list of objects', '[{"a":1,"b":"x"},{"a":2,"b":"y"},{"a":3,"b":"x"}]'], ['with room everywhere', ' \n[ { "a" : 1 , "b" : "x" } ,\r\n\t{ "a" : 2 , "b" : "y" } , { "b" : "x" , "a" : 3 } ] \n\n'],
    ['a list of lists with names', '[["a","b"],[1,"x"],[2,"y"],[3,"x"]]'], ['one object in each line', '{"a":1,"b":"x"}\n{"a":2,"b":"y"}\n\n{"a":3,"b":"x"}'], ['objects behind each other', '{"a":1,"b":"x"}{"a":2,\n"b":"y"} {"a":3,"b":"x"}'],
    ['one list in each line', '["a","b"]\n[1,"x"]\n[2,"y"]\n[3,"x"]\n'], ['columns as lists', '{"a":[1,2,3],"b":["x","y","x"]}'], ['columns as objects', '{"a":{"0":1,"1":2,"2":3},"b":{"0":"x","1":"y","2":"x"}}'], ['names and data apart', '{"columns":["a","b"],"index":[7,8,9],"data":[[1,"x"],[2,"y"],[3,"x"]]}'],
    ['the table one level down', '{"data":[{"a":1,"b":"x"},{"a":2,"b":"y"},{"a":3,"b":"x"}]}'], ['and three', '{"ok":true,"r":{"n":3,"in":{"at":"now","list":[{"a":1,"b":"x"},{"a":2,"b":"y"},{"a":3,"b":"x"}],"none":[]}}}'], ['columns beside other things', '{"title":"t","year":2020,"a":[1,2,3],"b":["x","y","x"],"tags":["q"]}'],
    ['numbers as text', '[{"a":"1","b":"x"},{"a":" 2 ","b":"y "},{"a":"3","b":"x"}]'], ['a comma too many', '[{"a":1,"b":"x"},{"a":2,"b":"y"},{"a":3,"b":"x"},]'], ['a mark at the beginning', '\ufeff[{"a":1,"b":"x"},{"a":2,"b":"y"},{"a":3,"b":"x"}]'],
    ['brackets and quotes in the names and texts', '{"a]}\\"[{":[{"a":1,"b":"x"},{"a":2,"b":"y"},{"a":3,"b":"x"}]}'],
  ]) await good(what, text, { ...at, like: ab, ...more })
  await good('known by its first letter', peopleJson, { name: 'people.txt', like: people })
  await good('objects by their names', '{"ann":{"age":31,"town":"Pune"},"bob":{"age":44,"town":"Oslo"},"cleo":{"town":"Pune","age":27,"key":5}}', { ...at, like: 'key of the row,age,town,key\nann,31,Pune,\nbob,44,Oslo,\ncleo,27,Pune,5\n' })
  await good('objects by their numbers', j(Object.fromEntries(Array.from({ length: 3000 }, (_, i) => [`n${i}`, { v: i / 4, w: i % 3 }]))), { ...at, like: `key,v,w\n${Array.from({ length: 3000 }, (_, i) => `n${i},${i / 4},${i % 3}`).join('\n')}\n` })
  await good('objects that come later and go', '[{"a":null,"b":1},{"a":{"x":1,"y":{"z":"q"}},"b":2},{"a":{"x":2},"c":true},{"a":{},"b":4}]', { ...at, like: 'b,a.x,a.y.z,c\n1,,,\n2,1,q,\n,2,,true\n4,,,\n' })
  await good('deeper than five levels stays one text', '[{"a":{"b":{"c":{"d":{"e":{"f":{"g":1}}}}}}},{"a":{"b":{"c":{"d":{"e":{"f":{"g":2}}}}}}}]', { ...at, like: 'a.b.c.d.e.f\n"{""g"":1}"\n"{""g"":2}"\n' })
  await good('objects with more than 1,000 names in a cell stay one text', j([1, 2, 3].map((i) => ({ i, all: Object.fromEntries(Array.from({ length: 1500 }, (_, k) => [`k${k}`, i])) }))), { ...at, check: (t) => t.d === 2 && t.columns[1].name === 'all' && t.columns[1].example.startsWith('{"k0":') })
  await good('lists in lists beside classes', '{"data":[[1,2],[3,4],[5,6]],"target":[0,1,0]}', { ...at, like: 'target,data 1,data 2\n0,1,2\n1,3,4\n0,5,6\n' })
  await good('entries that are no rows', '[{"a":1,"b":2},null,7,{"a":3,"b":4}]', { ...at, like: 'a,b\n1,2\n3,4\n', notes: [/^2 entries of the list are not a row and are left out/] })
  await good('rows without anything', '[{"a":1,"b":2},{},{"a":null,"b":""},{"a":3,"b":4}]', { ...at, like: 'a,b\n1,2\n,\n,\n3,4\n' })
  await good('rows of different lengths', '[[1,2,3],[4],[5,6]]', { ...at, like: '1,2,3\n4,,\n5,6,\n', asked: { header: false }, notes: [/^Column|./].slice(1) })
  await good('a list of numbers', '[1,2.5,3]', { ...at, like: 'value\n1\n2.5\n3\n' })
  await good('a comma as the decimal sign in texts', '[{"a":"1,5"},{"a":"2,5"},{"a":"3,25"}]', { ...at, like: 'a\n"1,5"\n"2,5"\n"3,25"\n', asked: { decimal: ',' } })
  await good('long texts', j([1, 2, 3].map((i) => ({ i, text: `${i}é`.repeat(300000) }))), { ...at, check: (t) => t.n === 3 && t.columns[1].missing === 0 && t.columns[1].name === 'text' })
  await good('several tables: the largest, and the others by name', '{"small":[{"a":1}],"large":[{"b":1,"c":"some words"},{"b":2,"c":"more words"}],"in":{"deep":[{"d":1},{"d":2}]}}', { ...at, like: 'b,c\n1,some words\n2,more words\n', notes: [/3 tables in this file. This is "large"/], check: (t) => j(t.tables) === '["small","large","in.deep"]' && t.part === 'large' })
  await good('another one', '{"small":[{"a":1}],"large":[{"b":1,"c":"some words"},{"b":2,"c":"more words"}],"in":{"deep":[{"d":1},{"d":2}]}}', { ...at, like: 'd\n1\n2\n', notes: [/This is "in.deep"/], asked: { part: 'in.deep' } })
  await good('a name that stands for more in this language', '{"__proto__":[{"constructor":1,"__proto__":{"toString":2}},{"constructor":2,"__proto__":{"toString":3}}]}', { ...at, like: 'constructor,__proto__.toString\n1,2\n2,3\n' })
  const old = Buffer.from(`{"a":1,"x":${j('y'.repeat(70000))},"täble":[{"ä":1},{"ä":2}]}`, 'latin1')
  await good('names in Windows-1252 far behind', old, { ...at, like: 'ä\n1\n2\n', notes: [/Windows-1252/] })
  for (const [what, text, word, more] of [
    ['it ends in the middle', peopleJson.slice(0, 90), /it ends in the middle/], ['it ends in a text', peopleJson.slice(0, 12), /it ends in the middle/], ['an object ends in the middle', '{"data":[{"a":1},{"a":2}', /it ends in the middle/], ['a comma is missing', '[{"a":1}{"a":2}]', /mistake near letter 9/],
    ['a mistake in an entry', '[{"a":1},{"a":2},{"a":x}]', /mistake in entry 3/], ['a mistake in a line', '{"a":1}\n{"a":2}\n{"a":x}\n', /^Row 3/, { name: 'a.jsonl' }], ['the last line is cut', '{"a":1}\n{"a":2}\n{"a":', /^Row 3/, { name: 'a.jsonl' }], ['something behind it', '{"data":[{"a":1}]} x', /^Row 2/], ['something behind a list', '[{"a":1}] x', /^Row 2|follows after/],
    ['no table', '{"a":1,"b":"x"}', /holds no table/], ['one word', '"hello"', /JSON can't be read/], ['no rows', '{"data":[]}', /without rows/], ['nothing', '  \n ', /nothing in here/], ['only names', '{"columns":["a","b"],"data":[]}', /without rows/], ['the wrong bracket', '{"a":[1,2}', /mistake|middle/],
    ['too many columns', j([Object.fromEntries(Array.from({ length: 1001 }, (_, i) => [`c${i}`, i]))]), /more than 1,000 columns/], ['rows that are too long', j([Array.from({ length: 1001 }, (_, i) => i)]), /more than 1,000 columns/], ['columns with other rows', '{"a":{"0":1,"1":2},"b":{"0":1,"2":2}}', /different rows/], ['a picture with this name', Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]), /picture/],
  ]) await bad(what, text, word, { ...at, ...more })
  const one = j([{ a: 'x'.repeat(40 * MB) }])
  await bad('an entry that is too long', one, /longer than 16 million letters/, at)
})

await part('large', async () => {
  for (const [name, whole] of [['a.json', `[${Array.from({ length: 60 }, () => objects1).join(',')}]`], ['a.jsonl', Array.from({ length: 60 }, () => objects1.replaceAll('},{', '}\n{')).join('\n')], ['b.json', `{"about":{"n":1},"rows":[${Array.from({ length: 60 }, () => objects1).join(',')}]}`]]) for (const packed of [false, true]) {
    const f = file(packed ? gzipSync(whole, { level: 1 }) : whole, packed ? `${name}.gz` : name), n = 60 * 12000, what = `JSON of ${Math.round(whole.length / MB)} MB, ${f.name}`
    await readTable(f).then(() => ok(`${what} is refused as a whole`, packed), (e) => ok(`${what} is refused as a whole`, e.friendly && /50 MB/.test(e.message), said(e)))
    const t = await readTable(f, { large: true }), s = await survey(f)
    // small as it is packed, it is read to its end
    ok(`${what}: about so many rows`, packed ? t.whole && t.n === n : t.large && Math.abs(t.large.rows / n - 1) < 0.1 && !t.whole, JSON.stringify([t.large, t.more, t.n]))
    ok(`${what}, in pieces`, s.n === n && !diff(s.columns.map((c) => [c.name, c.kind]), t.columns.map((c) => [c.name, c.kind])), JSON.stringify([s.n, s.columns.map((c) => [c.name, c.kind])]))
  }
  const long = rows(40000), many = Buffer.from(long.slice(long.indexOf('\n') + 1)), times = Math.ceil((60 * MB) / many.length), big = Buffer.concat([Buffer.from('id,size,kind,day,price\n'), ...Array.from({ length: times }, () => many)]), n = times * 40000, packed = gzipSync(big)
  const close = (t, name) => ok(`${name}: about so many rows`, t.large && Math.abs(t.large.rows / n - 1) < 0.1 && t.large.about && !t.whole && t.n > 50000 && t.n < 200000, JSON.stringify([t.large, t.n, n, t.whole]))
  for (const [name, f] of [['a large file', file(big, 'a.csv')], ['a large one in gzip', file(packed, 'a.csv.gz')], ['a large one in a zip', file(zip([['a.csv', big]]), 'a.zip')]]) {
    await readTable(f).then(() => ok(`${name} is refused as a whole`, false), (e) => ok(`${name} is refused as a whole`, e.friendly && /50 MB/.test(e.message), said(e)))
    const t = await readTable(f, { large: true })
    close(t, name)
    const s = await survey(f)
    ok(`${name}, in pieces`, s.n === n, s.n)
    const u = await changeKind(t, 0, 'text')
    ok(`${name}, a column read in another way`, u.n === t.n && u.columns[0].kind === 'text' && u.large?.rows === t.large.rows)
  }
  const cut = `a\n${'1\n2\n'.repeat(600000)}`, c = await readTable(file(gzipSync(cut), 'a.csv.gz'), { large: true })
  ok('more rows than the most', c.more && !c.large && !c.whole && c.n === 1e6 && Math.abs(c.more.rows - 1.2e6) < 3e4, JSON.stringify([c.more, c.n]))
  const quoted = `a,b\n${Array.from({ length: 500000 }, (_, i) => `${i % 7},"two\nlines ${'x'.repeat(100)}"`).join('\n')}\n`, q = await readTable(file(quoted, 'q.csv'), { large: true })
  ok('the cut never falls into a cell with two lines', q.large && q.columns[1].missing === 0 && q.d === 2)
  const added = await withColumns(await readTable(file(gzipSync(people), 'a.csv.gz')), [{ name: 'guess', values: [1, 2, 3, 4] }])
  ok('the table with one more column', (await added.text()) === 'name,age,city,member,guess\nAda,31,Pune,yes,1\nBen,44,Oslo,no,2\nCleo,27,Pune,yes,3\nDan,,Oslo,no,4\n', await added.text())
  const stop = new AbortController()
  setTimeout(() => stop.abort(), 30)
  await readTable(file(packed, 'a.csv.gz'), { large: false, signal: stop.signal }).then(() => ok('it can be stopped', false), (e) => ok('it can be stopped', e.code === 'stopped', said(e)))
  const control = { stopped: false, wait: () => null }
  setTimeout(() => { control.stopped = true }, 30)
  await survey(file(packed, 'b.csv.gz'), { control }).then(() => ok('it can be stopped in pieces', false), (e) => ok('it can be stopped in pieces', e.code === 'stopped', said(e)))
})

// thousands of files with wrong bytes: a table or a sentence, never anything else
const rng = makeRng(Number(option('seed') ?? 1))
function spoil(content) {
  const b = Buffer.from(content)
  for (let i = 0; i < 1 + rng.int(4); i++) { const where = rng.next() < 0.5 ? rng.int(b.length) : rng.next() < 0.5 ? rng.int(Math.min(200, b.length)) : b.length - 1 - rng.int(Math.min(200, b.length)); b[where] = rng.next() < 0.5 ? rng.int(256) : b[rng.int(b.length)] }
  return rng.next() < 0.3 ? b.subarray(0, rng.int(b.length)) : b
}
async function survives(b, name, k) {
  for (const [way, read] of [['whole', () => readTable(file(b, name), { large: true })], ['in pieces', () => survey(file(b, name))]]) {
    const t0 = performance.now()
    try { await read(); checks++ } catch (e) { ok(`${name} ${k} ${way}`, e.friendly === true, e.stack) }
    if (performance.now() - t0 > 5000) ok(`${name} ${k} ${way} takes too long`, false, `${Math.round(performance.now() - t0)} ms`)
  }
}
await part('damaged', async () => {
  const j1 = JSON.stringify(objects, null, 1)
  const all = [[gzipSync(table), 'a.csv.gz'], [zip([['a.csv', table], ['b.csv', people]]), 'a.zip']]
  // the XML of a workbook: wrong inside, with a check sum that is right
  const xml = '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="inlineStr"><is><t>b&amp;</t></is></c></row><row r="2" hidden="1"><c r="A2" s="1"><v>44000.5</v></c><c r="B2"><f>A1</f><v>2.5</v></c></row><row r="3"><c r="A3" t="b"><v>1</v></c><c r="B3" t="e"><v>#N/A</v></c></row></sheetData><mergeCells><mergeCell ref="A1:B1"/></mergeCells></worksheet>'
  const made = [() => [book(spoil(xml), { strings: '<si><t>a</t></si>' }), 'sheet.xlsx'], () => [book(xml.slice(11, -12), { strings: spoil('<si><t>a</t></si><si><r><t>b</t></r><rPh><t>c</t></rPh></si>').toString('latin1') }), 'texts.xlsx'],
    () => [book(xml.slice(11, -12), { strings: '<si><t>a</t></si>', styles: spoil('<numFmts><numFmt numFmtId="170" formatCode="yy"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="170"/></cellXfs>').toString('latin1') }), 'styles.xlsx'],
    () => [book(xml.slice(11, -12), { strings: '<si><t>a</t></si>', names: spoil('<sheet name="One" sheetId="1" r:id="rId1"/>').toString('latin1') }), 'names.xlsx']]
  const jsons = [[j1, 'a.json'], [peopleLines, 'a.jsonl'], ['{"page":{"n":1},"data":[{"a":1,"b":{"c":"x"}},{"a":2,"b":null}],"more":[[1,2],[3,4]]}', 'b.json'], ['{"a":{"0":1,"1":2},"b":{"0":"x","1":"y"}}', 'c.json'], ['{"a":[1,2,3],"b":["x","y","z"]}', 'd.json'], ['{"columns":["a","b"],"data":[[1,2],[3,4]]}', 'e.json'], ['{"ann":{"a":1,"b":"x"},"bob":{"a":2,"b":"y"}}', 'f.json']]
  for (const [text, name] of jsons) for (let k = 0; k < 400; k++) await survives(spoil(text), name, k)
  for (const from of [...all.map(([content, name]) => () => [spoil(content), name]), ...made]) for (let k = 0; k < 400; k++) {
    const [b, name] = from()
    await survives(b, name, k)
  }
})

if (process.env.ML_PYTHON) {
  await python('xlsx')
  await python('json')
  await python('npy', async (box) => { for (const name of ['little-f8.npy', 'named.npy', 'words.npy', 'dates-ns.npy', 'cube-turned.npy', 'both.npz', 'parts.npz']) { const whole = readFileSync(path.join(box, name)); for (let k = 0; k < (Number(option('many')) || 20) * 3; k++) await survives(spoil(whole), name, k) } })
  await python('parquet', async (box) => {
    for (const name of ['none', 'lz4', 'plain2', 'delta2.0', 'length1.0', 'prefix2.0', 'split1.0', 'runs1.0', 'nested', 'int96']) { const whole = readFileSync(path.join(box, `${name}.parquet`)); for (let k = 0; k < (Number(option('many')) || 20); k++) await survives(spoil(whole), `${name}.parquet`, k) }
  })
} else console.log('LEFT OUT: the files that Python writes. Set ML_PYTHON to one with pandas, openpyxl, xlsxwriter and pyarrow.')

console.log(red ? `\n${red} RED of ${checks}` : `\nAll green, ${checks} checks`)
process.exit(red ? 1 : 0)
