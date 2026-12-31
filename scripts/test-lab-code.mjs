// The code the Lab gives away (src/data/labCode), checked without a browser.
//
//   node scripts/test-lab-code.mjs                 every demo
//   node scripts/test-lab-code.mjs marquee warp    only these
//   node scripts/test-lab-code.mjs --out <folder>  also writes the finished files to
//                                                  <folder>/<kit>/<demo>/<file>, to build
//                                                  them in a project of that framework
//   … --out <folder> --changed                     the same with every setting changed
//
// It checks: the list in labKits.js and the folders name the same kits; every file
// a demo names is there and none is left over; a changed setting stands in every
// place of every kit where its default stood, and the files still compile with all
// settings changed; the plain and the typed version of a shared file are the same program; the
// code fits the panel and names no foreign address, key or path of this site; Tailwind
// classes mean the same in version 3 and 4.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { transform } from 'esbuild'
import { LAB_DEMOS } from '../src/data/labDemos.js'
import { KITS, LAB_KITS } from '../src/data/labKits.js'
import { compose, extensionOf, fill, pathsOf, sections } from '../src/data/labCode/fill.js'

const root = fileURLToPath(new URL('../src/data/labCode/', import.meta.url))
const args = process.argv.slice(2)
const out = args.includes('--out') ? path.resolve(args.splice(args.indexOf('--out'), 2)[1]) : null
const changedOut = args.includes('--changed') && args.splice(args.indexOf('--changed'), 1)
const WIDEST = 160 // of a line, in characters
const HOSTS = /^(?:cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|www\.w3\.org)$/

