// Java and C++ go to a public compiler service as long as our own server has no judge, and the
// large tests are made smaller for it (src/algorithms/code/fit.js). Two things have to stay true:
// within one press every test has a name of its own, because the page knows a test by it, and
// every test has the right answer to its own input, also after a press in the other language.
//
//   node scripts/test-algorithm-names.mjs              all problems, about ten minutes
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
const all = (await allProblems()).filter((_, i) => i % every === 0), same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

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
    small.forEach((t, i) => { if (own[i] === undefined || !same(own[i], t.want)) bad.push(`${lang}: "${t.name}" has the answer of another test`) })
    count.programs++; count.smaller += small.length
  }
  return { bad, ...count }
}

if (process.send) {
  new Worker(`setInterval(() => { if (process.memoryUsage().rss > 1e9) { require('fs').writeSync(2, 'A process held more than 1 GB and has ended itself.\\n'); process.kill(process.pid, 'SIGKILL') } }, 50)`, { eval: true }).unref()
  process.on('message', async (from) => {
    for (const p of all.slice(from, from + PART)) process.send({ slug: p.slug, ...(await look(p).catch((e) => ({ bad: [String(e)], programs: 0, smaller: 0 }))) })
    process.send({ next: true })
  })
  process.send({ next: true })
} else {
  let at = 0, done = 0, programs = 0, smaller = 0, wrong = 0
  await Promise.all(Array.from({ length: LANES }, () => new Promise((go) => {
    const child = fork(fileURLToPath(import.meta.url), process.argv.slice(2))
    child.on('message', (m) => {
      if (m.next) { if (at < all.length) { child.send(at); at += PART } else child.disconnect(); return }
      done++; programs += m.programs; smaller += m.smaller
      if (m.bad.length && ++wrong <= 20) console.log(`✗ ${m.slug}: ${m.bad.slice(0, 3).join('; ')}`)
    })
    child.on('exit', go)
  })))
  console.log(`${done} problems, ${programs} programs in Java and C++, ${smaller} tests made smaller`)
  if (done < all.length) console.log(`${all.length - done} problems were not looked at.`)
  console.log(wrong || done < all.length ? `${wrong} problems are wrong.` : 'All right.')
  process.exitCode = wrong || done < all.length ? 1 : 0
}
