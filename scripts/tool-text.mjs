// What the page of a tool shows when it opens, as text for its HTML (page-text.mjs):
// its settings with their choices, its answer to the example it starts with, and
// the words of tools that have a page of their own. Without it 660 pages would say
// a heading, one sentence and the same links, and search engines leave near-copies out.
//
//   const { settings, example, words } = (await toolTexts()).get('split-bill')
//   node scripts/tool-text.mjs show split-bill     what is known about one tool
//
// All of it comes from the kits themselves (src/tools/kits). They are made for the
// browser, so everything in them that isn't our own code is a stand-in, as in
// tool-fields.mjs, only React is real: the pages are drawn once, without a browser.
//
// The text may only change when a tool changes: scripts/changes.mjs tells search
// engines about every page whose text is new. So the kits run twice, in two
// processes with different days, time zones and dice, and what differs is left out.
import { execFile } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { OWN_TOOLS, exportName } from '../src/tools/registry.js'

const here = fileURLToPath(import.meta.url)
const root = fileURLToPath(new URL('..', import.meta.url)).replaceAll('\\', '/')

/* ── In a process of its own: run the kits, print what they say ─────── */

const WORLDS = [{ TZ: 'Asia/Kolkata', now: '2026-12-01T09:30:00Z', seed: 1 }, { TZ: 'America/Los_Angeles', now: '2028-05-17T21:05:00Z', seed: 7919 }]

function standIns({ now, seed }) {
  const g = globalThis, at = Date.parse(now), none = () => {}
  g.Date = class extends Date { constructor(...a) { super(...(a.length ? a : [at])) } static now() { return at } }
  let s = seed
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32 }
  crypto.getRandomValues = (list) => { const b = new Uint8Array(list.buffer, list.byteOffset, list.byteLength); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 256; return list }
  crypto.randomUUID = () => '00000000-0000-4000-8000-000000000000'
  const any = new Proxy(function () {}, { get: (_, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : any), apply: () => any, construct: () => any })
  const store = { getItem: () => null, setItem: none, removeItem: none }
  const page = { documentElement: { getAttribute: () => 'dark' }, createElement: () => any, addEventListener: none, removeEventListener: none, querySelector: () => null, hidden: false, body: any, fonts: any }
  for (const [k, v] of Object.entries({ window: g, document: page, navigator: { language: 'en-US', languages: ['en-US'], userAgent: '' }, location: new URL('https://www.siddharthfulia.com/tools'), localStorage: store, sessionStorage: store, matchMedia: () => ({ matches: false, addEventListener: none, removeEventListener: none }), addEventListener: none, removeEventListener: none, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1 })) Object.defineProperty(g, k, { value: v, configurable: true, writable: true })
}

const REAL = /^react(\/jsx-runtime)?$|^react-dom\/server\.browser$|^scheduler$/
const NOTHING = `const it = new Proxy(function () { return null }, { get: (_, k) => (["then", "defaultProps", "$$typeof", "contextType", "getDerivedStateFromProps"].includes(k) ? undefined : k === Symbol.toPrimitive ? () => "" : k === Symbol.iterator ? function* () {} : it), getPrototypeOf: () => null, apply: () => it, construct: () => it }); const all = new Proxy(it, { getPrototypeOf: () => all }); module.exports = all`
const STAND_INS = {
  nothing: NOTHING,
  icons: 'const all = new Proxy({}, { get: () => () => null, getPrototypeOf: () => all }); module.exports = all',
  ui: 'import { createElement as h } from "react"; const Text = ({ children }) => h("button", null, children), None = () => null; export { Text as Button, Text as ButtonLink, None as Slider, None as Bone, None as AutoLoad, None as NearVideo, None as OutsidePicture, None as WorkerPulse, None as WorkerPanel, None as WorkerWait }; export const useAutoLoad = () => ({}), useReveal = () => ({})',
}

