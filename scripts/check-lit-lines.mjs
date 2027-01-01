// Do the steps of the algorithm pages light the lines that really run?
//   node scripts/check-lit-lines.mjs [slug or topic ...]     (npm run check:site runs it too, about 20 s)
//
// Every example of every approach runs in Python, line by line (algorithms/lit-lines.py),
// and its steps are held against that. Four things are wrong:
//   never   a step lights a line that does not run in this whole example
//   both    a mark, or the marks of a step, light both sides of an if, but only one runs
//   early   a step shows a value that comes only later, with a line that is not lit
//   apart   a value is new in this step, but the arrow of the same name still stands at its old place
// Steps that do so on purpose stand with their reason in algorithms/lit-on-purpose.mjs.
// Solutions that roll dice are left out: their steps show another run.
import './algorithms/limited.mjs'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expression, support } from '../src/algorithms/code/programs.js'
import { withoutMarks } from '../src/algorithms/code/languages.js'
import { runSteps } from '../src/algorithms/scene/run.js'
import { allProblems, problemFiles } from './algorithms/files.mjs'
import { ON_PURPOSE } from './algorithms/lit-on-purpose.mjs'

const began = Date.now(), wanted = process.argv.slice(2), isWanted = (p) => wanted.includes(p.slug) || wanted.includes(p.section)
const all = await allProblems(wanted.length ? problemFiles().filter(isWanted) : problemFiles()), wrong = [], finds = []
const asked = all
for (const w of wanted) if (!asked.some((p) => p.slug === w || p.section === w)) wrong.push(`there is no problem or topic "${w}"`)

const plain = (v) => (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' || typeof v === 'boolean')
// An arrow that points at a cell with this value shows where the value lies, and that is right as well.
const apart = (frames, tell) => frames.forEach(({ vars = {}, views }, i) => {
  const old = frames[i - 1]?.vars ?? {}
  for (const view of Object.values(views)) for (const [name, at] of Object.entries(view?.at ?? {})) {
    const now = vars[name]
    if (typeof now === 'number' && now !== old[name] && at === old[name] && view.cells?.[at] !== now) tell(i + 1, name, `is ${now} now, but its arrow still stands at ${at}`)
  }
})
const jobs = asked.flatMap((p) => p.approaches.flatMap((a, w) => {
  p.examples.forEach(({ in: input }, i) => apart(runSteps(a, input).frames, (step, name, text) => finds.push({ slug: p.slug, way: w + 1, kind: 'apart', ex: i + 1, step, name, text })))
  if (/\brandom\b/.test(a.code.python)) return []
  const { text: code, lines: marks } = withoutMarks(a.code.python)
  const calls = p.examples.flatMap(({ in: input }, i) => {
    const { frames, error, tooLong } = runSteps(a, input)
    if (error || tooLong) return []   // test-algorithms.mjs tells about these
    const steps = frames.map((f) => ({ at: [f.at ?? []].flat(), vars: Object.fromEntries(Object.entries(f.vars ?? {}).filter(([, v]) => plain(v))) }))
    return [{ ex: i + 1, call: expression('python', p, input).slice(0, 2), steps }]
  })
  return [{ slug: p.slug, way: w + 1, support: `import json\n${support('python', p)}`, code, marks, calls }]
}))

const LANES = Math.max(1, Number(process.env.LANES) || Math.min(8, availableParallelism() - 1))
const home = mkdtempSync(path.join(tmpdir(), 'algo-lit-')), script = fileURLToPath(new URL('./algorithms/lit-lines.py', import.meta.url))
await Promise.all(Array.from({ length: LANES }, (_, lane) => new Promise((done) => {
  const file = path.join(home, `${lane}.json`), mine = jobs.filter((_, i) => i % LANES === lane)
  writeFileSync(file, JSON.stringify(mine))
  const child = spawn('python', [script, file], { windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONHASHSEED: '0' } })   // sets keep one order
  let out = '', err = ''
  child.stdout.on('data', (d) => { out += d }); child.stderr.on('data', (d) => { err += d })
  child.on('error', (e) => { err += `Python could not be started: ${e.message}` })
  child.on('close', () => {
    const got = out.split('\n').filter((l) => l.startsWith('[')).map((l) => JSON.parse(l))
    if (got.length < mine.length) wrong.push(`the run in Python ended early: ${err.trim().split('\n').at(-1)}`)
    finds.push(...got.flatMap(([slug, way, list]) => list.map(([kind, ex, step, name, text]) => ({ slug, way, kind, ex, step, name, text }))))
    done()
  })
})))
rmSync(home, { recursive: true, force: true })

const SAYS = {
  never: (f) => `lights "${f.name}", which never runs here: ${f.text}`,
  both: (f) => `"${f.name}" lights both sides, only one runs: ${f.text}`,
  early: (f) => `${f.name} ${f.text}`,
  apart: (f) => `${f.name} ${f.text}`,
  broken: (f) => `the check stopped: ${f.text}`,
}
const key = (slug, way, kind, name) => `${slug} ${way} ${kind} ${name}`, allowed = new Map(), told = new Set()
for (const [slug, list] of Object.entries(ON_PURPOSE)) for (const { way, kind, name = '', why } of list) {
  if (!why || !SAYS[kind]) wrong.push(`lit-on-purpose.mjs, ${slug}: ${why ? `there is no kind "${kind}"` : 'the reason is missing'}`)
  allowed.set(key(slug, way, kind, name), false)
}
for (const f of finds.filter((x) => x.kind !== 'long').sort((a, b) => a.slug.localeCompare(b.slug) || a.way - b.way || a.ex - b.ex || a.step - b.step)) {
  const k = key(f.slug, f.way, f.kind, f.name)
  if (allowed.has(k)) allowed.set(k, true)
  else if (!told.has(k)) { told.add(k); wrong.push(`${f.slug}, way ${f.way}, example ${f.ex}${f.step ? `, step ${f.step}` : ''}: ${SAYS[f.kind](f)}`) }
}
for (const [k, met] of allowed) if (!met && asked.some((p) => k.startsWith(`${p.slug} `))) wrong.push(`lit-on-purpose.mjs: "${k}" is not needed any more`)

// A run may be too long to follow, but not every run of an approach.
const long = finds.filter((f) => f.kind === 'long'), calls = new Map(jobs.map((j) => [`${j.slug} ${j.way}`, j.calls.length]))
for (const f of long) { const k = `${f.slug} ${f.way}`; calls.set(k, calls.get(k) - 1); if (!calls.get(k)) wrong.push(`${f.slug}, way ${f.way}: every example is too long to compare. One needs to be shorter`) }

const seconds = ((Date.now() - began) / 1000).toFixed(0)
if (wrong.length) { console.error(wrong.join('\n')); console.error(`${wrong.length} places where steps and code do not fit (${seconds} s).`); process.exit(1) }
console.log(`${jobs.reduce((n, j) => n + j.calls.length, 0) - long.length} runs in Python, and their steps light the lines that ran${long.length ? `, ${long.length} more were too long to follow` : ''} (${seconds} s).`)
