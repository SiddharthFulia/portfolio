// Is every problem of the algorithm library complete, and is all of it right?
//
//   COMPILERS=<folder> node scripts/test-algorithms.mjs            all problems
//   … node scripts/test-algorithms.mjs pair-with-given-sum greedy  some: slugs, sections or files
//   … node scripts/test-algorithms.mjs --changed                   what git sees as new or changed
//   --no-compile   leaves out Java and C++
//   --rest         what --quick leaves out, and nothing that it has looked at: time, and the other languages. Both together
//                  prove a question, but for what compares it with all others
//   --quick        a look in a few seconds: JavaScript only, and nothing about time. It proves nothing
//   LANES=4 …      fewer programs at once, when others need this machine too
//   --show         prints the steps of the first example, and which tests find each wrong answer
//   --catches      prints the wrong answers that each hidden test finds, to paste into `catches`
//   --find         rolls 600 small inputs and prints for each wrong answer the shortest it fails on, first those that no other fails on
//   --slips        puts small slips into the best solution and names those that no hidden test notices
//   --times        prints how long each approach takes for each large test
//   --loud         with the tasks made up for this script, one of them prints and fails all the time
//
// For each approach: the examples and small hidden tests in every language, 200 random
// inputs in JavaScript and Python and 24 in Java and C++, compared with the simplest
// approach; the steps end with the right answer and never point outside their data; the
// work grows as the stated time says. The hidden tests reach every number in the limits
// and the least and most of every field, in time, and what `catches` says about them is
// true. The wrong answers people give fail, the most common one at a sample, and a hidden
// test finds each of them. <folder> holds gcc/ (w64devkit) and jdk/, unpacked. At most
// four of these scripts compile at the same time.
import { EACH } from './algorithms/limited.mjs'
import { execFileSync, fork } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Worker } from 'node:worker_threads'
import { dice, parse, problemWith, sameAnswer, typed } from '../src/algorithms/code/values.js'
import { testsFor } from '../src/algorithms/code/fit.js'
import { program } from '../src/algorithms/code/programs.js'
import { starter } from '../src/algorithms/code/starters.js'
import { STANDARD, withoutMarks } from '../src/algorithms/code/languages.js'
import { PICTURES } from '../src/algorithms/pictures.js'
import { SECTIONS } from '../src/algorithms/sections.js'
import { isRight, slowOn, testsOf } from '../src/algorithms/code/tests.js'
import { ROOM } from '../src/algorithms/code/room.js'
import { guard } from '../src/algorithms/code/guard.js'
import { LIMITS, limitsOf } from '../src/algorithms/run/limits.js'
import { checkDrawing, checkState } from '../src/algorithms/scene/check.js'
import { rowsOf } from '../src/algorithms/scene/layouts/index.js'
import { powerOf } from '../src/algorithms/cost.js'
import { MOST_STEPS, runSteps } from '../src/algorithms/scene/run.js'
import { spell } from '../src/algorithms/scene/words.js'
import { arrange, beside } from '../src/algorithms/ui/fit.js'
import { checkText, holeIn } from './algorithms/check-text.mjs'
import { beside as besideOthers, compare } from './algorithms/compare.mjs'
import { allProblems, problemFiles } from './algorithms/files.mjs'
import { NO_ROOM, TRIES, noRoom, roomAgain } from './algorithms/full.mjs'
import { FIXTURES, LOUD, WIDE } from './algorithms/fixtures.mjs'
import { SURE, checkReach, claimsOf, makeTests, rolled, timeComplaint } from './algorithms/hidden.mjs'
import { runJudged } from './algorithms/judged-run.mjs'
import { slips } from './algorithms/mutants.mjs'
import { tidy, LANES, compilers, countWork, runCpp, runJava, runJs, runJsAll, runPython, turnToCompile } from './algorithms/run-code.mjs'

const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--'))), names = args.filter((a) => !a.startsWith('--'))
const began = Date.now(), problems = [], quick = flags.has('--quick'), onlyRest = flags.has('--rest')
const fail = (slug, text) => problems.push([slug, text])
const root = fileURLToPath(new URL('..', import.meta.url))

