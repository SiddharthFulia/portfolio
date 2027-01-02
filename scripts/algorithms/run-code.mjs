// Runs solutions: JavaScript in a sandbox of Node, Python with the python on this
// machine, Java and C++ with portable compilers (COMPILERS=<folder> with jdk/ and
// gcc/ in it). Many solutions go into one start, so that it stays quick.
//
// A job is { key, p, a, inputs }; the answer to it is a list of { out } or { error },
// with late: true where it may only have been too slow.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import path from 'node:path'
import { setFlagsFromString } from 'node:v8'
import vm from 'node:vm'
import { guard } from '../../src/algorithms/code/guard.js'
import { withoutMarks } from '../../src/algorithms/code/languages.js'
import { expression, program, readPrinted, support } from '../../src/algorithms/code/programs.js'
import { TRIES, noRoom, roomAgain } from './full.mjs'

export const LANES = +process.env.LANES || Math.max(2, Math.min(12, availableParallelism() - 2))
const cut = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n))
const pool = async (jobs, work) => { const rest = [...jobs]; await Promise.all(Array.from({ length: LANES }, async () => { while (rest.length) await work(rest.shift()) })) }

/* ── JavaScript ── */
// Inside node:vm each look at a global name is slow: Math.abs in an inner loop took fifteen
// times as long as in Chrome. Named once in the script itself they are as quick as there.
const AT_HAND = 'const { Math, Number, String, Array, Object, Map, Set, JSON, BigInt } = globalThis'
const HAS_CHANGED = (name) => `${name} is not as it was before the call`
// What one solution leaves behind would be counted with the next one: above 300 MB it is cleared away first.
setFlagsFromString('--expose-gc')
const clear = vm.runInNewContext('gc'), rss = process.memoryUsage.rss
let left = 0
export const tidy = () => { if (rss() > Math.max(3e8, left * 1.2)) { clear(); left = rss() } }
// The clock stops a script, but the processor's time counts: if others kept the machine busy meanwhile, it gets more of the clock.
// How much more is known from the last one that was stopped. One that fills the memory gets no more: a loop
// without end that puts numbers into a list takes 1 GB in a second. So everything begins with the plain time.
let busy = 1
// What lies in the heap is counted, for memory that was given back before is used again without a trace in rss.
const heap = () => { const { heapUsed, external } = process.memoryUsage(); return heapUsed + external }
// `patient`: only in a process of its own with little memory. There it is asked again until it has had its time, however full the computer is.
export function inTime(text, box, ms, { once, greedy, patient } = {}) {
  if (greedy && ms > 300) {
    tidy()
    if (rss() > 4e8) return apart({ ...greedy, text, ms }) // in 300 ms one can take half a GB, and here the large tests lie in the memory as well
    const began = process.threadCpuUsage(), took = () => { const { user, system } = process.threadCpuUsage(began); return (user + system) / 1000 }
    try { const value = vm.runInContext(text, box, { timeout: 300 }); return { value, ms: took() } }
    catch (e) { if (!/timed out/.test(e?.message)) throw Object.assign(Object(e) === e ? e : new Error(String(e)), { took: took() }); return apart({ ...greedy, text, ms }) }
  }
  for (let tries = 0; ; tries++) {
    tidy()
    const wait = Math.ceil(ms * (tries ? busy : 1)), held = heap(), began = process.threadCpuUsage(), took = () => { const { user, system } = process.threadCpuUsage(began); return (user + system) / 1000 }
    try { return { value: vm.runInContext(text, box, { timeout: wait }), ms: took() } }
    catch (e) {
      const used = took(), stopped = /timed out/.test(e?.message)
      if (stopped && ms >= 300) busy = Math.min(patient ? 60 : 8, Math.max(1, (1.05 * wait) / Math.max(used, 1)))
      // On a full computer it may not have been its turn at all: then it is asked again, and a little memory after no work says nothing.
      const more = heap() - held
      if (once || !stopped || used >= ms * 0.9 || tries > (patient ? 40 : used < ms * 0.3 ? 12 : 2) || rss() > 6e8 || (!patient && more > 5e7 && (more * ms) / Math.max(used, 1) > 3e8)) throw Object.assign(Object(e) === e ? e : new Error(String(e)), { took: used })
    }
  }
}
// `greedy`: a wrong answer may fill the memory before its time is over. If it is not done after 300 ms, it runs once
// more in a process of its own with 256 MB, as much as a program has on the site. Where that is not enough it counts as late.
function apart(job) {
  const { stdout, status } = spawnSync(process.execPath, ['--max-old-space-size=256', path.join(import.meta.dirname, 'apart.mjs')], { input: JSON.stringify(job), encoding: 'utf8', maxBuffer: 2e8, timeout: 900000, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] })
  const told = status === 0 && stdout ? JSON.parse(stdout) : { error: `timed out, or needs more than 256 MB`, took: job.ms }
  if (told.error === undefined) return told
  throw Object.assign(new Error(told.error), { took: told.took })
}
// Until here the code is only read, nothing of it runs. On a full computer that can take seconds, and it says nothing about the answer.
const READ = 60000
export function runJs(p, code, inputs, { ms = 3000, greedy = false } = {}) {
  tidy()
  const box = vm.createContext({ console: { log() {} } }), own = `${support('js', p)}\n${withoutMarks(code).text}`
  vm.runInContext(AT_HAND, box)
  try { vm.runInContext(own, box, { timeout: READ }) } catch (e) { return inputs.map(() => ({ error: String(e) })) }
  return inputs.map((input) => {
    const [first, value, other] = expression('js', p, input)
    try {
      const ran = inTime(`${first};JSON.stringify(plain(${value}))`, box, ms, { greedy: greedy && { before: [AT_HAND, own], after: other } }), out = JSON.parse(ran.value), changed = ran.changed ?? (other && vm.runInContext(other, box, { timeout: 10000 }))
      return changed ? { error: HAS_CHANGED(changed), ms: ran.ms } : { out, ms: ran.ms }
    } catch (e) { return { error: String(e?.message ?? e), ms: e?.took } }
  })
}