async function kitsOf(tools) {
  const { build } = await import('esbuild')
  // names as they are written: on Windows zones.js would pass for Zones.jsx
  const there = new Set(readdirSync(`${root}src/tools/kits`, { recursive: true }).map((f) => f.replaceAll('\\', '/')))
  const kits = [...new Set(tools.map((t) => t.kit.split('#')[0]))]
  const contents = `${kits.map((k, i) => `export * as f${i} from ${JSON.stringify(`${root}src/tools/kits/${k}.${there.has(`${k}.js`) ? 'js' : 'jsx'}`)}`).join('\n')}
    export * as values from ${JSON.stringify(`${root}src/tools/parts/values.js`)}
    export { createElement } from "react"; export { renderToStaticMarkup } from "react-dom/server.browser"`
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: root }, bundle: true, write: false, format: 'esm', platform: 'browser', jsx: 'automatic', logLevel: 'silent',
    define: { 'import.meta.env': '{}', 'process.env.NODE_ENV': '"production"' },
    plugins: [{
      name: 'only-ours-and-react',
      setup(b) {
        b.onResolve({ filter: /.*/ }, ({ kind, importer, path }) => {
          if (kind === 'entry-point' || importer.includes('node_modules') || REAL.test(path)) return null
          if (path === 'lucide-react') return { path, namespace: 'icons' }
          if (/(^|\/)(components|\.\.)\/ui$/.test(path)) return { path, namespace: 'ui' }
          return /^(\.|\/|[A-Z]:)/.test(path) && !/\?|\.(?!jsx?$|json$)\w+$/.test(path) ? null : { path, namespace: 'nothing' }
        })
        for (const [namespace, text] of Object.entries(STAND_INS)) b.onLoad({ filter: /.*/, namespace }, () => ({ contents: text, loader: 'js', resolveDir: root }))
      },
    }],
  })
  const all = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
  return { ...all, kitAt: new Map(kits.map((k, i) => [k, all[`f${i}`]])) }
}

const said = (s) => (typeof s === 'string' || typeof s === 'number' ? String(s).replace(/\s+/g, ' ').trim() : '')
const MOST = 40
/** A setting as [name, what it can be]. */
function setting(f, values, open) {
  const unit = said(typeof f.unit === 'function' ? f.unit(values) : f.unit), names = f.options?.map((o) => said(o[1])).filter(Boolean) ?? []
  const may = f.type === 'choice' ? names.slice(0, MOST).join(names.some((n) => n.includes(',')) ? '; ' : ', ') + (names.length > MOST ? ` and ${names.length - MOST} more` : '') : f.type === 'slider' && !open ? `${f.min} to ${f.max}${/^[%°]/.test(unit) || !unit ? unit : ` ${unit}`}` : ''
  return [said(f.label), [may, said(f.hint)].filter(Boolean).join('. ')]
}
/** What a setting starts with, in the words of the page. */
function starts(f, values) {
  const v = values[f.id], unit = said(typeof f.unit === 'function' ? f.unit(values) : f.unit)
  if ((v === '' && f.type !== 'choice') || v == null || v === false || ['color', 'file', 'password'].includes(f.type)) return ''
  if (f.type === 'switch') return said(f.label)
  if (f.type === 'choice') return `${said(f.label)}: ${said(f.options.find(([k]) => k === v)?.[1])}`
  return `${said(f.label)}: ${typeof f.show === 'function' ? said(f.show(v, values)) : `${String(v).split('\n').join(', ')}${/^[%°]/.test(unit) || !unit ? unit : ` ${unit}`}`}`
}

const TRIES = 3
/** Other values for a setting: of a number a tenth more, as round as people write numbers, of a choice the next few. */
function others(f, value) {
  if (f.type === 'choice') return f.options.map(([k]) => k).filter((k) => k !== value).slice(0, TRIES)
  if (f.type === 'switch') return [!value]
  const v = Number(value)
  if (!['number', 'slider'].includes(f.type) || value === '' || !(v > 0)) return []
  const size = 10 ** (Math.floor(Math.log10(v * 1.1)) - 1), grid = Math.max(f.step || (Number.isInteger(v) ? 1 : 0), size)
  const near = (x) => Number((Math.round(x / grid) * grid).toPrecision(12)), more = Math.max(near(v * 1.1), Number((v + grid).toPrecision(12)))
  const next = f.max != null && more > f.max ? near(v / 1.1) : more
  return next === v || next < (f.min ?? 0) ? [] : [f.type === 'number' ? String(next) : next]
}

