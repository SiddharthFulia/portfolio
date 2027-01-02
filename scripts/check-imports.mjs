// Does every import lead to a file, and does anybody need every file and every page?
//
//   node scripts/check-imports.mjs        a part of `npm run check:site`, needs no browser and no build
//
// Fails when
//   an import, an import() or a new URL('…', import.meta.url) names a file that is not there
//   a file in src is reached neither from src/main.jsx nor from anything that is run by hand
//   a page stands in lib/pages.js or is loaded in App.jsx, and no <Route> shows it
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from '@babel/parser'

const root = join(fileURLToPath(import.meta.url), '../..')
const CODE = /\.(jsx?|mjs|css)$/, ENDINGS = ['', '.js', '.jsx', '.mjs', '.json', '/index.js', '/index.jsx']

/** Code for visitors to copy: its imports belong to their project, not to this one. */
const SAMPLES = 'src/data/labCode/'
/** Files that are found by their name and not by an import, and who does it. */
const BY_NAME = {
  'src/algorithms/problems/': 'scripts/algorithms/files.mjs reads the folder',
  'src/algorithms/parts/': 'scripts/algorithms/files.mjs reads the folder',
  'src/algorithms/places.browser.js': 'scripts/algorithms/plugin.mjs puts it in the place of places.js',
}

const wrong = []
const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))
const all = walk('src').filter((f) => CODE.test(f) && !f.startsWith(SAMPLES)), scripts = walk('scripts').filter((f) => f.endsWith('.mjs'))
const isFile = (f) => existsSync(join(root, f)) && statSync(join(root, f)).isFile()

/** './a/*.{js,jsx}' as a pattern for whole paths, seen from `dir`. */
const asPattern = (glob, dir) => new RegExp(`^${posix.join(dir, glob).replace(/[.+^$()|[\]\\]/g, '\\$&').replace(/\*\*\/|\*|\{([^}]*)\}/g, (m, names) => (m === '**/' ? '(?:.*/)?' : m === '*' ? '[^/]*' : `(?:${names.replaceAll(',', '|')})`))}$`)

/** What a file asks for: [name, line] of every import, and the patterns of its globs. */
function asks(file) {
  const text = readFileSync(join(root, file), 'utf8'), names = [], globs = []
  if (file.endsWith('.css')) return { names: [...text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@import\s+(?:url\()?['"]([^'"]+)/g)].map((m) => [m[1], 0]), globs }
  const words = (n) => (n?.type === 'StringLiteral' ? [n.value] : n?.type === 'TemplateLiteral' && !n.expressions.length ? [n.quasis[0].value.cooked] : n?.type === 'ArrayExpression' ? n.elements.flatMap(words) : [])
  const add = (n) => { for (const w of words(n)) names.push([w, n.loc.start.line]) }
  const isMeta = (n, last) => n?.type === 'MemberExpression' && n.property.name === last && n.object.type === 'MetaProperty'
  const look = (n) => {
    if (Array.isArray(n)) { n.forEach(look); return }
    if (!n || typeof n.type !== 'string') return
    if (/^(Import|ExportNamed|ExportAll)Declaration$/.test(n.type)) { if (n.source) add(n.source) }
    if (n.type === 'ImportExpression') add(n.source)
    if (n.type === 'CallExpression' && n.callee.type === 'Import') add(n.arguments[0])
    if (n.type === 'CallExpression' && isMeta(n.callee, 'glob')) globs.push(...words(n.arguments[0]))
    if (n.type === 'NewExpression' && n.callee.name === 'URL' && isMeta(n.arguments[1], 'url')) for (const w of words(n.arguments[0])) if (/^\.{1,2}\/.*\.(jsx?|mjs)$/.test(w)) names.push([w, n.loc.start.line])
    for (const k in n) if (k !== 'loc' && k !== 'leadingComments' && k !== 'trailingComments' && n[k] && typeof n[k] === 'object') look(n[k])
  }
  look(parse(text, { sourceType: 'module', plugins: ['jsx', 'importAttributes'], allowReturnOutsideFunction: true }).program)
  return { names, globs }
}

const seen = new Set()
function reach(starts) {
  const open = [...starts]
  while (open.length) {
    const file = open.pop()
    if (seen.has(file) || !CODE.test(file) || file.startsWith(SAMPLES) || file.startsWith('src/algorithms/problems/')) continue
    seen.add(file)
    const dir = posix.dirname(file), { names, globs } = asks(file)
    for (const [name, line] of names) {
      const plain = name.replace(/[?#].*$/, '')
      if (!/^(\.{1,2}\/|@\/|\/src\/)/.test(plain)) continue                     // a package, a virtual module, an address
      const at = plain.startsWith('@/') ? `src/${plain.slice(2)}` : plain.startsWith('/') ? plain.slice(1) : posix.join(dir, plain)
      const found = ENDINGS.map((e) => at + e).find(isFile)
      if (found) open.push(found)
      else if (!at.startsWith('..')) wrong.push(`${file}${line ? `:${line}` : ''} asks for "${name}", which is not there`)
    }
    for (const g of globs) { const fits = asPattern(g, dir); open.push(...all.filter((f) => fits.test(f))) }
  }
}

reach(['src/main.jsx'])
const site = seen.size
reach([...scripts, ...all.filter((f) => f.endsWith('.mjs')), 'vite.config.js'].filter(isFile))
for (const f of all) if (!seen.has(f) && !Object.keys(BY_NAME).some((n) => f.startsWith(n))) wrong.push(`${f} is in nobody's imports: remove it, or import it where it is needed`)
for (const n of Object.keys(BY_NAME)) if (!existsSync(join(root, n))) wrong.push(`"${n}" stands in BY_NAME of check-imports.mjs and is not there any more`)

// ── Pages ────────────────────────────────────────────────────────
const app = readFileSync(join(root, 'src/App.jsx'), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '')
const list = readFileSync(join(root, 'src/lib/pages.js'), 'utf8')
const pages = [...app.matchAll(/^const (\w+)\s*=\s*lazyWithReload\(/gm)].map((m) => m[1]), named = [...list.matchAll(/^\s*(\w+):\s*\(\)\s*=>\s*import\(/gm)].map((m) => m[1])
if (pages.length < 50 || named.length < 30) wrong.push(`App.jsx and lib/pages.js are written in another way now (${pages.length} and ${named.length} pages found): put check-imports.mjs in step`)
for (const p of pages) if (!new RegExp(`<${p}[\\s/>]`).test(app)) wrong.push(`App.jsx loads the page ${p} and no <Route> shows it`)
for (const p of named) if (!new RegExp(`\\bPAGES\\.${p}\\b`).test(app)) wrong.push(`lib/pages.js lists the page ${p}, which App.jsx does not use`)

if (wrong.length) { console.error(wrong.slice(0, 60).join('\n')); console.error(`\n${wrong.length} imports, files or pages are wrong.`); process.exit(1) }
console.log(`${site} files of the site and ${seen.size - site} of its scripts and tests: every import leads somewhere, and somebody needs each of them. ${pages.length} pages, each with its route.`)
