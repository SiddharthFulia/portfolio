// Does every tool of /tools give the right answer?
//
//   node scripts/test-tools.mjs                 all of them
//   node scripts/test-tools.mjs text sort-lines a shelf, or one tool
//
// Known answers are in scripts/tool-cases/<shelf>.mjs:
//
//   export default {
//     "sort-lines": [
//       { in: "b\na", want: "a\nb" },                         want: the text or the big value of the answer,
//       { in: "10 a\n9 b", with: { by: "num" }, want: /^9/ }, a pattern, or a function of the whole answer
//       { in: "x", with: { by: "nope" }, error: /choose/i },  the sentence the visitor reads
//     ],
//     "merge-pdf": [{ files: ["one.pdf", "three.pdf"], check: async (out) => … }],   runs in the browser:
//   }                                                                                scripts/test-tools-browser.mjs
//
// Every tool also gets odd, wrong and huge input. It has to answer or to say what is
// wrong (problem("…")) within two seconds, and never show NaN, undefined or [object Object].
import { existsSync } from 'node:fs'
import { TOOL_CATEGORIES } from '../src/tools/categories.js'
import { num, readAs, splitNumbers } from '../src/tools/parts/numbers.js'
import { startState, startValues, takeUp, withChosen } from '../src/tools/parts/values.js'
import { OWN_TOOLS, TOOLS, exportName, findTools } from '../src/tools/registry.js'

const root = new URL('..', import.meta.url)
const asked = process.argv.slice(2)
const tools = OWN_TOOLS.filter((t) => !asked.length || asked.includes(t.cat) || asked.includes(t.slug))
const problems = []
const fail = (tool, text) => problems.push(`${tool.slug}: ${text}`)
const cases = {}
for (const c of TOOL_CATEGORIES) if (existsSync(new URL(`scripts/tool-cases/${c.id}.mjs`, root))) Object.assign(cases, (await import(new URL(`scripts/tool-cases/${c.id}.mjs`, root))).default)
for (const slug of Object.keys(cases)) if (!TOOLS.some((t) => t.slug === slug)) problems.push(`${slug}: has cases, but there is no such tool`)