/** These say what the example is, or only move it sideways: another value would make nonsense of it, or nothing to see. */
const FIXED = /^(Direction|What to do|It is now cut by|Split at|Indent)/
/** The settings on the screen, each with its other values, in the order of the kinds. */
const changes = (fields, values, kinds) => kinds.flatMap((kind) => fields.filter((f) => f.type === kind && !f.hidden && !FIXED.test(f.label) && (!f.when || f.when(values)))).flatMap((f) => others(f, values[f.id]).map((next) => [f, next]))

const NAMES = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'" }
const GROUP = new Set('li tr p label option button h1 h2 h3 h4 legend dt dd figcaption'.split(' '))
const MUTE = new Set('svg style script textarea pre'.split(' '))
const INLINE = new Set('b i em strong code a kbd sup sub mark'.split(' '))
const WORDS = /\p{L}{2}/u, CODE = /[{}]|[;(]\s*$|^--|^[:;,(/)*<]|^#[0-9a-f]{3,8}\b/i
const NO_NEWS = /^:?[\d:]* ?[ap]m$|^One moment/i // the hours of a day, and a page that still loads
const line = (parts) => parts.reduce((all, s) => all + (/[.:,?!]$/.test(all) ? ' ' : ', ') + s)
/** Markup → its texts in the order of the page, each as its parts: a line of a list or a table is one text. */
function textsIn(html) {
  const out = new Map()
  let pieces = [], group = null, deep = 0, mute = null, beside = ''
  const push = () => { const parts = pieces.map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean); if (parts.length) out.set(line(parts), parts); pieces = [] }
  for (const [, close, tag, own, text] of html.matchAll(/<(\/?)([a-z0-9]+)[^>]*?(\/?)>|([^<]+)/g)) {
    if (text) {
      const s = text.replace(/&(amp|lt|gt|quot|#x27);/g, (_, n) => NAMES[n]), last = pieces.at(-1)
      // "Dice<b>2</b>" is a label and its value, with room between them on the page.
      const apart = beside && /\p{L}$/u.test(last ?? '') && (/^\d/.test(s) || (beside === 'in' && /^\p{L}/u.test(s)))
      if (!mute) last === undefined ? pieces.push(s) : (pieces[pieces.length - 1] = last + (apart ? ' ' : '') + s)
      beside = ''
      continue
    }
    if (mute) { if (close && tag === mute) mute = null; continue }
    if (MUTE.has(tag)) { if (!close && !own) mute = tag; continue }
    if (INLINE.has(tag)) { beside = /^su[bp]$/.test(tag) ? '' : close ? 'out' : 'in'; continue }
    if (group) { if (tag === group) deep += close ? -1 : 1; if (deep) { pieces.push(''); continue } push(); group = null; continue }
    push()
    if (GROUP.has(tag) && !close) { group = tag; deep = 1 }
  }
  push()
  return [...out].filter(([s]) => WORDS.test(s) && !CODE.test(s)).map(([, parts]) => parts)
}

const FEW = 12
/** An answer (src/tools/parts/Answer.jsx) as plain data. */
function answered(r, draw) {
  if (typeof r === 'string') r = { text: r }
  const cells = (row) => row.map((c) => (typeof c === 'number' ? c.toLocaleString('en-US', { maximumFractionDigits: 6 }) : said(c)))
  const more = [r.lead, r.node].filter(Boolean).flatMap((x) => { try { return textsIn(draw(x)).map((parts) => line(parts.filter((s) => s !== 'Copy'))) } catch { return [] } })
  const text = typeof r.text === 'string' ? r.text.trim() : ''
  return {
    big: r.big && [said(r.big.label), said(r.big.value), said(r.big.note)],
    text: text.length > 600 ? `${text.slice(0, 600).replace(/\s+\S*$/, '')} …` : text,
    stats: (r.stats ?? []).map((s) => cells(s)), rows: (r.rows ?? []).slice(0, FEW).map((x) => cells(x.slice(0, 3))),
    table: r.table && { head: cells(r.table.head), rows: r.table.rows.slice(0, FEW).map(cells) },
    note: said(r.note), more: more.slice(0, FEW),
  }
}

async function tell(slugs) {
  const tools = OWN_TOOLS.filter((t) => !slugs.length || slugs.includes(t.slug))
  const { kitAt, values: V, createElement, renderToStaticMarkup } = await kitsOf(tools)
  const out = {}
  for (const tool of tools) {
    const def = kitAt.get(tool.kit.split('#')[0])[exportName(tool)], own = (out[tool.slug] = { kind: def.kind, settings: [], example: null, words: [], wrong: [] })
    const attempt = async (what, run) => { try { await run() } catch (e) { own.wrong.push(`${what}: ${e.message}`) } }
    const sample = def.input?.sample ?? '', second = def.second?.sample ?? ''
    let fields = [], values = {}
    await attempt('settings', () => {
      fields = (typeof def.fields === 'function' ? def.fields(...(def.kind === 'text' ? [sample, second] : [[]])) : def.fields) ?? []
      values = V.startValues(fields, tool.preset)
      // about today: in an example it gets a day that stays
      const days = ['2026-03-02', '2026-06-15', '2026-09-28', '2026-12-04']
      for (const f of fields) if (typeof f.default === 'function' && ['date', 'datetime', 'month'].includes(f.type)) { const day = days.shift(); values[f.id] = f.type === 'month' ? day.slice(0, 7) : f.type === 'date' ? day : `${day}T09:30` }
      if (tool.preset && def.kind !== 'form' && def.kind !== 'text') own.starts = fields.filter((f) => f.id in tool.preset && !f.hidden).map((f) => starts(f, values)).filter(Boolean)
      own.settings = fields.filter((f) => !f.hidden && said(f.label) && f.options?.length !== 1).map((f) => setting(f, values, ['form', 'text'].includes(def.kind)))
      own.drop = [def.title, def.note, def.types, ...(def.kind === 'text' ? [def.input?.label, def.second?.label, !def.input?.demo && def.nothing] : [])].map(said).filter(Boolean)
      if (typeof def.about === 'string') own.about = said(def.about)
    })
    if (def.kind === 'form' && !def.again) await attempt('example', async () => {
      const r = await def.compute(values, 0)
      if (!r.again) own.example = { from: fields.filter((f) => !f.hidden && (!f.when || f.when(values))).map((f) => starts(f, values)).filter(Boolean), ...answered(r, renderToStaticMarkup) }
      // what the answer becomes when one setting is another one: numbers first, then choices
      if (!own.example?.big?.[1]) return
      const [label, value, note] = own.example.big
      own.tries = []
      for (const [f, next] of changes(fields, values, ['number', 'slider', 'choice'])) {
        if (own.tries.length === TRIES) return
        try {
          const now = { ...values, [f.id]: next }, { big } = await def.compute(now, 0), [called, is, more] = [big?.label, big?.value, big?.note].map(said)
          if (is && is !== value) own.tries.push([starts(f, now), is, called === label ? (more === note ? '' : more) : called])
        } catch { /* a value this tool does not take */ }
      }
    })
    if (def.kind === 'text' && sample && (!def.second || second)) await attempt('example', async () => {
      const r = await def.run(sample, values, second)
      own.demo = !!def.input.demo
      own.labels = { in: [def.input.label ?? 'Your text', def.second?.label], out: said(r.label ?? def.output?.label ?? 'Result') }
      if (r.again) return
      own.example = { in: [sample, second].filter(Boolean), ...answered(r, renderToStaticMarkup) }
      // and what other settings make of the same example
      const gives = (x) => (typeof x === 'string' ? x : x.big ? said(x.big.value) : typeof x.text === 'string' ? x.text : '').trim(), was = new Set([gives(r)])
      own.tries = []
      for (const [f, next] of changes(fields, values, ['choice', 'switch', 'slider', 'number'])) {
        if (own.tries.length === TRIES) return
        try {
          const now = { ...values, [f.id]: next }, other = await def.run(sample, now, second), is = other.again ? '' : gives(other)
          if (is && !was.has(is)) { was.add(is); own.tries.push([f.type === 'switch' && !next ? `${said(f.label)}: off` : starts(f, now), is.slice(0, 2000)]) }
        } catch { /* a setting that doesn't fit the example */ }
      }
    })
    if (def.kind === 'page') await attempt('page', () => {
      const none = () => {}
      const state = def.fields ? { ...def.start, ...V.startState(fields, tool.preset) } : def.start ?? {}
      own.words = textsIn(renderToStaticMarkup(createElement(def.Page, { def, tool, work: { id: 'x', state, files: [], ready: true, savedAt: 0, set: none, setFiles: none, fresh: none, open: none } })))
    })
  }
  return out
}

/* ── For the build ──────────────────────────────────────────────────── */

const inWorld = async (world, slugs) => JSON.parse((await promisify(execFile)(process.execPath, [here, 'in', world, ...slugs], { cwd: root, maxBuffer: 2 ** 27, env: { ...process.env, TZ: WORLDS[world].TZ, LC_ALL: 'en_US.UTF-8' } })).stdout)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

let all
/** slug → { kind, settings: [[name, may]], starts, drop, about, example, tries, words, wrong }. The words that many tools share, such as "Save as", are left out.
    seen: the settings a page of its own shows as soon as it opens; told: so does it with `about`; demo: a text tool shows its example until somebody writes. */
export const toolTexts = () => (all ??= inWorld(0, []).then(async (one) => [one, await inWorld(1, [])]).then(([one, two]) => { // one after the other: a build has little memory to spare
  const on = new Map()
  for (const { words } of Object.values(one)) for (const w of words) on.set(line(w), (on.get(line(w)) ?? 0) + 1)
  // a line with the time of day in it keeps the rest of its parts
  const both = (a, b) => { const lines = new Set(b.map(line)), parts = new Set(b.flat()); return a.map((w) => (lines.has(line(w)) ? w : w.filter((x) => parts.has(x)))).filter((w) => w.some((x) => WORDS.test(x))).map(line) }
  return new Map(Object.entries(one).map(([slug, a]) => {
    const b = two[slug], said = new Set(a.settings.flatMap(([name, may]) => [name, ...may.split(/[,;] |\. /)])), shown = a.words.flat()
    return [slug, { ...a, settings: a.settings.filter((s, i) => same(s, b.settings[i])), example: same(a.example, b.example) ? a.example : null, tries: same([a.example, a.tries], [b.example, b.tries]) ? a.tries ?? [] : [],
      seen: a.settings.map(([name]) => name).filter((name) => shown.some((s) => s.startsWith(name))), told: a.kind === 'form' || shown.includes(a.about), words: both(a.words, b.words).filter((w) => !(on.get(w) > 3) && !said.has(w) && !NO_NEWS.test(w)) }]
  }))
}))

if (process.argv[1] === here) {
  const [what, ...rest] = process.argv.slice(2)
  if (what === 'in') {
    standIns(WORLDS[+rest[0]])
    console.error = console.warn = console.log = () => {}
    const text = JSON.stringify(await tell(rest.slice(1)))
    process.stdout.write(text, () => process.exit(0)) // a kit may have left a timer behind
  } else console.log(JSON.stringify(Object.fromEntries([...(await toolTexts())].filter(([slug]) => rest.includes(slug))), null, 1))
}