const wrong = []
const fail = (where, what) => wrong.push(`${where}: ${what}`)
const read = (id) => (file) => readFileSync(path.join(root, id, file), 'utf8')
const filesIn = (id) => readdirSync(path.join(root, id), { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile()).map((e) => path.relative(path.join(root, id), path.join(e.parentPath, e.name)).replaceAll('\\', '/'))
const lean = async (text, loader) => // the program without spaces, comments and types
  (await transform(text, { loader, minifyWhitespace: true, minifySyntax: true, target: 'esnext' })).code

// fill() by itself: [what, file type, default, chosen, before, after]
const FILLS = [
  ['a list of the same name comes first', 'jsx', { flicker: 4 }, { flicker: 7 },
    'const FLICKER = [1, 0.4, 1]\nexport const Sign = ({ flicker = 4 }) => flicker', 'const FLICKER = [1, 0.4, 1]\nexport const Sign = ({ flicker = 7 }) => flicker'],
  ['a list over several lines comes first', 'js', { flicker: 4 }, { flicker: 7 },
    'const FLICKER = [\n  1,\n  0.4,\n]\nconst set = { flicker: 4 }', 'const FLICKER = [\n  1,\n  0.4,\n]\nconst set = { flicker: 7 }'],
  ['another number of the same name comes first', 'js', { size: 14 }, { size: 20 }, 'const SIZE = 3\nstart({ size: 14 })', 'const SIZE = 3\nstart({ size: 20 })'],
  ['a word before the list', 'js', { colors: ['#fff', '#000'] }, { colors: ['#f00'] }, "const color = '#fff'\nconst colors = ['#fff', '#000']", "const color = '#fff'\nconst colors = ['#f00']"],
  ['a shared piece and its call', 'html', { stars: 900 }, { stars: 50 },
    '<script>\n  function start({ stars = 900 } = {}) {}\n  start({ stars: 900 })\n</script>', '<script>\n  function start({ stars = 50 } = {}) {}\n  start({ stars: 50 })\n</script>'],
  ['the class and the style of an Angular component', 'ts', { seconds: 30 }, { seconds: 45 },
    '@Component({\n  styles: `\n    .row { --seconds: 30s; }\n  `,\n})\nexport class Row {\n  readonly seconds = input(30)\n}', '@Component({\n  styles: `\n    .row { --seconds: 45s; }\n  `,\n})\nexport class Row {\n  readonly seconds = input(45)\n}'],
  ['the script and the style of a Vue component', 'vue', { seconds: 30 }, { seconds: 45 },
    '<script setup>\ndefineProps({ seconds: { type: Number, default: 30 } })\n</script>\n<style scoped>\n.row { --seconds: 30s; }\n</style>', '<script setup>\ndefineProps({ seconds: { type: Number, default: 45 } })\n</script>\n<style scoped>\n.row { --seconds: 45s; }\n</style>'],
  ['the value for reduced motion stays', 'css', { seconds: 30 }, { seconds: 45 }, '.row { --seconds: 30s; }\n@media (prefers-reduced-motion) { .row { --seconds: 0s; } }', '.row { --seconds: 45s; }\n@media (prefers-reduced-motion) { .row { --seconds: 0s; } }'],
  ['yes and no in Python', 'py', { largestFirst: false }, { largestFirst: true }, 'def heap(largest_first: bool = False):', 'def heap(largest_first: bool = True):'],
  ['a colour as a number', 'js', { color: '#22D3EE' }, { color: '#ff0000' }, 'const COLOR = 0x22d3ee', 'const COLOR = 0xff0000'],
  ['only another thing of that name', 'js', { flicker: 4 }, { flicker: 7 }, 'const FLICKER = [4]', null],
]
for (const [what, ext, values, chosen, before, after] of FILLS) {
  const { text, missed } = fill(before, ext, values, chosen)
  if (text !== (after ?? before) || (missed.length > 0) !== (after === null)) fail(`fill, ${what}`, `gives\n${text}`)
}

// compose(): the piece of the chosen effect, which includes one that all effects share
const PIECES = {
  'vue/Text.vue': '<style scoped>\n/* @include {effect}/Text.css */\n</style>\n',
  'wave/Text.css': '.a { --pace: 80ms; }\n/* @include core/end.css */\n',
  'bounce/Text.css': '.b { --pace: 80ms; }\n/* @include core/end.css */\n',
  'core/end.css': '.end { margin: 0; }\n',
}
for (const [effect, rule] of [['wave', '.a'], ['bounce', '.b']]) {
  const [{ text }] = compose({ values: { effect: 'wave', pace: 80 }, files: { vue: ['vue/Text.vue'] } }, (file) => PIECES[file], 'vue', { effect, pace: 50 })
  if (text !== `<style scoped>\n${rule} { --pace: 50ms; }\n.end { margin: 0; }\n</style>\n`) fail(`compose, the piece of ${effect}`, `gives\n${text}`)
}

const literal = (v) => (typeof v === 'string' ? `(['"])${v.replace(/[^\w ]/g, '\\$&')}\\1` : typeof v === 'boolean' ? (v ? '[Tt]rue' : '[Ff]alse') : Array.isArray(v) ? `\\[\\s*${literal(v[0])}` : `(?<![\\w.#-])${String(v).replace('.', '\\.')}(?:s|ms|px|deg|em|rem|%)?(?![\\w.])`)
/** The first line that still gives a setting its default. Looks wider than fill() does, so that it finds what fill() overlooks. */
function stale(text, name, was) {
  const snake = name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
  const names = [...new Set([name, snake, snake.toUpperCase(), snake.replaceAll('_', '-')])].join('|')
  // 'sine' | 'square' is a type and no value
  const find = new RegExp(`(?<![\\w$])(?:${names})(?![\\w$-])(?:type: \\w+,|[^\\n,;]){0,60}?(?<!\\| )${literal(was)}(?! \\|)`)
  return text.split('\n').find((line) => find.test(line))?.trim()
}

const LOADERS = { js: 'js', jsx: 'jsx', ts: 'ts', tsx: 'tsx', css: 'css' }
/** What is wrong with a file as code: every part in its own language. */
async function broken(text, ext) {
  for (const part of [...sections(text, ext), ...(LOADERS[ext] ? [{ lang: ext, text }] : [])]) {
    const loader = LOADERS[part.lang]
    if (!loader || (part.lang === ext && part.text !== text)) continue
    try {
      const { warnings } = await transform(part.text, { loader, logLevel: 'silent' })
      if (warnings.length) return warnings[0].text
    } catch (e) { return e.errors?.[0]?.text ?? e.message }
  }
  return null
}

// [animation:…] sets the delay back that [animation-delay:…] gave. Which of the two comes last is
// up to Tailwind: version 3 goes by the alphabet, version 4 puts the short form first. A variant
// always comes later, so last:[animation:…] undoes a plain [animation-delay:…] in both.
const SHORT = /^(?:animation|transition|background|font|flex|grid|border|inset|margin|padding|mask|outline)$/
function clash(text) {
  const all = [...text.matchAll(/((?:[\w-]+:)*)\[([a-z-]+):([^\]\s]+)\]/g)].map(([cls, variant, name, value]) => ({ cls, variant, name, value }))
  for (const a of all) if (SHORT.test(a.name)) for (const b of all) {
    if (b.name.startsWith(`${a.name}-`) && (a.variant === b.variant || (!b.variant && a.value !== 'none'))) return `${a.cls} and ${b.cls}`
  }
  return null
}