const brief = (x) => { const s = typeof x === 'string' ? x : JSON.stringify(x) ?? String(x); return s.length > 160 ? `${s.slice(0, 160)}…` : s }
const main = (r) => (typeof r === 'string' ? r : r?.text ?? r?.big?.value)
const words = (r) => { const seen = new Set(); return JSON.stringify(r, (k, v) => { if (k === 'node' || k === 'picture' || k === 'lead') return undefined; if (typeof v === 'number' && !Number.isFinite(v)) return 'NaN'; if (typeof v === 'object' && v) { if (seen.has(v)) return undefined; seen.add(v) } return v }) ?? '' }
const BROKEN = /\bNaN\b|\bundefined\b|\[object |\bInfinity\b|Invalid Date/

// ── Numbers as people type them, for every field that holds one
const TYPED = { '1,00,000': 100000, '12,34,567.89': 1234567.89, '₹ 1,50,000': 150000, 'Rs. 500/-': 500, '1,234': 1234, '0,125': 0.125, '-0,125': -0.125, '0,5': 0.5, '12,5': 12.5, '1.234': 1.234, '1.234.567': 1234567, '1.234,56': 1234.56, '1,234.56': 1234.56, '1.234.567,89': 1234567.89,
  '-5': -5, '\u22125': -5, '- 5': -5, '-$50': -50, '1e3': 1000, '2,5e-3': 0.0025, '50%': 50, '5 €': 5, '12 500,75': 12500.75, "1'000": 1000, '१,२३,४५६.७८': 123456.78, '٣٫٥': 3.5, '২৫০': 250, '૧૨': 12, '１２３': 123, 1e6: 1000000,
  '': NaN, ' ': NaN, abc: NaN, '-': NaN, '--5': NaN, "5'9": NaN, '1 1': NaN, '1/2': NaN, '1,2,3': NaN, '1.2.3': NaN, '1,23,45': NaN, '1e999': NaN }
for (const [text, want] of Object.entries(TYPED)) if (!Object.is(num(text), want)) problems.push(`num("${text}") is ${num(text)}, not ${want}`)
for (const [text, comma, want] of [['1,234', false, 'Read as 1234, not 1.234'], ['1.234', true, 'Read as 1.234, not 1234'], ['1.234', false, ''], ['0,125', false, ''], ['1,00,000', false, ''], ['12,5', true, ''], ['abc', true, '']]) if (readAs(text, comma) !== want) problems.push(`readAs("${text}") says "${readAs(text, comma)}"`)
for (const [text, want] of [['100,200,300', 3], ['1,200 1,350', 2], ['1,5; 2,5', 2], ['4, 8, 15', 3], ['1,2,3\n4,5,6', 6], ['', 0]]) if (splitNumbers(text).length !== want) problems.push(`splitNumbers("${text}") gives ${splitNumbers(text)}`)

// ── Saved work on a later day: a date nobody chose is about today again, a chosen one stays
{
  let today = '2026-12-30'
  const fields = [{ id: 'from', type: 'date', now: true, default: () => today }, { id: 'n', type: 'number', default: '90' }]
  const change = (state, values) => withChosen(fields, state, { ...state, values: { ...state.values, ...values } })
  const left = change(startState(fields), { n: '10' }), chosen = change(change(left, { from: '2026-12-01' }), { from: '2026-12-30' })
  today = '2027-01-05'
  const later = (kept) => { const { from, n } = takeUp(fields, startState(fields), kept).values; return `${from} ${n}` }
  for (const [what, kept, want] of [['a date nobody chose', left, '2027-01-05 10'], ['a date chosen by hand that was today', chosen, '2026-12-30 10'], ['work from before chosen was kept, with a field missing', { values: { from: '2026-12-01' } }, '2026-12-01 90'],
    ['a date from the address', startState(fields, null, { from: '2020-02-29' }), '2020-02-29 90'], ['after Reset', withChosen(fields, chosen, { ...chosen, ...startState(fields) }), '2027-01-05 90']]) if (later(kept) !== want) problems.push(`saved work, ${what}: ${later(kept)}, not ${want}`)
}

const LONG = 'The quick brown fox, 12.5 % of "them", jumps over\tthe lazy dog & <b>friends</b>.\n'.repeat(2500)
const ODD = ['\u0000', ' ', '\n\n\n', '💥 naïve Ünï 漢字 العربية', '<script>alert(1)</script>', '{"a": [1, 2', '%E0%A4%A', '-0', '1e999', '../../etc/passwd', 'a'.repeat(5000), LONG]
const NUMBERS = ['', 'abc', '0', '-1', '0.1', '1,234.5', '999999999999999999999', '1e308']

async function run(def, kind, input, values, second) {
  const from = performance.now()
  const r = await (kind === 'text' ? def.run(input, values, second) : def.compute(values, 0))
  return { r, ms: performance.now() - from }
}
const mendable = (e) => e?.name === 'Problem' || e?.shown
const reset = (def, tool) => startValues(typeof def.fields === 'function' ? def.fields([]) : def.fields, tool.preset)

let known = 0, tried = 0, browser = 0
for (const tool of tools) {
  // ── The entry itself
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(tool.slug)) fail(tool, 'the slug may only have a-z, 0-9 and -')
  if (tool.about.length > 110) fail(tool, `about has ${tool.about.length} characters, 110 are enough`)
  if (!/[.?!]$/.test(tool.about)) fail(tool, 'about is not a sentence')
  if (/[\u2013\u2014]|\p{Extended_Pictographic}/u.test(`${tool.name} ${tool.about}`)) fail(tool, 'a dash or an emoji in its name or about')
  if (OWN_TOOLS.filter((t) => t.slug === tool.slug).length > 1) fail(tool, 'the slug is there twice')
  if (OWN_TOOLS.filter((t) => t.name.toLowerCase() === tool.name.toLowerCase()).length > 1) fail(tool, 'the name is there twice')
  if (findTools(tool.name)[0] !== tool) fail(tool, `searching its name finds ${findTools(tool.name)[0]?.slug} first`)

  const mine = cases[tool.slug] ?? []
  if (!mine.length) fail(tool, 'has no case with a known answer')
  const base = new URL(`src/tools/kits/${tool.kit.split('#')[0]}`, root)
  if (existsSync(new URL(`${base}.jsx`))) { browser++; if (mine.some((c) => !c.files && !c.do)) fail(tool, 'a kit in .jsx is tested in the browser: its cases need files or do'); continue }
  let def
  try { def = (await import(`${base}.js`))[exportName(tool)] } catch (e) { fail(tool, `its kit does not load in node: ${e.message}. JSX and ?url imports belong into .jsx kits or behind import()`); continue }
  if (!def) { fail(tool, `${tool.kit} has no export ${exportName(tool)}`); continue }
  const { kind } = def
  if (!['text', 'form'].includes(kind)) { browser++; if (kind === 'files' && !mine.some((c) => c.files)) fail(tool, 'has no case with files'); continue }

  // ── Known answers
  for (const c of mine.filter((c) => !c.files && !c.do)) {
    known++
    const at = `${brief(c.in ?? '')} ${c.with ? brief(c.with) : ''}`
    for (const k of Object.keys(c.with ?? {})) if (!(k in reset(def, tool))) fail(tool, `a case sets ${k}, and there is no such field`)
    try {
      const { r, ms } = await run(def, kind, c.in ?? '', { ...reset(def, tool), ...c.with }, c.second ?? '')
      if (ms > 2000) fail(tool, `${at}: took ${Math.round(ms)} ms`)
      if (c.error) { fail(tool, `${at}: answered ${brief(r)} instead of an error`); continue }
      const got = main(r)
      const good = typeof c.want === 'function' ? await c.want(r) : c.want instanceof RegExp ? c.want.test(String(got)) : String(got) === String(c.want)
      if (!good) fail(tool, `${at}: got ${brief(typeof c.want === 'function' ? words(r) : got)}${typeof c.want === 'function' ? '' : `, not ${brief(String(c.want))}`}`)
    } catch (e) {
      if (!c.error) fail(tool, `${at}: threw ${e.message}`)
      else if (!mendable(e)) fail(tool, `${at}: threw an error that is not a problem(): ${e.message}`)
      else if (c.error !== true && !c.error.test(e.message)) fail(tool, `${at}: says “${e.message}”`)
    }
  }

  // ── Odd, wrong and huge input
  const attempt = async (what, input, values, second = '') => {
    tried++
    try {
      const { r, ms } = await run(def, kind, input, values, second)
      if (ms > 2000) fail(tool, `${what}: took ${Math.round(ms)} ms`)
      const said = words(typeof r === 'string' ? { r } : r)
      const bad = !BROKEN.test(input + JSON.stringify(values) + second) && said.match(BROKEN)
      if (bad) fail(tool, `${what}: shows ${bad[0]} in ${brief(said.slice(Math.max(0, bad.index - 60), bad.index + 60))}`)
    } catch (e) { if (!mendable(e)) fail(tool, `${what}: threw ${e.name}: ${e.message}`) }
  }
  const start = reset(def, tool)
  const fields = (typeof def.fields === 'function' ? def.fields('', '') : def.fields) ?? []
  if (kind === 'text') for (const odd of ODD) await attempt(brief(odd), odd, start, def.second ? 'the other\ntext' : '')
  if (def.second) for (const odd of ODD) await attempt(`second ${brief(odd)}`, 'one\ntext', start, odd)
  const sample = def.input?.sample ?? 'one two\nthree 4'
  for (const f of fields) {
    const all = f.type === 'choice' ? f.options.map((o) => o[0]) : f.type === 'switch' ? [true, false] : f.type === 'slider' ? [f.min, f.max] : f.type === 'color' ? ['', 'red', '#12', '#ffffff']
      : ['date', 'datetime', 'time', 'month'].includes(f.type) ? ['', '0001-01-01', '2024-02-29'] : f.type === 'number' ? NUMBERS : [...NUMBERS, ...ODD.slice(0, 9)]
    for (const v of all) await attempt(`${f.id} = ${brief(v)}`, sample, { ...start, [f.id]: v }, def.second ? def.second.sample ?? 'one 2\nthree' : '')
  }
}

console.log(`${tools.length} tools: ${known} known answers and ${tried} odd inputs tried here, ${browser} tools are for scripts/test-tools-browser.mjs`)
if (problems.length) { console.error(`\n${problems.length} problem(s):\n  ${problems.join('\n  ')}`); process.exit(1) }
console.log('All right.')