/** The same for hundreds of small inputs: fifty in one run, because starting a run costs more than they do. */
export function runJsAll(p, code, inputs, { ms = 300, greedy = false } = {}) {
  tidy()
  const box = vm.createContext({ console: { log() {} } }), own = `${support('js', p)}\n${withoutMarks(code).text}`
  vm.runInContext(AT_HAND, box)
  try { vm.runInContext(own, box, { timeout: READ }) } catch (e) { return inputs.map(() => ({ error: String(e) })) }
  const one = (input) => { const [first, value, other] = expression('js', p, input); return `try { ${first}; const __o = JSON.stringify(plain(${value})); const __c = ${other || 'false'}; __all.push(__c ? { error: __c + ' is not as it was before the call' } : { out: __o }) } catch (e) { __all.push({ error: String(e?.message ?? e) }) }` }
  const read = (text, time, once) => JSON.parse(inTime(`{ const __all = []; ${text}; JSON.stringify(__all) }`, box, time, { once, greedy: greedy && { before: [AT_HAND, own] } }).value).map((r) => (r.error === undefined ? { out: JSON.parse(r.out) } : r))
  let endless = 0
  return cut(inputs, 50).flatMap((list) => {
    try { return read(list.map(one).join('\n'), ms * 5, true) } catch { /* one of them does not end, or the computer is busy: now one by one */ }
    return list.map((input) => {
      if (endless > 4) return { error: 'timed out, like five before it', late: true }
      try { return read(one(input), ms)[0] } catch (e) { endless++; return { error: String(e?.message ?? e), late: true } }
    })
  })
}

// How much work an input makes: rounds of loops, calls, and what the built-in
// functions have to walk through.
const COUNTED = `
let __n = 0 // with var each round would take ten times as long
const __loop = () => ++__n < 4e7 || (() => { throw new Error('too much work') })()
for (const [of, names] of [[Array.prototype, ['slice','concat','includes','indexOf','lastIndexOf','splice','shift','unshift','fill','join','reverse','map','filter','forEach','reduce','some','every','find','findIndex']], [String.prototype, ['slice','substring','includes','indexOf','split','replace','replaceAll','repeat','startsWith']]])
  for (const name of names) { const own = of[name]; Object.defineProperty(of, name, { value: function (...x) { __n += 1 + this.length / 4; return own.apply(this, x) }, writable: true, configurable: true }) }
{ const own = Array.prototype.sort; Object.defineProperty(Array.prototype, 'sort', { value: function (f) { __n += this.length * Math.log2(this.length + 1); return own.call(this, f) }, writable: true, configurable: true }) }
for (const type of [Set, Map]) for (const name of ['add', 'set', 'get', 'has', 'delete']) { const own = type.prototype[name]; if (own) type.prototype[name] = function (...x) { __n++; return own.apply(this, x) } }
`
const CHANCES = 25
export function countWork(p, code, input) {
  const box = vm.createContext({ console: { log() {} } })
  vm.runInContext(COUNTED + `${support('js', p)}\n${guard(withoutMarks(code).text, { calls: true })}`, box)
  const [first, value] = expression('js', p, input, { apart: true })
  vm.runInContext(`var __value = () => { ${first}; __n = 0; ${value}; return __n }`, box)
  // A solution that rolls dice needs more work one time and less the next.
  const runs = /\bMath\.random\b/.test(code) ? CHANCES : 1
  let sum = 0
  for (let i = 0; i < runs; i++) sum += inTime('__value()', box, 20000).value
  return sum / runs
}

