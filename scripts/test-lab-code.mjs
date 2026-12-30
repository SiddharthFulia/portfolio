// The code the Lab gives away (src/data/labCode), checked without a browser.
//
//   node scripts/test-lab-code.mjs                 every demo
//   node scripts/test-lab-code.mjs marquee warp    only these
//   node scripts/test-lab-code.mjs --out <folder>  also writes the finished files to
//                                                  <folder>/<kit>/<demo>/<file>, to build
//                                                  them in a project of that framework
//
// It checks: the list in labKits.js and the folders name the same kits; every file
// a demo names is there and none is left over; a changed setting arrives in every
// kit; the plain and the typed version of a shared file are the same program; the
// code fits the panel and names no foreign address, key or path of this site.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { transform } from 'esbuild'
import { LAB_DEMOS } from '../src/data/labDemos.js'
import { KITS, LAB_KITS } from '../src/data/labKits.js'
import { compose, extensionOf, pathsOf } from '../src/data/labCode/fill.js'

const root = fileURLToPath(new URL('../src/data/labCode/', import.meta.url))
const args = process.argv.slice(2)
const out = args.includes('--out') ? path.resolve(args.splice(args.indexOf('--out'), 2)[1]) : null
const WIDEST = 160 // of a line, in characters
const HOSTS = /^(?:cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|www\.w3\.org)$/

const wrong = []
const fail = (where, what) => wrong.push(`${where}: ${what}`)
const read = (id) => (file) => readFileSync(path.join(root, id, file), 'utf8')
const filesIn = (id) => readdirSync(path.join(root, id), { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile()).map((e) => path.relative(path.join(root, id), path.join(e.parentPath, e.name)).replaceAll('\\', '/'))
const lean = async (text, loader) => // the program without spaces, comments and types
  (await transform(text, { loader, minifyWhitespace: true, minifySyntax: true, target: 'esnext' })).code

/** Something else than the value a setting has in the files. */
const other = (v) => (typeof v === 'number' ? v * 2 + 1 : typeof v === 'boolean' ? !v : Array.isArray(v) ? [...v].reverse().concat(v[0]) : /^#[\da-f]{6}$/i.test(v) ? '#123abc' : `${v}'s "other" <b>`)
/** Every mix of the choices that lead to other files. */
const mixes = (choices = {}) => Object.entries(choices).reduce((all, [name, list]) => all.flatMap((m) => list.map((v) => ({ ...m, [name]: v }))), [{}])

const here = readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
const asked = args.length ? args : here
for (const id of Object.keys(LAB_KITS)) {
  if (!here.includes(id)) fail(id, 'is in labKits.js, but has no folder in labCode')
  if (!LAB_DEMOS.some((d) => d.id === id)) fail(id, 'is in labKits.js, but no demo of the Lab')
}

let files = 0
for (const id of asked) {
  const { default: demo } = await import(pathToFileURL(path.join(root, id, 'demo.js')).href)
  const all = mixes(demo.choices)
  const kits = Object.keys(typeof demo.files === 'function' ? demo.files({ ...demo.values, ...all[0] }) : demo.files)
  if ([...kits].sort().join() !== [...(LAB_KITS[id] ?? [])].sort().join()) fail(id, `labKits.js says ${LAB_KITS[id]}, demo.js ${kits}`)
  if (!existsSync(path.join(root, id, 'index.js'))) fail(id, 'has no index.js')

  const used = new Set(['demo.js', 'index.js'])
  const reads = (file) => { used.add(file); return read(id)(file) }
  for (const kit of kits) {
    if (!KITS.some((k) => k.id === kit)) { fail(id, `${kit} is no kit`); continue }
    for (const mix of all) {
      const missing = pathsOf(demo, kit, mix).filter((f) => !existsSync(path.join(root, id, f)))
      if (missing.length) { fail(`${id}, ${kit}`, `no file ${missing}`); continue }
      const plain = compose(demo, reads, kit, mix)
      if (new Set(plain.map((f) => f.name)).size !== plain.length) fail(`${id}, ${kit}`, 'two files have the same name')
      for (const { name, text } of plain) {
        const where = `${id}, ${kit}, ${name}`
        files++
        if (/@include|\t| +$|\n\n\n/m.test(text)) fail(where, 'an open @include, a tab, spaces at the end of a line or two empty lines')
        const long = text.split('\n').findIndex((l) => l.length > WIDEST)
        if (long >= 0) fail(where, `line ${long + 1} has more than ${WIDEST} characters`)
        for (const [, host] of text.matchAll(/https?:\/\/([\w.-]+)/g)) if (!HOSTS.test(host)) fail(where, `names ${host}`)
        if (/siddharth|localhost|licen[cs]e|copyright/i.test(text)) fail(where, 'names this site, a local address or a licence')
        if (out) { const dir = path.join(out, kit, all.length > 1 ? `${id}-${Object.values(mix).join('-')}` : id); mkdirSync(dir, { recursive: true }); writeFileSync(path.join(dir, name), text) }
      }
      for (const [setting, value] of Object.entries(demo.values ?? {})) {
        if (demo.choices?.[setting] || demo.only?.[setting]?.(mix, kit) === false) continue
        const next = other(value)
        const changed = compose(demo, read(id), kit, { ...mix, [setting]: next })
        if (changed.every((f, i) => f.text === plain[i].text)) fail(`${id}, ${kit}${all.length > 1 ? `, ${Object.values(mix)}` : ''}`, `the setting ${setting} stands nowhere`)
      }
    }
  }
  for (const file of filesIn(id)) if (!used.has(file)) fail(id, `${file} belongs to nothing`)

  // a shared piece in JavaScript and in TypeScript: the same program without the types
  for (const file of filesIn(id).filter((f) => f.startsWith('core/') && extensionOf(f) === 'ts')) {
    const twin = file.replace(/\.ts$/, '.js')
    if (!existsSync(path.join(root, id, twin))) continue
    if (await lean(read(id)(file), 'ts') !== await lean(read(id)(twin), 'js')) fail(id, `${twin} and ${file} are not the same program`)
  }
}

for (const w of wrong) console.error(`✗ ${w}`)
console.log(wrong.length ? `${wrong.length} wrong` : `${asked.length} demos, ${files} files: all fine`)
process.exit(wrong.length ? 1 : 0)