/** Something else than the value a setting has in the files. A demo says it itself (`another`) where not any will do. */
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
        if (/@include|\t| +$/m.test(text)) fail(where, 'an open @include, a tab or spaces at the end of a line')
        if ((name.endsWith('.py') ? /\n{4}/ : /\n{3}/).test(text)) fail(where, 'too many empty lines')
        const long = text.split('\n').findIndex((l) => l.length > WIDEST)
        if (long >= 0) fail(where, `line ${long + 1} has more than ${WIDEST} characters`)
        for (const [, host] of text.matchAll(/https?:\/\/([\w.-]+)/g)) if (!HOSTS.test(host)) fail(where, `names ${host}`)
        if (/siddharth|localhost|licen[cs]e|copyright/i.test(text)) fail(where, 'names this site, a local address or a licence')
        const bug = await broken(text, extensionOf(name))
        if (bug) fail(where, `does not compile: ${bug}`)
        const two = kit === 'tailwind' && clash(text)
        if (two) fail(where, `one class sets back what the other one says: ${two}`)
        if (out && !changedOut) { const dir = path.join(out, kit, all.length > 1 ? `${id}-${Object.values(mix).join('-').replace(/[^\w-]+/g, '')}` : id); mkdirSync(dir, { recursive: true }); writeFileSync(path.join(dir, name), text) }
      }
      const at = `${id}, ${kit}${all.length > 1 ? `, ${Object.values(mix)}` : ''}`
      const next = {}
      for (const [setting, value] of Object.entries(demo.values ?? {})) {
        if (demo.choices?.[setting] || demo.only?.[setting]?.({ ...demo.values, ...mix }, kit) === false) continue
        next[setting] = demo.another?.[setting] ?? other(value)
        const changed = compose(demo, read(id), kit, { ...mix, [setting]: next[setting] })
        if (changed.every((f, i) => f.text === plain[i].text)) fail(at, `the setting ${setting} stands nowhere`)
        for (const { name, text } of changed) {
          const line = stale(text, setting, value)
          if (line) fail(`${at}, ${name}`, `${setting} is ${JSON.stringify(next[setting])} and not ${JSON.stringify(value)}, but here stands: ${line}`)
        }
      }
      if (!Object.keys(next).length && !changedOut) continue
      for (const { name, text } of compose(demo, read(id), kit, { ...mix, ...next })) {
        const bug = await broken(text, extensionOf(name))
        if (bug) fail(`${at}, ${name}`, `does not compile with other settings: ${bug}`)
        if (out && changedOut) { const dir = path.join(out, kit, all.length > 1 ? `${id}-${Object.values(mix).join('-').replace(/[^\w-]+/g, '')}` : id); mkdirSync(dir, { recursive: true }); writeFileSync(path.join(dir, name), text) }
      }
    }
  }
  for (const file of filesIn(id)) if (!used.has(file)) fail(id, `${file} belongs to nothing`)

  // a shared piece in JavaScript and in TypeScript: the same program without the types
  for (const file of filesIn(id).filter((f) => /^(?:core|typescript)\//.test(f) && extensionOf(f) === 'ts')) {
    const twin = file.replace(/^typescript/, 'javascript').replace(/\.ts$/, '.js')
    if (!existsSync(path.join(root, id, twin))) continue
    if (await lean(read(id)(file), 'ts') !== await lean(read(id)(twin), 'js')) fail(id, `${twin} and ${file} are not the same program`)
  }
}

for (const w of wrong) console.error(`✗ ${w}`)
console.log(wrong.length ? `${wrong.length} wrong` : `${asked.length} demos, ${files} files: all fine`)
process.exit(wrong.length ? 1 : 0)