/* ── The others ── */
const start = async (exe, args, options) => {
  for (let tries = 0; ; tries++) {
    const r = await startOnce(exe, args, options)
    if (!r.code || r.late || !noRoom(r.code, r.err) || tries === TRIES) return r
    await roomAgain()
  }
}
const startOnce = (exe, args, { ms, ...options } = {}) => new Promise((done) => {
  const child = spawn(exe, args, { windowsHide: true, ...options })
  let out = '', err = '', late = false
  const timer = ms && setTimeout(() => { late = true; child.kill('SIGKILL') }, ms)
  child.stdout.on('data', (d) => { out += d }); child.stderr.on('data', (d) => { err += d })
  child.on('error', (e) => done({ out, err: String(e), code: -1 }))
  child.on('close', (code) => { clearTimeout(timer); done({ out, err, code, late }) })
})
const folder = (name) => mkdtempSync(path.join(tmpdir(), `algo-${name}-`))

const PYTHON = `
import json, sys, threading, faulthandler, io, contextlib, time
sys.setrecursionlimit(1000)
jobs = json.load(open(sys.argv[1], encoding="utf-8"))
for job in jobs:
    print("##", job["key"], flush=True)
    faulthandler.dump_traceback_later(20, exit=True)
    space, results = {"__name__": "solution"}, []
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            exec(compile(job["code"], job["key"], "exec"), space)
    except BaseException as e:
        results = [{"error": repr(e)}] * len(job["calls"])
        job["calls"] = []
    for first, value, *other in job["calls"]:
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                exec(first, space)
                call = compile(value, "call", "eval") # reading a long input is not the work of the solution
                begin = time.perf_counter()
                out = space["plain"](eval(call, space))
            took, changed = (time.perf_counter() - begin) * 1000, other and eval(other[0], space)
            results.append({"error": changed + " is not as it was before the call"} if changed else {"out": out, "ms": took})
        except BaseException as e:
            results.append({"error": repr(e)})
    print(json.dumps(results), flush=True)
`
export async function runPython(jobs) {
  const at = folder('py'), results = new Map()
  writeFileSync(`${at}/run.py`, PYTHON)
  // Never more than 40 at once: all inputs of a third of the library no longer fit into one text.
  await pool(cut(jobs, Math.min(40, Math.max(4, Math.ceil(jobs.length / LANES)))).map((list, i) => [list, i]), async ([list, i]) => {
    writeFileSync(`${at}/${i}.json`, JSON.stringify(list.map((j) => ({ key: j.key, code: `import json\n${support('python', j.p)}\n${withoutMarks(j.a.code.python).text}`, calls: j.inputs.map((x) => expression('python', j.p, x)) }))))
    const { out, err } = await start('python', ['-I', `${at}/run.py`, `${at}/${i}.json`], { env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })
    for (const [, key, text] of out.matchAll(/^## (.+)\r?\n(\[.*\])?/gm)) results.set(key, text ? JSON.parse(text) : [{ error: `did not end within 20 seconds, or broke Python: ${err.slice(0, 200)}`, late: true }])
  })
  rmSync(at, { recursive: true, force: true })
  return results
}

const HOME = process.env.COMPILERS
const inside = (name) => HOME && existsSync(`${HOME}/${name}`) ? `${HOME}/${name}/${readdirSync(`${HOME}/${name}`)[0]}/bin` : null
export const compilers = { java: inside('jdk'), cpp: inside('gcc') }

// Several people may test at once, and compiling takes the whole machine. A turn is a
// folder beside the compilers. One not touched for two minutes was left behind.
const TURNS = 4
export async function turnToCompile(waits) {
  const home = path.join(HOME, '..', 'slots-test')
  mkdirSync(home, { recursive: true })
  for (let round = 0; ; round++) {
    for (let i = 1; i <= TURNS; i++) {
      const at = path.join(home, `${i}`)
      try { if (Date.now() - statSync(at).mtimeMs > 120000) rmdirSync(at) } catch { /* free, or somebody was quicker */ }
      try { mkdirSync(at) } catch { continue }
      const hold = setInterval(() => utimesSync(at, new Date(), new Date()), 20000).unref()
      const free = () => { clearInterval(hold); process.off('exit', free); rmSync(at, { recursive: true, force: true }) }
      process.on('exit', free)
      return free
    }
    if (!round) waits()
    await new Promise((next) => { setTimeout(next, 1000) })
  }
}

// Here a program may print what it likes, so that every answer is seen in full. With
// `room` of its own a job runs exactly as it does for a visitor (code/room.js).
const ALL = 1e9
const sorted = (text, jobs, results, silent) => {
  for (const part of text.replaceAll('\r', '').split(/^## /m).slice(1)) {
    const [n, ...rest] = part.split('\n'), job = jobs[+n], said = rest.join('\n').replace(/\n+$/, '\n'), read = readPrinted(said, job.inputs.length)
    results.set(job.key, Object.assign(read.results.map((r) => (r?.changed ? { error: HAS_CHANGED(r.changed) } : r) ?? { error: silent, late: true }), { printed: Buffer.byteLength(said), read }))
  }
}
export async function runJava(jobs) {
  const at = folder('java'), results = new Map(), exe = (name) => `${compilers.java}/${name}.exe`
  jobs.forEach((j, i) => { mkdirSync(`${at}/p${i}`); writeFileSync(`${at}/p${i}/Main.java`, `package p${i}; ${program('java', j.p, withoutMarks(j.a.code.java).text, j.inputs, { room: j.room ?? ALL })}`) })
  writeFileSync(`${at}/All.java`, `public class All { public static void main(String[] a) throws Exception { for (int i = 0; i < ${jobs.length}; i++) { System.out.println("\\n## " + i); System.out.flush(); final int n = i; Thread t = new Thread(() -> { try { Class.forName("p" + n + ".Main").getMethod("main", String[].class).invoke(null, (Object) new String[0]); } catch (Throwable e) { System.out.println(e); } }); t.setDaemon(true); t.start(); t.join(20000); if (t.isAlive()) System.exit(3); } } }`)
  writeFileSync(`${at}/files.txt`, ['All.java', ...jobs.map((_, i) => `p${i}/Main.java`)].map((f) => `"${`${at}/${f}`.replaceAll('\\', '/')}"`).join('\n'))
  // Java 15 is what the sandbox has.
  const made = await start(exe('javac'), ['-J-Xms64m', '-J-Xmx900m', '-J-XX:+UseSerialGC', '--release', '15', '-nowarn', '-encoding', 'UTF-8', '-Xlint:-options', '-Xmaxerrs', '60', '-d', at, `@${at}/files.txt`])
  const broken = new Set()
  for (const [, n, line, text] of made.err.matchAll(/[\\/]p(\d+)[\\/]Main\.java:(\d+): error: (.*)/g)) { broken.add(+n); results.set(jobs[n].key, [{ error: `does not compile, line ${line}: ${text}` }]) }
  if (broken.size) {
    const rest = jobs.filter((_, i) => !broken.has(i))
    if (rest.length && rest.length < jobs.length) for (const [k, v] of await runJava(rest)) results.set(k, v)
  } else if (made.code) jobs.forEach((j) => results.set(j.key, [{ error: made.err.slice(0, 300) }]))
  else sorted((await start(exe('java'), ['-Xss4m', '-Xms64m', '-Xmx700m', '-XX:+UseSerialGC', '-cp', at, 'All'], { ms: 600000 })).out, jobs, results, 'no answer: it did not end within 20 seconds')
  rmSync(at, { recursive: true, force: true })
  return results
}

export async function runCpp(jobs) {
  const at = folder('cpp'), results = new Map()
  const env = { ...process.env, PATH: `${compilers.cpp};${process.env.PATH}` }
  const build = async (list, name) => {
    mkdirSync(`${at}/${name}`)
    const heads = new Set()
    const body = list.map((j, i) => {
      const text = program('cpp', j.p, withoutMarks(j.a.code.cpp).text, j.inputs, { room: j.room ?? ALL }).replace(/^#include .*$/gm, (h) => { heads.add(h); return '' }).replace('#line 1 "your-code"', `#line 1 "${j.key}"`).replace('int main()', 'void start()')
      return `namespace p${i} {\n${text}\n}`
    })
    writeFileSync(`${at}/${name}.cpp`, `${[...heads].join('\n')}\n${body.join('\n')}\nint main() {\n${list.map((_, i) => `std::cout << "\\n## ${i}" << std::endl; p${i}::start();`).join('\n')}\n}\n`)
    const made = await start(`${compilers.cpp}/g++.exe`, ['-std=c++17', '-O1', '-w', '-fmax-errors=8', '-o', `${at}/${name}.exe`, `${at}/${name}.cpp`], { env })
    if (made.code) {
      if (list.length === 1) { results.set(list[0].key, [{ error: `does not compile: ${made.err.match(/^.*error: .*$/m)?.[0] ?? made.err.slice(0, 300)}` }]); return }
      await Promise.all(list.map((j, i) => build([j], `${name}_${i}`)))
      return
    }
    const ran = await start(`${at}/${name}.exe`, [], { env, cwd: `${at}/${name}`, ms: Math.min(3, list.length) * 20000 })
    sorted(ran.out, list, results, 'no answer: it crashed or did not end')
  }
  await pool(cut(jobs, Math.max(3, Math.min(10, Math.ceil(jobs.length / LANES)))).map((list, i) => [list, `t${i}`]), ([list, name]) => build(list, name))
  rmSync(at, { recursive: true, force: true })
  return results
}