const isNamed = (p) => names.some((n) => n === p.slug || n === p.section || p.file.endsWith(n.replaceAll('\\', '/').replace(/^.*problems\//, '/')))
const files = problemFiles(), slugs = new Set(files.map((p) => p.slug))
const changed = flags.has('--changed') ? execFileSync('git', ['status', '--porcelain', '-uall', 'src/algorithms/problems'], { cwd: root, encoding: 'utf8' }).split('\n').map((l) => l.slice(3).trim()) : null
// A thousand files and more take ten seconds to open and several hundred MB. So only those that are asked for are open here,
// and another process compares them with the others. A quick look compares them with none.
const asked = await allProblems(files.filter((p) => changed ? changed.some((f) => p.file.endsWith(f) && f) : !names.length || isNamed(p)))
for (const n of names) if (!asked.some((p) => p.slug === n || p.section === n || n.includes(p.slug))) fail(n, 'there is no such problem or section')
if (!asked.length) { console.log('Nothing to check.'); process.exit(problems.length ? 1 : 0) }

const others = asked.length === files.length || ((quick || onlyRest) && names.length) ? null : compare(asked.map((p) => p.slug))
others?.catch(() => {}) // said where it is waited for

/* ── A file on its own: it is served as it is (algorithms/plugin.mjs) ── */
for (const p of asked) if (/^import\b/m.test(readFileSync(p.file, 'utf8').split('export default')[0])) fail(p.slug, 'imports something. A problem file has to stand alone')

/* ── The drawings of the sections ── */
for (const { id } of SECTIONS) {
  const { states, ...view } = PICTURES[id] ?? {}
  for (const t of states ? [...states.flatMap((s) => checkState(view.type, s)), ...checkDrawing(view, states, 300)] : ['is missing']) fail(`section ${id}`, `its drawing: ${t}`)
}

/* ── The fields and the texts ── */
const sound = asked.filter((p) => { const found = checkText(p, slugs); found.forEach((t) => fail(p.slug, t)); return p.approaches?.every((a) => a.marks && a.steps) && p.call && p.examples })
for (const [slug, t] of others ? await others : besideOthers(asked, new Set(asked.map((p) => p.slug)))) fail(slug, t)

/* ── Wrong answers have to fail ── */
// By three tests or more, the first one by a sample, and each by a hidden test, which
// says so in `catches`. What `catches` says is looked at too.
const ENOUGH = 3
function checkWrong(p, tests, bad) {
  const first = p.approaches[0].code.js, best = p.approaches.at(-1).code.js, seen = new Map()
  // The simplest solution answers the small tests, the last one the large ones.
  const small = tests.filter((t) => !t.make), onSmall = (code, ms, greedy) => { const got = runJsAll(p, code, small.map((t) => t.input), { ms, greedy }); return new Map(small.map((t, i) => [t, got[i]])) }
  const simple = onSmall(first, 1500), wants = tests.map((t) => (t.group === 'sample' ? t.want : t.make ? runJs(p, best, [t.input], { ms: 6000 })[0].out : simple.get(t).out))
  if (quick) tests.forEach((t, i) => { // the proof says both as well, but only after minutes
    if (!t.make || wants[i] === undefined) return
    if (tooLong(t, wants[i])) bad(tooLong(t, wants[i]))
    const known = p.hidden?.find((h) => h.name === t.name)?.want?.(t.input)
    if (known !== undefined && !sameAnswer(p, wants[i], known, t.input)) bad(`“${t.name}”: \`want\` says ${spell(known).slice(0, 60)}, the last way gives ${spell(wants[i]).slice(0, 60)}`)
  })
  const named = new Map(tests.map((t) => [t, new Set()]))
  p.wrong.forEach((w, n) => {
    now(`${p.slug}, wrong answer “${w.name}”`)
    const say = (t) => bad(`wrong answer “${w.name}”: ${t}`)
    const [broken] = runJs(p, w.js, [tests[0].input], { ms: 500 })
    if (/SyntaxError|is not defined|is not a function/.test(broken.error)) return say(`the code does not run: ${broken.error}`)
    // One that never ends is not run on all of them. Too slow for a large test is not wrong.
    let late = 0
    const ran = onSmall(w.js, 500, true), got = [], found = tests.filter((t, i) => {
      if (late === ENOUGH || (t.make && late)) return false
      const r = t.make ? runJs(p, w.js, [t.input], { ms: 3000, greedy: true })[0] : ran.get(t), slow = /timed out/.test(r.error)
      late += slow
      if (!t.make) got.push(r.error ?? r.out)
      return slow ? !t.make : r.error || !sameAnswer(p, r.out, wants[i], t.input)
    })
    const all = JSON.stringify(got), near = tests.filter((t) => !t.make)
    if (seen.has(all)) say(`gives the same answers as “${seen.get(all)}” in every small test. Keep one of them`)
    seen.set(all, w.name)
    if (near.every((t) => found.includes(t))) say('is wrong in every test, nobody would hand that in. Take a mistake that is right for some inputs')
    if (!n && !found.some((t) => t.group === 'sample')) say('is the most common one and passes all samples. Change a sample so that it fails there')
    const hidden = found.filter((t) => t.group === 'hidden' && !rolled(t))
    for (const t of found) named.get(t).add(w.name)
    for (const t of tests) if (t.catches?.includes(w.name) && !found.includes(t)) say(`\`catches\` says that “${t.name}” finds it, but it ${late ? 'takes too long or ' : ''}is right there`)
    if (!found.length) say(`passes all ${tests.length} tests. Add samples or hidden tests that find it`)
    // Where a single input shows it, and that one is a sample, there can be no other. A roll may come to it again.
    else if (p.hidden && !hidden.length && !(w.why && found.filter((t) => !rolled(t)).length === 1)) say(`no hidden test finds it, only ${found.map((t) => t.name).join(', ')}. Make one that does`)
    else if (found.length < ENOUGH && !w.why) say(`only ${found.length === 1 ? 'one test finds' : `${found.length} tests find`} it: ${found.map((t) => t.name).join(', ')}. Add tests, or say in \`why\` why there cannot be more`)
    else if (found.length >= ENOUGH && w.why) say(`${found.length} tests find it, so \`why\` can go`)
    if (p.hidden && hidden.length && !tests.some((t) => t.catches?.includes(w.name))) say(`no hidden test names it in \`catches\`. These find it: ${hidden.map((t) => t.name).join(', ')}`)
    if (flags.has('--show')) console.log(`${n ? '' : `\n${p.slug}, wrong answers\n`}  ${w.name}: found by ${found.map((t) => t.name).join(', ')}`)
    return undefined
  })
  if (flags.has('--catches')) { console.log(`\n${p.slug}, which wrong answers each hidden test finds`); for (const [t, all] of named) if (t.group === 'hidden' && !rolled(t)) console.log(`  ${t.name}: ${all.size ? `['${[...all].join("', '")}']` : 'none'}`) }
  if (flags.has('--find')) {
    now(`${p.slug}, small inputs for each wrong answer`)
    const r = dice(77), rolls = [...new Map(Array.from({ length: 600 }, () => p.random(r)).map((x) => [JSON.stringify(x), x])).values()]
    const right = runJsAll(p, best, rolls), fails = p.wrong.map((w) => runJsAll(p, w.js, rolls).map((g, i) => g.error || !sameAnswer(p, g.out, right[i].out, rolls[i])))
    console.log(`\n${p.slug}, short inputs for each wrong answer`)
    p.wrong.forEach((w, n) => {
      const hits = rolls.map((x, i) => ({ x, i, alone: fails.every((f, m) => m === n || !f[i]) })).filter(({ i }) => fails[n][i]).sort((a, b) => b.alone - a.alone || JSON.stringify(a.x).length - JSON.stringify(b.x).length)
      console.log(`  ${w.name}: fails on ${hits.length} of ${rolls.length}`)
      for (const { x, i, alone } of hits.slice(0, 4)) console.log(`      ${JSON.stringify(x)}  right is ${spell(right[i].out)}${alone ? ', only this one fails' : ''}`)
    })
  }
  if (flags.has('--slips')) {
    now(`${p.slug}, slips in the best solution`)
    const { tried, unseen } = slips(p, tests, wants)
    console.log(`\n${p.slug}: ${tried} small slips in the best solution, ${tried - unseen.length} are found by a hidden test${unseen.length ? '. Not found, so look whether it is a mistake at all:' : '.'}`)
    for (const u of unseen) console.log(`  line ${u.at}, ${u.from} becomes ${u.to}:  ${u.line}`)
  }
  p.mistakes.forEach((m) => {
    const w = p.wrong.find((x) => x.name === m.wrong)
    if (!w || !m.shows) return
    const say = (t) => bad(`mistake “${m.title}”: ${t}`), no = problemWith(p.call, m.shows)
    if (no) return void say(`the input is not allowed by call: ${no}`)
    const [want] = runJs(p, first, [m.shows]), [got] = runJs(p, w.js, [m.shows], { ms: 500 })
    if (!got.error && sameAnswer(p, got.out, want.out, m.shows)) say(`“${w.name}” gives the right answer ${spell(got.out)} for ${spell(Object.values(m.shows))}, so this input does not show it`)
  })
}

/* ── The large tests: right, in time, or too slow as `catches` says ── */
// Only for named or changed files all approaches run in all languages, and the simpler
// ones get the time to prove the answers. Otherwise it is the last one that has to do it.
const thorough = names.length || changed
const PROOF = thorough ? 20000 : 1500, FIRST = Math.min(PROOF, 6000) // ms for an approach whose answer is needed, however slow it is for a visitor. The long time only when nothing else proves the answers
const SERVICE = 1000 // letters: more were stopped by the real compiler service
// Other programs on this machine make a good solution slow. What misses nothing but
// its time runs again when the rest is done, alone, and the best run counts.
const RUNS = 3
const MOST = LIMITS.answer * 2 / 3
const timeOf = (p, lang) => limitsOf(p, lang).time
const faster = (a, b) => (b?.out !== undefined && !(a?.out !== undefined && a.ms <= b.ms) ? b : a)
const claimed = (p, tests, langs) => claimsOf(p, tests, langs).filter((c) => (thorough && p.hidden) || c.way === p.approaches.length - 1)
async function largeRun(p, tests, way, ms) {
  const got = [], { memory } = limitsOf(p, 'js'), then = thorough && timeOf(p, 'js') * (way < p.approaches.length - 1 ? SURE : 1)
  for (let from = 0, most = Math.max(ms, then || 0), tries = 0; from < tests.length;) {
    // A process of its own: a Map that grows without end takes not only a worker with it but the process around it.
    const broken = await new Promise((done) => {
      const start = from, w = fork(new URL('./algorithms/large-run.mjs', import.meta.url), { execArgv: ['--stack-size=3900', `--max-old-space-size=${memory}`], serialization: 'advanced', stdio: ['ignore', 'ignore', 'pipe', 'ipc'] })
      let text = ''
      w.stderr.on('data', (d) => { if (text.length < 1e5) text += d })
      w.on('message', (m) => { got[start + m.i] = m; if ('most' in m) most = m.most }); w.on('error', (e) => done({ text: String(e) }))
      w.on('close', (code, signal) => done((code || signal) && { text, code, memory: /out of memory|Allocation failed|invalid table size/.test(text) }))
      w.send({ file: pathToFileURL(p.file).href, way, names: tests.slice(from).map((t) => t.name), ms: most, then })
    })
    if (!broken) break
    if (noRoom(broken.code, broken.text, broken.memory && 'memory')) { if (tries++ < TRIES) { await roomAgain(); continue } got.error = NO_ROOM; break }
    if (!broken.memory) { got.error = broken.text.split('\n').find((l) => /Error/.test(l)) ?? (broken.text.slice(0, 300) || 'the process ended by itself'); break }
    // The tests behind it get another one.
    from = got.length + 1
    got.push({ error: `more than the ${memory} MB it has`, fault: 'memory' })
  }
  return got
}
const tooLong = (t, out) => { const n = JSON.stringify(out ?? null).length; return n > MOST && `“${t.name}”: the answer has ${n.toLocaleString('en-US')} letters. The page takes ${LIMITS.answer.toLocaleString('en-US')} and a slower language writes more, so stay under ${MOST.toLocaleString('en-US')}: take a smaller size` }
/** One problem in JavaScript. Gives the right answer to each test. */
async function checkLarge(p, tests, runs) {
  const bad = (t) => fail(p.slug, t), last = p.approaches.length - 1, claims = claimed(p, tests, ['js'])
  const no = (c) => timeComplaint(p, c, runs[c.way][tests.indexOf(c.test)], runs[last][tests.indexOf(c.test)]?.out)
  for (let n = 1; n < RUNS; n++) for (const way of new Set(claims.filter((c) => !c.slow && no(c)?.late).map((c) => c.way))) {
    const again = await largeRun(p, tests, way, timeOf(p, 'js'))
    runs[way] = Object.assign(tests.map((_, i) => faster(runs[way][i], again[i])), { error: runs[way].error })
  }
  runs.forEach((r, way) => r.error && bad(`${p.approaches[way].id}, large tests: ${r.error}`))
  for (const c of claims) { const t = no(c); if (t) bad(t.text) }
  let proved = 0
  const open = []
  const wants = tests.map((t, i) => {
    const done = runs.map((r, way) => ({ way, ...r[i] })).filter((r) => r.out !== undefined), id = (r) => p.approaches[r.way].id, end = done.find((r) => r.way === last)
    if (!end) return undefined // said above
    if (tooLong(t, end.out)) bad(tooLong(t, end.out))
    for (const r of done) if (!sameAnswer(p, r.out, end.out, t.input) || !sameAnswer(p, end.out, r.out, t.input)) bad(`“${t.name}”: ${id(r)} gives ${spell(r.out).slice(0, 60)}, ${id(end)} gives ${spell(end.out).slice(0, 60)}`)
    const known = p.hidden?.find((h) => h.name === t.name).want?.(t.input)
    if (known !== undefined && !sameAnswer(p, end.out, known, t.input)) bad(`“${t.name}”: \`want\` says ${spell(known).slice(0, 60)}, ${id(end)} gives ${spell(end.out).slice(0, 60)}`)
    counts.answers += done.length
    if (done.length > 1 || known !== undefined) proved++
    else open.push(t.name)
    return end.out
  })
  if (thorough && open.length && !proved) bad(`only one approach gets through ${open.map((t) => `“${t}”`).join(', ')}, so nothing proves the answers. Add a made test of a size that a second approach can do in ${PROOF / 1000} seconds, or say with \`want\` what is known from how the input was made`)
  counts.unproved.push(...open.map((t) => `${p.slug}, ${t}`))
  return wants
}

/* ── The views of all steps, on a phone and on a wide screen ── */
const partsOf = (views, frames) => Object.entries(views).map(([name, view]) => ({ name, view, states: frames.map((f) => f.views[name]).filter(Boolean) }))
const drawn = (parts, random, typed) => parts.filter((p) => p.states.length).flatMap(({ name, view, states }) => [296, 700].flatMap((W) => checkDrawing(view, states, W, { random, typed, rows: view.type === 'row' ? rowsOf(parts) : undefined }).slice(0, 2).map((t) => `${name}: ${t}`)))
// The player finds a place for the drawing at every size, also where there is next to no room or none yet.
const SIZES = [[0, 0], [240, 60], [270, 560], [430, 700], [600, 90], [760, 300], [980, 640]]
const placed = (parts) => { try { for (const [wide, high] of SIZES) { arrange(parts, { wide, high, bar: 74, narrow: wide < 520, say: 'A sentence.', chips: [6], tones: [8] }); beside(parts, wide - 300, high) } return [] } catch (e) { return [`the player has no place for it: ${e.message}`] } }

/* ── Answers and steps, in JavaScript ── */
const jobs = { python: [], java: [], cpp: [] }
// A loop without end in steps, random or worst would hang this script without a word, and
// a list without end would take all its memory. A second thread watches: it names the
// place when 30 s of the processor are used up there, or when the script comes near to what it may take.
const watch = new Worker(`const { parentPort, workerData } = require('node:worker_threads'), fs = require('node:fs'); let place, since
const used = () => { const { user, system } = process.cpuUsage(); return (user + system) / 1e6 }
const end = (why) => { fs.writeSync(1, place + ': ' + why + '\\n'); process.kill(process.pid) }
parentPort.on('message', (at) => { place = at; since = used() })
setInterval(() => { if (place && used() - since > 30) end('does not come to an end. Is there a loop that never ends?'); if (place && process.memoryUsage.rss() > workerData * 1e6) end('too much memory, more than ' + workerData + ' MB. Is there a list, a Map or a Set that grows without end?') }, 100)`, { eval: true, workerData: Math.round(EACH * 0.75) })
watch.unref()
// What the step before left behind is no memory of this one.
const now = (at) => { tidy(); watch.postMessage(at) }
const counts = { answers: 0, steps: 0, unproved: [] }
const wantOf = new Map(), large = []
const inOthers = (p, a, inputs, named) => { for (const lang of ['python', 'java', 'cpp']) if (a.code[lang]) jobs[lang].push({ key: `${p.slug}/${a.id}`, p, a, inputs: lang === 'python' ? inputs : inputs.slice(0, named.length + 24) }) }
for (const p of sound) {
  now(`${p.slug}, random`)
  const bad = (t) => fail(p.slug, t), { call } = p
  const examples = p.examples.map((e) => e.in), special = (p.hidden ?? p.cases).filter((c) => c.in), cases = special.map((c) => c.in), named = [...examples, ...cases]
  const random = []
  for (let i = 0; i < 200; i++) { let x; try { x = p.random(dice(i + 1)) } catch (e) { bad(`random fails: ${e.message}`); break } random.push(x) }
  const odd = [...examples, ...random].find((x) => problemWith(call, x))
  if (odd) bad(`the input ${spell(Object.values(odd))} is not allowed by call: ${problemWith(call, odd)}`)
  // Without a judge the page makes the large tests smaller (code/fit.js), and one that looks for more different things than there are
  // would stand still in the tab of a visitor. The watcher above names the size. One that throws is fine: the page takes the next size.
  for (const t of testsOf(p)) if (t.make && t.size) for (let n = 5; n <= Math.min(120, t.size - 1); n++) { now(`${p.slug}, “${t.name}” with the size ${n}`); try { t.make(n) } catch { /* the next size */ } }
  // What is shown in a field must come out of it again.
  for (const x of examples) for (const [k, t] of Object.entries(call.takes)) { let back; try { back = parse(t.type, typed(t.type, x[k])) } catch (e) { back = e.message } if (JSON.stringify(back) !== JSON.stringify(x[k])) bad(`the field ${k} shows ${typed(t.type, x[k])} and reads it as ${JSON.stringify(back)}`) }
  const inputs = [...named, ...random]

  const unsaid = new Set(p.means), hear = (t) => { for (const w of unsaid) if (String(t).includes(w)) unsaid.delete(w) }
  p.texts.forEach(([, t]) => hear(t))

  // The question as a drawing
  if (!onlyRest) {
    now(`${p.slug}, asks`)
    const { frames, error } = runSteps(p.asks, examples[0]), say = (t) => bad(`asks: ${t}`)
    if (error) say(error.message)
    else if (frames.length < 3 || frames.length > 8) say(`${frames.length} steps, 3 to 8 are asked for`)
    frames.forEach((f, n) => {
      hear(f.say)
      if (typeof f.say !== 'string' || f.say.length < 8 || f.say.length > 170 || holeIn(p, f.say) || /!(?!=)/.test(f.say)) say(`step ${n + 1} says “${f.say}”`)
      for (const [name, state] of Object.entries(f.views)) if (frames[n - 1]?.views[name] !== state) checkState(p.asks.views[name].type, state).slice(0, 2).forEach((t) => say(`step ${n + 1}, ${name}: ${t}`))
    })
    if (!error) {
      const parts = partsOf(p.asks.views, frames)
      for (const { name, states } of parts) if (!states.length) say(`the view ${name} is never drawn`)
      drawn(parts).concat(placed(parts)).forEach((t) => say(t))
    }
    if (flags.has('--show')) { console.log(`\n${p.slug}, the question`); frames.forEach((f, n) => console.log(`${String(n + 1).padStart(3)} ${f.say}`)) }
  }

  // The tests a visitor's solution has to pass
  now(`${p.slug}, worst or random with a size`)
  const tests = makeTests(p, bad)
  checkReach(p, tests, bad)
  const big = tests.filter((t) => t.make)
  if (big.length && !quick) large.push([p, big])
  now(`${p.slug}, the simplest solution on the examples and the named cases. A case with many thousand entries belongs to large, there it has a time limit`)
  const simple = runJsAll(p, p.approaches[0].code.js, inputs, { ms: 1500 })
  const broken = simple.findIndex((r) => r.error)
  if (broken >= 0) { bad(`${p.approaches[0].id}, js: ${simple[broken].error} for ${spell(Object.values(inputs[broken]))}`); continue }
  const wants = inputs.map((x, i) => (i < examples.length ? p.examples[i].out : simple[i].out))
  wantOf.set(p, { inputs, wants })
  if (!onlyRest) checkWrong(p, tests, bad)
  const right = (got, i) => sameAnswer(p, got, wants[i], inputs[i])
  if (call.gives === 'bool') { const yes = wants.slice(named.length).filter(Boolean).length; if (Math.min(yes, random.length - yes) < random.length / 10) bad(`${yes} of ${random.length} random inputs give true. At least a tenth has to give each answer`) }
  else if (new Set(wants.map((w) => JSON.stringify(w))).size < 4) bad('the random inputs give fewer than four different answers')

  for (const a of p.approaches) {
    if (onlyRest) { inOthers(p, a, inputs, named); continue }
    const say = (t) => bad(`${a.id}: ${t}`)
    const got = runJsAll(p, a.code.js, inputs, { ms: 1500 })
    counts.answers += got.length
    const wrong = got.findIndex((r, i) => r.error || !right(r.out, i))
    if (wrong >= 0) say(`js gives ${got[wrong].error ?? spell(got[wrong].out)} for ${spell(Object.values(inputs[wrong]))}, not ${spell(wants[wrong])}`)

    // The steps
    const seen = { marks: new Set(), views: new Set(), states: {} }
    let told = 0
    for (let i = 0; i < Math.min(inputs.length, named.length + 40) && told < 4; i++) {
      if (problemWith(call, inputs[i])) continue // a case that is too large to draw
      now(`${p.slug}, steps of ${a.id} for ${spell(Object.values(inputs[i])).slice(0, 80)}`)
      const { frames, answer, error, tooLong } = runSteps(a, inputs[i]), of = `for ${spell(Object.values(inputs[i]))}`
      counts.steps += frames.length
      if (unsaid.size) frames.forEach((f) => hear(f.say))
      if (error) { say(`steps fail ${of}: ${error.message}`); told++; continue }
      if (tooLong) { say(`more than ${MOST_STEPS} steps ${of}`); told++; continue }
      if (!frames.length) { say(`no steps ${of}`); told++; continue }
      if (i < examples.length && (frames.length < (i ? 1 : 4) || frames.length > 90)) say(`${frames.length} steps for example ${i + 1}, ${i ? 1 : 4} to 90 are asked for`)
      if (answer === undefined || !right(answer, i)) { say(`steps end with ${spell(answer)} ${of}, not ${spell(wants[i])}`); told++ }
      frames.forEach((f, n) => {
        if (told >= 4) return
        const step = (t) => { say(`step ${n + 1} ${of}: ${t}`); told++ }
        if (typeof f.say !== 'string' || f.say.length < 8 || f.say.length > 170) step(`say has ${f.say?.length} letters, 8 to 170 are asked for`)
        else if (holeIn(p, f.say) || /!(?!=)/.test(f.say)) step(`it says “${f.say}”`)
        if (!f.at) step('at is missing')
        else for (const name of [f.at].flat()) { seen.marks.add(name); for (const lang of Object.keys(a.marks)) if (!a.marks[lang][name]) { step(`the ${lang} code has no line marked ${name}`); break } }
        for (const [name, state] of Object.entries(f.views)) { if (frames[n - 1]?.views[name] === state) continue; seen.views.add(name); checkState(a.views[name].type, state).slice(0, 2).forEach((t) => step(`${name}: ${t}`)) }
        for (const [k, v] of Object.entries(f.vars)) if (k.length > 16 || spell(v).length > 40) step(`the variable ${k} is too long to show`)
      })
      if (told) continue
      drawn(partsOf(a.views, frames), i >= named.length, i >= examples.length).concat(i < examples.length ? placed(partsOf(a.views, frames)) : []).forEach((t) => { say(`${of}, ${t}`); told++ })
      if (flags.has('--show') && !i) { console.log(`\n${p.slug}, ${a.id}`); frames.forEach((f, n) => console.log(`${String(n + 1).padStart(3)} ${[f.at].flat().join(' ').padEnd(9)} ${f.say}`)) }
    }
    for (const name of Object.keys(a.views)) if (!seen.views.has(name)) say(`the view ${name} is never drawn`)
    for (const [lang, lines] of Object.entries(a.marks)) for (const name of Object.keys(lines)) if (!seen.marks.has(name)) say(`no step uses the mark ${name} of the ${lang} code`)

    // The stated time
    const power = powerOf(a.time)
    if (a.growth === false && power !== null && !/[a-mo-zA-Z]/.test(a.time.slice(1).replace(/log|min|α/g, ''))) say(`growth: false is not for ${a.time}. It is for times with other letters than n`)
    if (p.worst && power !== null && a.growth !== false) {
      try {
        const sizes = power > 2.4 ? [24, 48] : power > 1.4 ? [120, 480] : [500, 4000]
        const [few, many] = sizes.map((n) => countWork(p, a.code.js, p.worst(n))), real = Math.log(many / few) / Math.log(sizes[1] / sizes[0])
        if (Math.abs(real - power) > 0.4) say(`says ${a.time}, but the work grows like n^${real.toFixed(2)} (${Math.round(few)} rounds for ${sizes[0]}, ${Math.round(many)} for ${sizes[1]})`)
      } catch (e) { say(`the growth could not be counted: ${e.message}`) }
    }
    inOthers(p, a, inputs, named)
  }
  now('')
  if (!onlyRest) for (const w of unsaid) if (/^(NaN|undefined)$/.test(w)) bad(`means: no text says ${w}, so it can go`)
  if (!p.worst && p.approaches.some((a) => powerOf(a.time ?? 'O(1)') !== null && a.growth !== false)) bad('worst(n) is missing: an input of size n that makes the most work')

  // The empty solutions and the programs to save have to run too.
  for (const lang of STANDARD) {
    const empty = starter(lang, p), whole = program(lang, p, '', examples.slice(0, 2), { wants: p.examples.map((e) => e.out) })
    if (/undefined|NaN|\[object/.test(empty + whole.replace(/=== undefined|undefined \?/g, ''))) bad(`${lang}: the program around the solution is broken`)
    if (lang === 'js') { const [r] = runJs(p, empty, examples.slice(0, 1)); if (r.error) bad(`js: the empty solution fails: ${r.error}`) }
    else jobs[lang].push({ key: `${p.slug}/empty`, p, a: { code: { [lang]: empty } }, inputs: examples.slice(0, 1), empty: true })
  }
}
// The large tests, a few problems at a time
const timed = [], compile = !quick && !flags.has('--no-compile')
{
  const rest = [...large], ran = new Map()
  await Promise.all(Array.from({ length: Math.min(4, LANES) }, async () => { while (rest.length) {
    const [p, tests] = rest.shift(), last = p.approaches.length - 1, runs = await Promise.all(p.approaches.map((_, way) => largeRun(p, tests, way, way === last ? timeOf(p, 'js') : FIRST)))
    if (PROOF > FIRST && last && !p.hidden?.some((h) => h.want) && !runs.some((r, way) => way < last && r.some((x) => x?.out !== undefined))) for (let way = 0; way < last; way++) runs[way] = await largeRun(p, tests, way, PROOF)
    ran.set(p, runs)
  } }))
  for (const [p, tests] of large) {
    const wants = await checkLarge(p, tests, ran.get(p))
    for (const c of claimed(p, tests, ['python', ...(compile && p.hidden ? ['java', 'cpp'].filter((l) => compilers[l]) : [])])) {
      const want = wants[tests.indexOf(c.test)]
      // What is too slow in JavaScript is so in Python too, and each look costs five seconds.
      if (c.slow ? c.lang === 'python' && slowOn(c.test, c.a.id).includes('js') : want === undefined) continue
      timed.push({ p, ...c, want })
    }
  }
}
// Just what a visitor's press sends out: all tests in one program of 20 KB that prints below 1,000 letters.
for (const p of quick ? [] : asked) for (const lang of ['java', 'cpp']) {
  const a = p.approaches?.at(-1)
  if (!a?.code?.[lang]) continue
  const all = testsOf(p), fits = await testsFor(lang, p, withoutMarks(a.code[lang]).text, all, (list) => runJs(p, a.code.js, list.map((t) => t.input)).map((r, i) => ({ ...list[i], want: r.out })))
  if (!fits) { fail(p.slug, `${lang}: the code and the tests do not fit into 20 KB`); continue }
  if (all.some((t) => t.make) && !fits.some((t) => t.make)) fail(p.slug, `${lang}: no large test is left, their inputs or answers are too long`)
  const odd = fits.find((t) => p.call.valid?.(t.input))
  if (odd) fail(p.slug, `${lang}: “${odd.name}” breaks the rules of the task: ${p.call.valid(odd.input)}`)
  jobs[lang].push({ key: `${p.slug}/${a.id}, a visitor's tests`, p, a, inputs: fits.map((t) => t.input), wants: fits.map((t) => t.want), room: ROOM.all })
}
if ((!names.length && !changed) || flags.has('--loud')) for (const lang of ['java', 'cpp']) {
  const code = WIDE.approaches[0].code, fits = await testsFor(lang, WIDE, code[lang], testsOf(WIDE), (list) => runJs(WIDE, code.js, list.map((t) => t.input)).map((r, i) => ({ ...list[i], want: r.out })))
  if (!fits.some((t) => t.size === WIDE.large.at(-1))) fail(WIDE.slug, `${lang}: the hardest input should keep its size`)
  const job = { p: WIDE, inputs: fits.map((t) => t.input), wants: fits.map((t) => t.want), room: ROOM.all }
  jobs[lang].push({ ...job, key: `${WIDE.slug}/long`, a: { code } }, { ...job, key: `${WIDE.slug}/int`, a: { code: WIDE.narrow }, refused: true })
}
const SPOILT = /is not as it was before the call/
// Whole numbers have to be right to the last digit, and every kind of loop is counted.
if ((!names.length && !changed) || flags.has('--loud')) {
  const kinds = [['int', 250000001, 250000000, false], ['long[]', [9000000000, 3], [9000000001, 3], false], ['double', 0.1 + 0.2, 0.3, true], ['double[]', [2], [2.001], false]]
  for (const [gives, got, want, right] of kinds) if (sameAnswer({ call: { gives } }, got, want) !== right) fail('fixture-answers', `${spell(got)} for ${spell(want)} as ${gives} has to be ${right ? 'right' : 'wrong'}`)
  const store = { call: { takes: { calls: { type: 'calls' } }, does: { read: { gives: 'tree' }, size: { gives: 'int' } } } }, calls = [['read'], ['size']]
  if (!sameAnswer(store, [[], 0], [null, 0], { calls }) || sameAnswer(store, [[], []], [[], null], { calls })) fail('fixture-answers', 'an empty tree out of a class is [] in one language and null in another, a missing number is not')
  const loops = [
    ['for (const x of a) if (x > 1) n++; else n += 2', 3], ['if (a) for (const x of a) n++; else n = -1', 3], ['if (!a) for (const x of a) n++; else n = -1', 0],
    ['for (const x of a)for (const y of a) n++', 12], ['for (const x of a) { n++ }', 3], ['for (const k in a)\n  // each one\n  n++', 3], ['let i = 0; while (i < 3) i++', 4], ['for (let i = 0; i < 3; i++) n++', 4],
  ]
  for (const [code, rounds] of loops) {
    const run = (text) => { let count = 0; const n = new Function('__loop', 'a', `let n = 0; ${text}\nreturn n`)(() => { count++; return true }, [1, 2, 3]); return { n, count } }
    const [plain, seen] = [run(code), run(guard(code))]
    if (plain.n !== seen.n || seen.count !== rounds) fail('fixture-loops', `${code}: ${seen.count} rounds counted, not ${rounds}, and ${seen.n} for ${plain.n}`)
  }
}
// Problems made up for this script: every type, a class, trees and linked lists.
if ((!names.length && !changed) || flags.has('--loud')) for (const p of FIXTURES) {
  const inputs = p.examples.map((e) => e.in), wants = p.examples.map((e) => e.out)
  wantOf.set(p, { inputs, wants })
  runJs(p, p.approaches[0].code.js, inputs).forEach((r, i) => { if (r.error || !sameAnswer(p, r.out, wants[i], inputs[i])) fail(p.slug, `js gives ${r.error ?? spell(r.out)}, not ${spell(wants[i])}`) })
  for (const lang of ['python', 'java', 'cpp']) {
    jobs[lang].push({ key: p.slug, p, a: p.approaches[0], inputs })
    jobs[lang].push({ key: `${p.slug}/empty`, p, a: { code: { [lang]: starter(lang, p) } }, inputs: inputs.slice(0, 1), empty: true })
    if (p.spoils) jobs[lang].push({ key: `${p.slug}/spoils`, p, a: { code: p.spoils }, inputs, spoils: true })
  }
  if (p.spoils) runJs(p, p.spoils.js, inputs).forEach((r) => { if (!SPOILT.test(r.error)) fail(p.slug, `js: nobody notices that the input has changed: ${r.error ?? spell(r.out)}`) })
}
if ((!names.length && !changed) || flags.has('--loud')) for (const lang of ['java', 'cpp']) jobs[lang].push({ key: LOUD.slug, p: LOUD, a: LOUD.approaches[0], inputs: LOUD.inputs, room: ROOM.all, loud: true })

/* ── The other languages ── */
const took = { js: Date.now() - began }
const runners = { ...(!quick && { python: runPython }), ...(compile && compilers.java && { java: runJava }), ...(compile && compilers.cpp && { cpp: runCpp }) }
// What is wrong with the answers to a job. `late`: nothing but the time.
function complaint(job, got) {
  const { inputs, wants } = job.wants ? job : wantOf.get(job.p) ?? {}
  if (!got) return { late: true, text: 'no answer' }
  if (job.spoils) return got.every((r) => SPOILT.test(r.error)) ? null : { text: `nobody notices that the input has changed: ${got.map((r) => r.error ?? spell(r.out)).join('; ')}` }
  if (job.refused) return got.some((r, n) => !r.late && !r.error && !isRight(job.p, r, wants[n], inputs[n])) ? null : { text: 'a sum in an int is accepted, though it does not fit into one' }
  if (job.loud) { const text = LOUD.fault(got); return text && { text } }
  if (job.room && got.printed > SERVICE) return { text: `prints ${got.printed} letters, the compiler service stops a program at about ${SERVICE}` }
  const i = got.findIndex((r, n) => !r.late && (r.error || (!job.empty && !isRight(job.p, r, wants[n], inputs[n]))))
  if (i >= 0) return { text: got[i].error ?? `${got[i].mark ? 'another long answer' : spell(got[i].out)} for ${spell(Object.values(inputs[i]))}, not ${spell(wants[i])}` }
  const stopped = got.find((r) => r.late)
  return stopped ? { late: true, text: stopped.error } : null
}
const best = (a, b) => (!a || a.some((r) => r.late) ? b ?? a : !b || b.some((r) => r.late) ? a : a.map((r, i) => (b[i].ms < r.ms ? b[i] : r)))
const done = {}, turn = runners.java || runners.cpp ? turnToCompile(() => console.log('Four other tests are compiling. This one waits for its turn.')) : null
await Promise.all(Object.entries(runners).map(async ([lang, run]) => {
  if (lang !== 'python') await turn
  const since = Date.now()
  done[lang] = await run(jobs[lang])
  took[lang] = Date.now() - since
}))
for (const [lang, run] of Object.entries(runners)) for (const job of jobs[lang]) {
  let got = done[lang].get(job.key), no = complaint(job, got)
  // All programs of a language run in one go, and one that is late can print into the answer
  // of the next. A wrong answer counts when it is wrong alone too.
  if (no && !no.late && jobs[lang].length > 1) { got = (await run([job])).get(job.key); no = complaint(job, got) }
  for (let n = 1; n < RUNS && no?.late; n++) { got = best(got, (await run([job])).get(job.key)); no = complaint(job, got) }
  counts.answers += got?.length ?? 0
  if (no) fail(job.p.slug, `${job.key.split('/')[1] ?? job.key}, ${lang}: ${no.text}`.slice(0, 400))
}

/* ── The large tests in Python, Java and C++, as our server runs them ── */
// Each approach is one program that takes test after test, and only the calls are timed.
{
  const since = Date.now(), clock = (claims) => {
    const of = new Map()
    for (const c of claims) {
      const key = `${c.p.slug}/${c.a.id}/${c.lang}`
      if (!of.has(key)) of.set(key, { key, p: c.p, lang: c.lang, code: c.a.code[c.lang], ms: 0, inputs: [], claims: [] })
      const job = of.get(key)
      job.ms = Math.max(job.ms, timeOf(c.p, c.lang) * (c.slow ? SURE : 1)); job.inputs.push(c.test.input); job.claims.push(c)
    }
    return [...of.values()]
  }
  const run = async (claims, lanes) => { const list = clock(claims), got = await runJudged(list, { lanes }); for (const job of list) job.claims.forEach((c, n) => { const r = got.get(job.key)[n]; c.got = c.got ? faster(c.got, r) : r }) }
  const no = (c) => timeComplaint(c.p, c, c.got, c.want)
  await run(timed.filter((c) => c.a.code[c.lang]), LANES)
  for (let n = 1; n < RUNS; n++) { const again = timed.filter((c) => c.got && !c.slow && no(c)?.late); if (again.length) await run(again, 1) }
  for (const c of timed) { if (!c.got) continue; counts.answers++; const t = no(c); if (t) fail(c.p.slug, t.text) }
  if (flags.has('--times')) for (const c of timed) if (c.got && !c.slow) console.log(`${c.p.slug}, ${c.a.id}, ${c.lang}: “${c.test.name}” ${Math.round(c.got.ms ?? 0)} ms`)
  if (timed.length) took['their large tests'] = Date.now() - since
}
;(await turn)?.()

const left = STANDARD.filter((l) => l !== 'js' && !runners[l])
console.log(`${asked.length} of ${files.length} problems, ${asked.reduce((n, p) => n + (p.approaches?.length ?? 0), 0)} approaches, ${counts.answers} answers compared, ${counts.steps} steps drawn, ${((Date.now() - began) / 1000).toFixed(1)} s (${Object.entries(took).map(([l, ms]) => `${l} ${(ms / 1000).toFixed(1)}`).join(', ')})`)
if (counts.unproved.length) console.log(thorough ? `Too long for the simplest approach, compared between the faster ones: ${counts.unproved.join('; ')}` : `${counts.unproved.length} large tests without the simplest approach. Name the files to have them proved.`)
if (left.length && !quick) console.log(`NOT RUN: ${left.join(' and ')}. ${compile ? 'Set COMPILERS to the folder with jdk/ and gcc/.' : ''}`)
if (compile && process.env.COMPILERS && !existsSync(process.env.COMPILERS)) fail('COMPILERS', 'is no folder')
if (problems.length) {
  let last = ''
  for (const [slug, t] of problems.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) { if (slug !== last) console.error(`\n${slug}`); last = slug; console.error(`  ${t}`) }
  console.error(`\n${problems.length} thing(s) to mend.`)
  process.exit(1)
}
console.log(quick ? 'Nothing to mend so far. The proof, with time and the other languages, is still to come.' : 'All right.')
