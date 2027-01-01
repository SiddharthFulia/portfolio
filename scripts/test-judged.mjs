// Does a solution in each language get what it should, and does its answer come back as it is?
// Everything here runs through the real compilers, one program for each case, as on the server.
//
//   COMPILERS=<folder> LANES=2 node scripts/test-judged.mjs [languages] [--only=part of a name]
//   node scripts/test-judged.mjs cpp,java --starters     also compiles the empty solution of every problem
//
// A language whose compiler is not on this machine is named at the end, never passed over in silence.
import { readdirSync } from 'node:fs'
import { LANGUAGES } from '../src/algorithms/code/languages.js'
import { JUDGED } from '../src/algorithms/code/judged.js'
import { starter } from '../src/algorithms/code/starters.js'
import { sameAnswer } from '../src/algorithms/code/values.js'
import { FIXTURES } from './algorithms/fixtures.mjs'
import { ECHO, FAULTS, HABITS, MISSING, SPELLING, TASKS } from './algorithms/judged-cases.mjs'
import { canRun, runJudged } from './algorithms/judged-run.mjs'

const args = process.argv.slice(2), only = args.find((a) => a.startsWith('--only='))?.slice(7), version = args.find((a) => a.startsWith('--version='))?.slice(10), asked = args.find((a) => !a.startsWith('--'))?.split(',')
const langs = (asked ?? LANGUAGES.map((l) => l.id)).filter((l) => JUDGED.includes(l)), away = langs.filter((l) => !canRun(l)), here = langs.filter((l) => !away.includes(l))
const begin = performance.now(), jobs = [], bad = []
const add = (job) => { if (!only || job.key.includes(only)) jobs.push(job) }
const right = (p, skip = () => false) => (r, i) => (r.error === undefined && (skip(i) || sameAnswer(p, r.out, p.examples[i].out, p.examples[i].in)) ? null : `test ${i + 1} should give ${JSON.stringify(p.examples[i].out)}`)

for (const lang of here) {
  for (const { p, code } of [...ECHO, ...TASKS]) add({ key: `${lang} ${p.slug}`, p, lang, version, code: code(lang), inputs: p.examples.map((e) => e.in), want: right(p) })
  for (const h of HABITS) if (h.lang === lang) add({ key: `${lang} ${h.p.slug}`, p: h.p, lang, version, code: h.code, inputs: h.p.examples.map((e) => e.in), want: right(h.p) })
  for (const p of FIXTURES) {
    const code = p.approaches[0].code[lang], inputs = p.examples.map((e) => e.in)
    if (code) add({ key: `${lang} ${p.slug}`, p, lang, version, code, inputs, want: right(p) })
    if (p.spoils?.[lang]) add({ key: `${lang} ${p.slug} spoils`, p, lang, version, code: p.spoils[lang], inputs, want: (r) => (r.changed ? null : 'an argument has changed, and nobody says so') })
  }
  add({ key: `${lang} faults`, p: FAULTS.p, lang, version, code: FAULTS.code[lang], inputs: FAULTS.inputs, ms: 1500, want: (r, i) => (!FAULTS.wants[i](r) ? `kind ${i} is told wrongly` : i === 1 && FAULTS.line[lang] && r.line !== FAULTS.line[lang] ? `the mistake is in line ${FAULTS.line[lang]}` : null) })
  add({ key: `${lang} spelling`, p: FAULTS.p, lang, version, code: SPELLING[lang], inputs: FAULTS.inputs.slice(0, 1), want: (r) => (r.fault === 'compile' && r.line === 3 ? null : 'should be a mistake in line 3') })
  add({ key: `${lang} missing`, p: FAULTS.p, lang, version, code: MISSING[lang], inputs: FAULTS.inputs.slice(0, 1), want: (r) => (r.fault === 'missing' || (r.fault === 'compile' && (r.ours || r.line === undefined)) ? null : 'should say that the function is missing') })
}
if (args.includes('--starters')) {
  const root = new URL('../src/algorithms/problems/', import.meta.url)
  for (const s of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory())) for (const f of readdirSync(new URL(`${s.name}/`, root)).filter((n) => n.endsWith('.js'))) {
    const p = { slug: f.slice(0, -3), ...(await import(new URL(`${s.name}/${f}`, root))).default }
    for (const lang of here) add({ key: `${lang} ${p.slug} empty`, p, lang, version, code: starter(lang, p), inputs: [p.examples[0].in], want: (r) => (r.fault === 'compile' || r.fault === 'missing' ? 'the empty solution does not compile' : null) })
  }
}

const got = await runJudged(jobs)
let answers = 0
for (const { key, want } of jobs) got.get(key).forEach((r, i) => { answers++; const no = want(r, i); if (no) bad.push(`${key}: ${no}, got ${JSON.stringify(r).slice(0, 300)}`) })
const named = new Set(bad.map((t) => t.split(':')[0]))
for (const key of [...named].slice(0, 25)) console.log(`✗ ${bad.find((t) => t.startsWith(`${key}:`))}`)
console.log(`${jobs.length} programs in ${here.length} languages (${here.join(', ')}${version ? `, ${version}` : ''}), ${answers} answers, ${((performance.now() - begin) / 1000).toFixed(1)} s`)
console.log(here.map((l) => { const of = jobs.filter((j) => j.lang === l); return `${l}: ${of.length} programs, ${Math.round(of.reduce((s, j) => s + got.get(j.key).compileMs, 0) / of.length)} ms to compile` }).join('\n'))
if (away.length) console.log(`Not on this machine: ${away.join(', ')}`)
console.log(bad.length ? `${bad.length} wrong` : 'All right.')
process.exitCode = bad.length ? 1 : 0
