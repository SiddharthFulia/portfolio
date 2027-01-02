// Java and C++ go to a public compiler service as long as our own server has no judge, and the
// large tests are made smaller for it (src/algorithms/code/fit.js). Two things have to stay true:
// within one press every test has a name of its own, because the page knows a test by it, and
// every test has the right answer to its own input, also after a press in the other language.
//
//   node scripts/test-algorithm-names.mjs              all problems, about twenty minutes
//   node scripts/test-algorithm-names.mjs <slugs>      only these
//   node scripts/test-algorithm-names.mjs --every=9    every ninth
//   LANES=2 …                                          how many at once
//
// Nothing is compiled and nobody is asked. A process that holds more than 1 GB ends itself.
import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'
import { allProblems } from './algorithms/files.mjs'
import { runJs } from './algorithms/run-code.mjs'
import { testsFor } from '../src/algorithms/code/fit.js'
import { withoutMarks } from '../src/algorithms/code/languages.js'
import { keyOf, testsOf } from '../src/algorithms/code/tests.js'

const LANES = +process.env.LANES || 2, PART = 10, every = +(process.argv.find((a) => a.startsWith('--every='))?.slice(8) ?? 1)
const named = process.argv.slice(2).filter((a) => !a.startsWith('--')), all = (await allProblems()).filter((p, i) => (named.length ? named.includes(p.slug) : i % every === 0)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** What is wrong with one problem: a press in Java, then one in C++, with the answers kept as the page keeps them. */
async function look(p) {
  const bad = [], kept = new Map(), best = p.approaches.at(-1), js = withoutMarks(best.code.js).text, count = { programs: 0, smaller: 0 }
  const run = (list) => runJs(p, js, list.map((t) => structuredClone(t.input)), { ms: 20000 }).map((r) => r.out)
  const answers = async (list) => {
    const open = list.filter((t) => t.want === undefined && !kept.has(keyOf(t)))
    if (open.length) run(open).forEach((out, i) => kept.set(keyOf(open[i]), out))
    return list.map((t) => (t.want === undefined ? { ...t, want: kept.get(keyOf(t)) } : t))
  }
  for (const lang of ['java', 'cpp']) {
    const list = await testsFor(lang, p, withoutMarks(best.code[lang]).text, testsOf(p), answers)
    if (!list) { bad.push(`${lang}: the tests do not fit into one program`); continue }
    const names = new Set(), small = list.filter((t) => t.from), own = run(small)
    for (const t of list) { if (names.has(t.name)) bad.push(`${lang}: two tests are called "${t.name}"`); names.add(t.name) }
    // Where several answers are right, the question itself says whether this one is.
    const right = (out, t) => (typeof p.same === 'function' ? p.same(out, t.want, t.input) : same(out, t.want))
    small.forEach((t, i) => { if (own[i] === undefined || !right(own[i], t)) bad.push(`${lang}: "${t.name}" has the answer of another test`) })
    count.programs++; count.smaller += small.length
  }
  return { bad, ...count }
}

if (process.send) {
  new Worker(`setInterval(() => { if (process.memoryUsage().rss > 1e9) { require('fs').writeSync(2, 'A process held more than 1 GB and has ended itself.\\n'); process.kill(process.pid, 'SIGKILL') } }, 50)`, { eval: true }).unref()
  process.on('message', async (from) => {
    for (const p of all.slice(from, from + PART)) process.send({ slug: p.slug, ...(await look(p).catch((e) => ({ bad: [String(e)], programs: 0, smaller: 0 }))) })
    process.disconnect()
  })
} else {
  let at = 0, programs = 0, smaller = 0, wrong = 0
  const left = new Set(all.map((p) => p.slug))
  // A new process for every ten, so that none of them gathers what the ones before it have left.
  const ten = (from) => new Promise((go) => {
    const child = fork(fileURLToPath(import.meta.url), process.argv.slice(2), { execArgv: ['--max-old-space-size=700'] })
    child.on('message', (m) => {
      left.delete(m.slug); programs += m.programs; smaller += m.smaller
      if (m.bad.length && ++wrong <= 20) console.log(`✗ ${m.slug}: ${m.bad.slice(0, 3).join('; ')}`)
    })
    child.on('exit', go)
    child.send(from)
  })
  await Promise.all(Array.from({ length: LANES }, async () => { while (at < all.length) { const from = at; at += PART; await ten(from) } }))
  console.log(`${all.length - left.size} problems, ${programs} programs in Java and C++, ${smaller} tests made smaller`)
  if (left.size) console.log(`Not looked at: ${[...left].slice(0, 20).join(' ')}`)
  const fine = !wrong && !left.size && all.length > 0
  console.log(fine ? 'All right.' : `${wrong} problems are wrong.`)
  process.exitCode = fine ? 0 : 1
}
