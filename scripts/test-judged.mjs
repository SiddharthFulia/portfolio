// Does a solution in each language get what it should, and does its answer come back as it is?
// Everything here runs through the real compilers, one program for each case, as on the server.
//
//   COMPILERS=<folder> LANES=2 node scripts/test-judged.mjs [languages] [--only=part of a name]
//   node scripts/test-judged.mjs cpp,java --starters     also compiles the empty solution of every shape of problem
//   … --starters=all                                     … of every problem
//
// In the room of the server (Linux, a folder of sid-be), all versions of a language or those named:
//   ROOM=<path to services/judge/room.js> node scripts/test-judged.mjs rust,go --versions[=1.26,2021]
// The usual version gets everything, each other one a few cases that touch all parts.
//
// A language whose compiler is not on this machine is named at the end, never passed over in silence.
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { LANGUAGES } from '../src/algorithms/code/languages.js'
import { JUDGED, reader, timeOf } from '../src/algorithms/code/judged.js'
import { starter } from '../src/algorithms/code/starters.js'
import { sameAnswer } from '../src/algorithms/code/values.js'
import { FIXTURES } from './algorithms/fixtures.mjs'
import { CLOCK, ECHO, FAULTS, HABITS, MEMORY, MISSING, PRINTS, SPELLING, SWEEP, TASKS, VALUES } from './algorithms/judged-cases.mjs'
import { runInRoom } from './algorithms/judged-room.mjs'
import { canRun, checksTypes, runJudged } from './algorithms/judged-run.mjs'

const args = process.argv.slice(2), only = args.find((a) => a.startsWith('--only='))?.slice(7), asked = args.find((a) => !a.startsWith('--'))?.split(',')
const ROOM = process.env.ROOM && await import(pathToFileURL(path.resolve(process.env.ROOM))), state = ROOM && await ROOM.state()
const langs = (asked ?? LANGUAGES.map((l) => l.id)).filter((l) => JUDGED.includes(l)), ready = (l) => (ROOM ? state.ok && state.languages[l]?.length > 0 : canRun(l)), away = langs.filter((l) => !ready(l)), here = langs.filter(ready)
// undefined stands for the usual version
const named = args.find((a) => a.startsWith('--version'))?.split('=')[1]?.split(','), versions = (l) => (named ?? (ROOM && args.includes('--versions') ? state.languages[l] : [])).filter((v) => !ROOM || state.languages[l].includes(v))
const FEW = /^(echo-(string|long|double|int\[\]\[\]|string\[\]|char)|mirror|front|ring|shelf|fixture-stays( spoils)?|faults|spelling|missing|memory-50|sweep|clock|prints|values|habit-.*)$/
const begin = performance.now(), jobs = [], bad = []
const add = (job) => { if (!only || job.key.includes(only)) jobs.push(job) }
const right = (p, skip = () => false) => (r, i) => (r.error === undefined && (skip(i) || sameAnswer(p, r.out, p.examples[i].out, p.examples[i].in)) ? null : `test ${i + 1} should give ${JSON.stringify(p.examples[i].out)}`)

for (const lang of here) for (const version of [undefined, ...versions(lang)]) {
  const at = version ? `${lang} ${version}` : lang, put = (job) => { if (!version || FEW.test(job.key)) add({ ...job, key: `${at} ${job.key}`, lang, version }) }
  for (const { p, code } of [...ECHO, ...TASKS]) put({ key: p.slug, p, code: code(lang), inputs: p.examples.map((e) => e.in), want: right(p) })
  for (const h of HABITS) if (h.lang === lang) put({ key: h.p.slug, p: h.p, code: h.code, inputs: h.p.examples.map((e) => e.in), want: right(h.p) })
  for (const p of FIXTURES) {
    const code = p.approaches[0].code[lang], inputs = p.examples.map((e) => e.in)
    if (code) put({ key: p.slug, p, code, inputs, want: right(p) })
    if (p.spoils?.[lang]) put({ key: `${p.slug} spoils`, p, code: p.spoils[lang], inputs, want: (r) => (r.changed ? null : 'an argument has changed, and nobody says so') })
  }
  // The room's number can be too small: 41 to 42.5 MB were seen for 50 in half of the versions, 40 in Kotlin, and nobody
  // knows yet where the rest stands. And JavaScript really holds more than the program asked for until it sweeps: 79 for 50.
  const more = /^(js|ts)$/.test(lang) ? 35 : 4, less = /^(c|cpp|rust|go|python)$/.test(lang) && !/pypy/i.test(version ?? '') ? 10 : 15
  if (ROOM) MEMORY.sizes.forEach((mb) => put({ key: `memory-${mb}`, p: MEMORY.p, code: MEMORY.code[lang], inputs: [{ mb }], want: (r) => (mb > 256 ? (r.fault === 'memory' ? null : 'should be too much memory') : r.out !== mb ? 'should fit' : r.memory < Math.min(mb * 0.95 - 5, mb - less) || r.memory > mb * 1.25 + (mb ? more : 4) ? `should need about ${mb} MB` : null) }))
  if (SWEEP.code[lang]) put({ key: 'sweep', p: SWEEP.p, code: SWEEP.code[lang], inputs: SWEEP.sizes.map((mb) => ({ mb })), want: (r) => (r.out !== 0 ? 'what the tests before have left is still there' : ROOM && r.memory > 2 * SWEEP.sizes[0] ? `needed ${r.memory} MB` : null) })
  // A busy computer may hold a program up. In the room the processor's time says so, and is asked as well:
  // a program that looks at the clock for 40 ms had the processor for 30 to 40 of them, and that is what counts.
  // It is some milliseconds however long a call takes, so 150 ms and a whole second are as exact as they should be.
  put({ key: 'clock', p: CLOCK.p, code: CLOCK.code[lang], inputs: CLOCK.times.map((ms) => ({ ms })), want: (r, i) => (r.out === CLOCK.times[i] && r.ms > CLOCK.times[i] * 0.97 - (ROOM ? 12 : 1) && r.ms < CLOCK.times[i] * 1.03 + (ROOM ? 5 : 40) ? null : `should take ${CLOCK.times[i]} ms`) })
  // What takes 0.9 of its time is in time and what takes 1.3 of it is not, every time. The program looks at the clock and
  // the processor's time counts, so on a full computer 1.3 can rightly be in time: outside the room it is 1.9.
  const over = ROOM ? 1300 : 1900
  if (!version) put({ key: 'limit', p: CLOCK.p, code: CLOCK.code[lang], inputs: [900, over, 900, over, 900, over].map((ms) => ({ ms })), ms: 1000, want: (r, i) => (i % 2 ? (r.fault === 'slow' ? null : `${over / 1000} seconds should be too slow`) : r.out === 900 ? null : '0.9 seconds should be in time') })
  // In the room what was printed before the end is there too, also when the time ran out.
  put({ key: 'faults', p: FAULTS.p, code: FAULTS.code[lang], inputs: FAULTS.inputs, ms: 1500, want: (r, i) => (!FAULTS.wants[i](r, (r) => !ROOM || /caf\u00e9/.test(r.printed)) ? `kind ${i} is told wrongly` : i === 1 && FAULTS.line[lang] && r.line !== FAULTS.line[lang] ? `the mistake is in line ${FAULTS.line[lang]}` : i === 1 && lang === 'csharp' && (r.line || !/BreakIt/.test(r.text)) ? 'should name the method' : null) })
  if (lang === 'js') put({ key: 'values', p: PRINTS.p, code: `${VALUES.code}\nfunction tellAll(n) { showAll(); return n }`, inputs: [{ n: 0 }], want: (r) => (r.printed?.trim() === VALUES.text ? null : `should print ${VALUES.text}`) })
  put({ key: 'prints', p: PRINTS.p, code: PRINTS.code[lang], inputs: PRINTS.sizes.map((n) => ({ n })), want: (r, i) => (r.out !== PRINTS.sizes[i] ? 'does not come to its end' : r.printed?.replace(/\r/g, '') !== PRINTS.text(r.out) ? `${PRINTS.sizes[i]} lines do not arrive as they were printed` : null) })
  put({ key: 'spelling', p: FAULTS.p, code: SPELLING[lang], inputs: FAULTS.inputs.slice(0, 1), want: (r) => (r.fault === 'compile' && r.line === 3 ? null : 'should be a mistake in line 3') })
  if (ROOM || checksTypes(lang)) put({ key: 'missing', p: FAULTS.p, code: MISSING[lang], inputs: FAULTS.inputs.slice(0, 1), want: (r) => (r.fault === 'missing' || (r.fault === 'compile' && (r.ours || r.line === undefined)) ? null : 'should say that the function is missing') })
}
if (args.some((a) => a.startsWith('--starters'))) {
  const root = new URL('../src/algorithms/problems/', import.meta.url), all = process.env.STARTERS ? JSON.parse(readFileSync(process.env.STARTERS, 'utf8')) : []
  if (!all.length) for (const s of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory())) for (const f of readdirSync(new URL(`${s.name}/`, root)).filter((n) => n.endsWith('.js'))) all.push({ slug: f.slice(0, -3), ...(await import(new URL(`${s.name}/${f}`, root))).default })
  const seen = new Set(), typesOf = ({ call }) => JSON.stringify([Object.values(call.takes).map((t) => [t.type, t.stays]).sort(), call.gives, Object.values(call.does ?? {}).map((d) => [Object.values(d.takes ?? {}), d.gives])])
  for (const p of all) {
    if (!args.includes('--starters=all') && seen.size === seen.add(typesOf(p)).size) continue // one of each shape is enough
    for (const lang of here) add({ key: `${lang} ${p.slug} empty`, p, lang, code: starter(lang, p), inputs: [p.examples[0].in], want: (r) => (r.fault === 'compile' || r.fault === 'missing' ? 'the empty solution does not compile' : null) })
  }
}

/* ── What a program says arrives in pieces of any size, between all that the solution prints ── */
{
  const token = 'abcdefghijklmnopqrstuvwx', p = ECHO[0].p
  const text = `loading\n@${token} ready\nhello\n@${token}x no\n\n@${token} 1500 2000 =[1,2]\n\r\n@${token} 1 2 ~nums\r\nlast words\n@${token} 7 8 !error 3 "a \\"b\\""\n${'p'.repeat(30000)}\n@${token} 1 1 =${JSON.stringify(Array(9000).fill(123456))}\ncut off`
  const all = (size) => { const r = reader(p, token), out = []; for (let i = 0; i < text.length; i += size) out.push(...r.push(text.slice(i, i + size))); return [...out, ...r.end()] }
  const whole = all(1e9), { length } = JSON.stringify(whole)
  if (whole.map((e) => e.kind).join() !== 'ready,test,test,test,test,rest' || whole[1].out.length !== 2 || whole[2].changed !== 'nums' || whole[3].line !== 3 || whole[3].text !== 'a "b"' || whole[4].out.length !== 9000 || whole[5].printed.trim() !== 'cut off') bad.push(`reader: reads it wrongly, ${JSON.stringify(whole).slice(0, 300)}`)
  for (const size of [1, 7, 26, 27, 28, 29, 1000]) if (JSON.stringify(all(size)).length !== length) bad.push(`reader: pieces of ${size} letters give something else`)
  // 30 ms on the clock, of which the processor worked 20; and a clock that says less than the processor
  if (timeOf({ wall: 30, whole: 60 }, 40) !== 20 || timeOf({ wall: 30, whole: 31 }, 31) !== 30) bad.push('timeOf: counts what the solution did not do')
}

const got = await (ROOM ? runInRoom(ROOM, jobs) : runJudged(jobs))
let answers = 0
for (const { key, want } of jobs) got.get(key).forEach((r, i) => { answers++; const no = want(r, i); if (no) bad.push(`${key}: ${no}, got ${JSON.stringify(r).slice(0, 300)}`) })
const wrong = new Set(bad.map((t) => t.split(':')[0]))
for (const key of [...wrong].slice(0, 25)) console.log(`✗ ${bad.find((t) => t.startsWith(`${key}:`))}`)
console.log(`${jobs.length} programs in ${here.length} languages (${here.join(', ')}), ${answers} answers, ${((performance.now() - begin) / 1000).toFixed(1)} s`)
const mid = (list) => [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0
console.log(here.flatMap((l) => [undefined, ...versions(l)].map((v) => { const of = jobs.filter((j) => j.lang === l && j.version === v).map((j) => got.get(j.key)); return `${l}${v ? ` ${v}` : ''}: ${of.length} programs, compiled in ${Math.round(mid(of.map((g) => g.compileMs)))} ms (the middle of all)${ROOM ? ` with ${Math.round(Math.max(...of.map((g) => g.compileMemory)))} MB, ready after ${Math.round(mid(of.flatMap((g) => g.starts)))} ms, a program has ${mid(of.flatMap((g) => g.map((r) => r.memory).filter(Boolean))).toFixed(1)} MB` : ''}` })).join('\n'))
const wide = jobs.filter((j) => j.key.endsWith(' prints')).map((j) => `${j.key.replace(' prints', '')} ${got.get(j.key)[1]?.ms?.toFixed?.(1)}`)
if (wide.length) console.log(`${PRINTS.sizes[1]} printed lines, ms: ${wide.join(' · ')}`)
if (away.length) console.log(`Not on this machine: ${away.join(', ')}`)
// A room without its languages, or a name that fits nothing, must not look like a proof.
if (!jobs.length) bad.push('Nothing ran.')
if (ROOM) for (const l of away) bad.push(`${l}: not there`)
if (!jobs.length || (ROOM && away.length)) console.log('This is no proof: something that was asked for did not run.')
console.log(bad.length ? `${bad.length} wrong` : 'All right.')
process.exitCode = bad.length ? 1 : 0
