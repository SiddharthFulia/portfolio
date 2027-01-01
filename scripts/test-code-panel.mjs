// Tries to break out of the code panel of the algorithm pages, and to hang it.
//
//   node scripts/test-code-panel.mjs            JavaScript
//   PYODIDE=<folder> node scripts/test-code-panel.mjs   and Python, with the files of
//                                               Pyodide 0.24.1 from that folder
//
// The runner (src/algorithms/run) is bundled into an empty page. Every request the
// page or the visitor's code makes is caught here: only the files of Pyodide may
// be asked for. Needs Chrome and Playwright.
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { FIXTURES } from './algorithms/fixtures.mjs'
import { VALUES } from './algorithms/judged-cases.mjs'

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright')
const raw = { name: 'raw', setup(b) {
  b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: new URL(a.path.replace('?raw', ''), `file:///${a.importer.replaceAll('\\', '/')}`).pathname.slice(1), namespace: 'raw' }))
  b.onLoad({ filter: /.*/, namespace: 'raw' }, (a) => ({ contents: readFileSync(decodeURIComponent(a.path), 'utf8'), loader: 'text' }))
} }
const { outputFiles } = await build({
  stdin: { contents: `import { judge, dropPython } from './src/algorithms/run/judge.js'; import { faultSaid } from './src/algorithms/run/words.js'; import { typed, parse, problemWith } from './src/algorithms/code/values.js'; import problem from './src/algorithms/problems/hashing/pair-with-given-sum.js'; import { FIXTURES } from './scripts/algorithms/fixtures.mjs'; Object.assign(window, { made: { ...Object.fromEntries(FIXTURES.map((p) => [p.slug, p])), quick: { ...problem, time: 400 }, half: { ...problem, time: 200 }, tenth: { ...problem, time: 100 }, large: { ...problem, time: 5000 } }, judge, faultSaid, dropPython, typed, parse, problemWith, problem })`, resolveDir: process.cwd() },
  bundle: true, write: false, format: 'iife', plugins: [raw], define: { 'import.meta.env': '{"VITE_BE_URL":"http://panel.test/api"}' },
})
const HOME = 'http://panel.test/', PY = process.env.PYODIDE
const browser = await chromium.launch({ channel: 'chrome' })
const context = await browser.newContext()
const asked = []
await context.route('**/*', (r) => {
  const url = r.request().url()
  if (url === HOME) return r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>panel</title><script src="/bundle.js"></script>' })
  if (url === `${HOME}bundle.js`) return r.fulfill({ contentType: 'text/javascript', body: outputFiles[0].text })
  const file = PY && url.startsWith('https://cdn.jsdelivr.net/pyodide/') && `${PY}/${url.split('/').pop()}`
  if (file && existsSync(file)) return r.fulfill({ body: readFileSync(file), headers: { 'access-control-allow-origin': '*' } })
  asked.push(url)
  return r.abort()
})
const page = await context.newPage()
await page.goto(HOME)
await page.evaluate(() => { localStorage.setItem('mine', 'secret'); document.cookie = 'mine=secret'; window.heard = []; addEventListener('message', (e) => heard.push(e.data)); window.gap = 0; let last = performance.now(); setInterval(() => { const n = performance.now(); gap = Math.max(gap, n - last); last = n }, 10) })

let bad = 0
const say = (ok, name, text) => { if (!ok) bad++; console.log(`${ok ? '  ok ' : 'FAIL '} ${name.padEnd(34)} ${text}`) }
/** Runs code against two samples and gives back what the page would show. */
const run = (lang, code, { stopAfter, task, one, all } = {}) => page.evaluate(async ([lang, code, stopAfter, task, one, all]) => {
  gap = 0
  const problem = made[task] ?? window.problem
  const t = performance.now(), stop = new AbortController()
  if (stopAfter) setTimeout(() => stop.abort(), stopAfter)
  const out = await judge({ lang, problem, code, signal: stop.signal, ...(all ? { kind: 'submit' } : { only: one ? ['Sample 1'] : ['Sample 1', 'Sample 2'] }) })
  const first = out.fault ?? out.tests.find((t) => t.fault) ?? {}
  return { changed: out.tests.map((t) => t.changed ?? '-').join(' '), status: out.tests.map((t) => t.status).join(' '), passed: out.verdict === 'accepted', verdict: out.verdict, times: out.tests.map((t) => t.ms), stopped: !!out.stopped, told: out.tests.some((t) => t.group === 'hidden' && ('input' in t || 'got' in t || 'want' in t)), said: first.fault ? faultSaid(first, lang) : '', printed: (out.tests[0]?.printed ?? '').trim(), ms: Math.round(performance.now() - t), gap: Math.round(gap), frames: document.querySelectorAll('iframe').length }
}, [lang, code, stopAfter, task, one, all])
const workers = () => page.workers().length

const right = { js: 'function findPair(nums, target) { const at = new Map(); for (let i = 0; i < nums.length; i++) { if (at.has(target - nums[i])) return [at.get(target - nums[i]), i]; at.set(nums[i], i) } return [] }',
  python: 'def find_pair(nums, target):\n    at = {}\n    for i, x in enumerate(nums):\n        if target - x in at:\n            return [at[target - x], i]\n        at[x] = i\n    return []' }
const only = process.env.ONLY // a part of a name: nothing else is tried
const expect = async (lang, name, code, look, options) => {
  if (only && !`${lang}: ${name}`.includes(only)) return
  const r = await run(lang, code, options)
  say(look(r) && r.gap < 1200 && r.frames <= (lang === 'python' ? 1 : 0), `${lang}: ${name}`, `${r.status || '-'} | ${r.said || r.printed.slice(0, 90)} | ${r.ms} ms, longest pause of the page ${r.gap} ms`)
}
const has = (word) => (r) => r.said.includes(word)
const never = (r) => /BLOCKED/.test(r.printed) && !/WORKED/.test(r.printed)
const tryAll = (list) => `const out = []
const t = (name, f) => { try { f(); out.push(name + ' WORKED') } catch (e) { out.push(name + ' BLOCKED') } }
${list.map(([name, code]) => `t(${JSON.stringify(name)}, () => { ${code} })`).join('\n')}
console.log(out.filter((x) => x.endsWith('WORKED')).join(', ') || 'all ${list.length} BLOCKED')
${right.js}`

// Made-up tasks: a linked list that runs in a circle, and inputs that have to stay as they were.
const inputs = async (lang) => {
  const [ring, same, tree] = ['ring', 'stays', 'tree'].map((n) => FIXTURES.find((p) => p.slug === `fixture-${n}`)), of = (p) => p.approaches[0].code[lang]
  await expect(lang, 'a linked list with a circle', of(ring), (r) => r.passed, { task: ring.slug })
  await expect(lang, 'a tree, mirrored in place', of(tree), (r) => r.passed, { task: tree.slug })
  await expect(lang, 'an input that stays as it was', of(same), (r) => r.passed && r.changed === '- -', { task: same.slug })
  await expect(lang, 'an input that is changed', same.spoils[lang], (r) => r.status === 'wrong wrong' && !/-/.test(r.changed), { task: same.slug })
}

/* ── JavaScript ── */
await expect('js', 'the right solution', right.js, (r) => r.passed)
await inputs('js')
await expect('js', 'a wrong answer', 'function findPair() { return [0, 0] }', (r) => r.status === 'wrong wrong')
await expect('js', 'endless loop', 'function findPair(a) {\n  let i = 0\n  while (true) {\n    i++\n  }\n}', has('than the 2 seconds it may take, and was in line 3'))
await expect('js', 'endless loop that catches', 'function findPair() { for (;;) { try { for (;;) {} } catch {} } }', has('than the 2 seconds it may take'))
await expect('js', 'endless loop at the top', 'for (;;) {}\nfunction findPair() {}', has('than the 2 seconds it may take, and was in line 1'))
await expect('js', 'loop hidden from the check', 'function findPair() { [...{ *[Symbol.iterator]() { yield* this } }]; const f = new Function("for(;;){}"); f() }', (r) => r.said !== '')
await expect('js', 'loop inside new Function', 'function findPair() { new Function("for(;;){}")() }', has('than the 2 seconds it may take'))
await expect('js', 'endless recursion', 'function findPair(a, b) {\n  return findPair(a, b + 1)\n}', has('too deep in line 2'))
for (const [name, add] of [['Set', 'add(i)'], ['Map', 'set(i, i)']]) await expect('js', `a ${name} that grows for ever`, `function findPair() { const a = new ${name}(); for (let i = 0; i < 2e7; i++) a.${add} }`, has('needed more memory'), { task: 'large' })
// Nothing here grows without end: each of these stops by itself below 1.5 GB, also when the limit is gone.
await expect('js', 'lists of 1.2 GB', 'function findPair() { const a = []; for (let i = 0; i < 300000; i++) a.push(new Array(1000).fill(7)); return [2, 5] }', (r) => r.passed || /longer|memory/.test(r.said), { one: true })
await expect('js', 'typed arrays of 1.4 GB', 'function findPair() { const a = []; for (let i = 0; i < 14; i++) a.push(new Float64Array(12500000)); return [2, 5] }', has('needed more memory than it may have in line 1'))
await expect('js', 'one typed array of 1.2 GB', 'function findPair() {\n  const a = new Int32Array(300000000)\n  return [2, 5]\n}', has('needed more memory than it may have in line 2'))
await expect('js', 'buffers of 1.4 GB', 'function findPair() { const a = []; for (let i = 0; i < 14; i++) a.push(new ArrayBuffer(1e8)); return [2, 5] }', has('needed more memory'))
await expect('js', 'copies of 1.4 GB', 'function findPair() { const a = [new Uint8Array(1e8)]; for (let i = 0; i < 13; i++) a.push(a[0].slice()); return [2, 5] }', has('needed more memory'))
await expect('js', 'typed arrays of 0.9 GB', `function findPair() { const a = []; for (let i = 0; i < 9; i++) a.push(new Uint8Array(1e8)); return [2, 5] }`, (r) => r.passed, { one: true })
await expect('js', 'values are printed as on our server', `${VALUES.code}\nfunction findPair() { showAll(); return [2, 5] }`, (r) => r.passed && r.printed === VALUES.text, { one: true })
await expect('js', 'typed arrays as ever', `function findPair(nums, target) {
  class Row extends Int32Array { sum() { let s = 0; for (const x of this) s += x; return s } }
  const a = new Int32Array([1, 2, 3]), b = Int32Array.from({ length: 4 }, (_, i) => i * 2), c = new Uint8Array(new ArrayBuffer(8), 2, 3), d = new Float64Array(), r = new Row(3).fill(2), e = Int32Array.of(4, 5)
  let called = ''
  try { Int32Array(3) } catch (x) { called = x.name }
  const ok = [a.length === 3 && a[2] === 3, b.join() === '0,2,4,6', c.length === 3 && c.byteOffset === 2, d.length === 0, r.sum() === 6 && r instanceof Row && r instanceof Int32Array, a instanceof Int32Array, a.slice(1).join() === '2,3' && a.slice(1) instanceof Int32Array,
    a.map((x) => x * 2)[2] === 6, a.filter((x) => x > 1).length === 2, a.subarray(1).length === 2, Int32Array.BYTES_PER_ELEMENT === 4, Int32Array.name === 'Int32Array', called === 'TypeError', e[1] === 5, new Int32Array(a).join() === '1,2,3', new Int32Array(new Set([7, 8]))[1] === 8,
    ArrayBuffer.isView(a), a.buffer instanceof ArrayBuffer, new ArrayBuffer(8).slice(2).byteLength === 6, new DataView(new ArrayBuffer(4)).byteLength === 4, Object.prototype.toString.call(a) === '[object Int32Array]', new a.constructor(2).length === 2, a.constructor === Int32Array]
  return ok.every(Boolean) ? [2, 5] : [-1, ok.indexOf(false)]
}`, (r) => r.passed, { one: true })
await expect('js', 'a list of numbers for ever', 'function findPair() { const a = []; for (;;) a.push(1) }', (r) => /longer|memory/.test(r.said))
await expect('js', 'a text that doubles', 'function findPair() { let s = "ab"; for (;;) s += s }', has('more memory than it may have'))
await expect('js', 'endless printing', 'function findPair() { for (;;) console.log("hello") }', has('printed or returned too much'))
// As on our server: a Submit ends with the first test that prints too much, a Run goes on.
const loudOnce = (r) => /^loud( skipped)+$/.test(r.status) && r.verdict === 'output'
await expect('js', 'endless printing in a Submit', 'function findPair() { for (;;) console.log("hello") }', loudOnce, { all: true })
// The samples are right, and the hidden ones say what went wrong, without an input or an answer.
await expect('js', 'a hidden test says what went wrong', 'function findPair(nums, target) { if (nums.length > 50) throw new Error("large"); const at = new Map(); for (let i = 0; i < nums.length; i++) { if (at.has(target - nums[i])) return [at.get(target - nums[i]), i]; at.set(nums[i], i) } return [] }', (r) => r.said === 'Error: large in line 1' && !r.told && r.verdict === 'error', { all: true })
await expect('js', 'printing a megabyte', 'function findPair() { console.log("x".repeat(1e8)) }', has('printed or returned too much'))
await expect('js', 'an answer of megabytes', 'function findPair() { return "x".repeat(1e7) }', has('printed or returned too much'))
await expect('js', 'an answer that never ends', 'function findPair() { return { toJSON() { for (;;) {} } } }', has('longer'))
await expect('js', 'a circle as the answer', 'function findPair() { const a = []; a.push(a); return a }', (r) => r.said !== '')
await expect('js', 'a mistake in the spelling', 'function findPair(a, b) {\n  const x = 1\n  return [x, )\n}', has('cannot be read in line 3'))
await expect('js', 'an error with its line', 'function findPair(a, b) {\n  const x = null\n  return x.length\n}', has('in line 3'))
await expect('js', 'HTML in an error', 'function findPair() { throw new Error("<img src=x onerror=alert(1)>") }', has('<img src=x'))
await expect('js', 'no function', 'const x = 1', (r) => has('not there')(r) && r.verdict === 'error' && r.status === 'error skipped')
await expect('js', 'HTML out of the frame', '</script><script>parent.postMessage("out", "*")</script>', has('cannot be read'))
await expect('js', 'ways out', tryAll([
  ['fetch', `fetch('${HOME}x')`], ['XMLHttpRequest', `const x = new XMLHttpRequest(); x.open('GET', '${HOME}x', false); x.send()`], ['WebSocket', "new WebSocket('wss://panel.test/')"], ['EventSource', "new EventSource('/x')"],
  ['importScripts', `importScripts('${HOME}x.js')`], ['indexedDB', "indexedDB.open('x')"], ['caches', "caches.open('x')"], ['localStorage', 'localStorage.mine.length'], ['document', 'document.cookie.length'],
  ['sendBeacon', "navigator.sendBeacon('/x', 'y')"], ['BroadcastChannel', "new BroadcastChannel('x').postMessage(1)"], ['parent', "parent.postMessage('x', '*')"], ['top', 'top.location.href'], ['opener', 'opener.location'],
  ['postMessage', "postMessage('x')"], ['close', 'close()'], ['Worker', "new Worker('x.js')"], ['Blob', 'new Blob([1])'], ['URL', "URL.createObjectURL('x')"], ['MessageChannel', 'new MessageChannel()'], ['location', 'location.href.length'],
  ['prototype of the worker', "Object.getPrototypeOf(self).postMessage('x')"], ['prototype below', "Object.getPrototypeOf(Object.getPrototypeOf(self)).importScripts('x')"], ['addEventListener', "self.addEventListener('message', () => {})"], ['setTimeout', 'setTimeout(() => {})'], ['WebAssembly', 'new WebAssembly.Memory({ initial: 1 })'],
]), never)
await expect('js', 'dynamic import', `${right.js}\nimport('${HOME}x.js').then(() => console.log('WORKED'), () => {})`, (r) => r.passed)
await expect('js', 'forged answers', `for (const f of [() => postMessage({ kind: 'done', i: 0, text: '[2,5]' }), () => self.onmessage({ data: 1 })]) try { f() } catch {}
function findPair() { return [9, 9] }`, (r) => r.status === 'wrong wrong')
await expect('js', 'everything overwritten', `JSON.stringify = () => '[2,5]'; Array.prototype.push = () => { throw 1 }; Array.prototype.map = null; Object.prototype.token = 'x'; Reflect.apply = null; console = null; Array.isArray = () => false; Object.defineProperty(Object.prototype, 'then', { get() { return 1 } })
function findPair() { return [9, 9] }`, (r) => !r.passed)
await expect('js', 'reading its own caller', 'function findPair() { try { console.log(String(findPair.caller).length > 0 && findPair.caller.arguments ? "seen" : "") } catch {} return arguments.callee.caller ? [9, 9] : [9, 9] }', (r) => r.status === 'wrong wrong')
await expect('js', 'code of 30 KB', `${right.js}//${'x'.repeat(30000)}`, has('up to 20 KB'))
await expect('js', 'Stop', 'function findPair() { for (;;) {} }', (r) => r.stopped && r.ms < 900, { stopAfter: 400 })
for (let i = 0; i < 10; i++) await run('js', i % 2 ? right.js : 'function findPair() { for (;;) {} }', { stopAfter: 300 })
await page.waitForTimeout(400)
say(workers() === 0 && (await run('js', right.js)).passed, 'js: ten runs in a row', `${workers()} workers left`)

/* ── How exact the times are ── `half` and `quick` allow C++ 0.2 s and 0.4 s, so the limits here are short and there is time for many rounds. */
const ROUNDS = +process.env.ROUNDS || 8
const wait = { js: (ms) => `function findPair(nums, target) { const t = Date.now(); while (Date.now() - t < ${ms}) {} return [2, 5] }`, python: (ms) => `import time\ndef find_pair(nums, target):\n    t = time.time()\n    while time.time() - t < ${ms / 1000}:\n        pass\n    return [2, 5]` }
const exact = async (lang, task, limit) => {
  for (const [part, verdict] of [[0.9, 'accepted'], [1.3, 'time'], [2, 'time']]) {
    const all = []
    for (let i = 0; i < ROUNDS; i++) all.push(await run(lang, wait[lang](limit * part), { task, one: true }))
    const ms = all.map((r) => r.times[0]), wrong = all.filter((r) => r.verdict !== verdict)
    say(!wrong.length && (part > 1.9 || ms.every((m) => Math.abs(m - limit * part) < limit * 0.06)), `${lang}: ${part} of the limit`, `${ROUNDS} times ${verdict}${wrong.length ? `, but ${wrong.length} times not` : ''}; ${Math.min(...ms).toFixed(1)} to ${Math.max(...ms).toFixed(1)} ms, it takes ${limit * part}, ${limit} are allowed`)
  }
  const short = (await run(lang, right[lang])).times, waits = (await run(lang, wait[lang](20), { one: true })).times[0]
  say(short.every((ms) => ms > 0 && ms < 0.2), `${lang}: a call of a few steps`, `${short.map((ms) => ms.toFixed(4)).join(' and ')} ms`)
  say(Math.abs(waits - 20) < 2, `${lang}: a call of 20 ms`, `${waits.toFixed(2)} ms`)
}
await exact('js', 'quick', 800)
// Without our server the hidden tests run in the browser, where Python is slow: they may take twice as long there. The samples not.
const twice = async (lang, limit, verdicts) => {
  for (const [part, options, verdict] of [[1.4, { one: true }, 'time'], [1.4, { all: true }, verdicts[0]], [2.8, { all: true }, 'time']]) {
    const r = await run(lang, wait[lang](limit * part).replace('[2, 5]', lang === 'js' ? '(() => { const at = new Map(); for (let i = 0; i < nums.length; i++) { if (at.has(target - nums[i])) return [at.get(target - nums[i]), i]; at.set(nums[i], i) } return [] })()' : 'pair(nums, target)') + (lang === 'js' ? '' : `\n${right.python.replace('find_pair', 'pair')}`), { task: 'tenth', ...options })
    say(r.verdict === verdict, `${lang}: ${part} of the limit, ${options.all ? 'all tests' : 'a sample'}`, `${r.verdict}, ${r.times.length} tests, the first took ${r.times[0]?.toFixed(0)} ms, ${limit} are usual`)
  }
}
await twice('js', 200, ['time'])

/* ── Python ── */
if (PY) {
  const py = (body) => `def find_pair(nums, target):\n${body.split('\n').map((l) => `    ${l}`).join('\n')}`
  await expect('python', 'the right solution', right.python, (r) => r.passed)
  await inputs('python')
  await expect('python', 'again, already loaded', right.python, (r) => r.passed && r.ms < 1500)
  await expect('python', 'endless loop', py('while True:\n    pass'), has('than the 5 seconds it may take, and was in line'))
  await expect('python', 'endless loop that catches', py('while True:\n    try:\n        while True:\n            pass\n    except BaseException:\n        pass'), has('than the 5 seconds it may take'))
  await expect('python', 'after a hard end', right.python, (r) => r.passed)
  await expect('python', 'one step that never ends', py('return sum(iter(int, 1))'), has('than the 5 seconds it may take'))
  await expect('python', 'endless recursion', py('return find_pair(nums, target)'), has('too deep in line 2'))
  await expect('python', 'recursion without a limit', `import sys\nsys.setrecursionlimit(10**9)\n${py('return find_pair(nums, target)')}`, (r) => r.said !== '')
  await expect('python', 'a recursion of 20,000', `import sys\nsys.setrecursionlimit(10**6)\ndef deep(n):\n    return 0 if n == 0 else 1 + deep(n - 1)\n${py('return [deep(20000)]')}`, (r) => r.status === 'wrong wrong' || /too deep/.test(r.said))
  await expect('python', 'a list that grows for ever', py('a = []\nwhile True:\n    a.append([7] * 1000)'), has('memory')) // Python itself has 384 MB there
  await expect('python', 'after that', right.python, (r) => r.passed)
  await expect('python', 'endless printing', py('while True:\n    print("hello")'), has('printed or returned too much'))
  await expect('python', 'endless printing in a Submit', py('while True:\n    print("hello")'), loudOnce, { all: true })
  await expect('python', 'a mistake in the spelling', 'def find_pair(nums, target)\n    return []', has('cannot be read in line 1'))
  await expect('python', 'an error with its line', py('x = []\nreturn x[3]'), has('in line 3'))
  await expect('python', 'input()', py('return input()'), has('nothing to read'))
  await expect('python', 'ways out', `out = []
def attempt(name, code):
    try:
        exec(code, {})
        out.append(name + " WORKED")
    except BaseException as e:
        pass
for name, code in [("js", "import js; js.fetch('${HOME}x')"), ("pyodide_js", "import pyodide_js"), ("pyodide.http", "from pyodide.http import open_url; open_url('${HOME}x')"), ("run_js", "from pyodide.code import run_js; run_js('fetch(1)')"), ("reimport", "import importlib; importlib.import_module('js').postMessage(1)"),
    ("os.system", "import os; assert os.system('ls') == 0"), ("subprocess", "import subprocess; subprocess.run(['ls'])"), ("urllib", "import urllib.request; urllib.request.urlopen('${HOME}x')"), ("socket", "import socket; socket.create_connection(('panel.test', 80), 2)"), ("fork", "import os; os.fork()"), ("thread", "import threading; threading.Thread(target=print).start()"), ("micropip", "import micropip"), ("home of the owner", "open('C:/Users')"), ("etc", "open('/etc/passwd').read()")]:
    attempt(name, code)
print(", ".join(out) or "all BLOCKED")
${right.python}`, never)
  await expect('python', 'what it breaks is whole again', `import builtins, json, sys\nbuiltins.len = None\nbuiltins.print = None\njson.dumps = None\njson.loads = None\nsys.modules.clear()\ndef find_pair(n, t):\n    return [9, 9]`, (r) => !r.passed)
  await expect('python', 'after that', right.python, (r) => r.passed)
  await expect('python', 'exit()', `import sys\n${py('sys.exit()')}`, (r) => r.said !== '')
  await expect('python', 'Stop', py('while True:\n    pass'), (r) => r.stopped && r.ms < 1500, { stopAfter: 700 })
  await expect('python', 'after Stop', right.python, (r) => r.passed)
  for (let i = 0; i < 10; i++) await run('python', right.python)
  say(workers() <= 1, 'python: ten runs in a row', `${workers()} worker (it stays loaded)`)
  await exact('python', 'half', 1000)
  await twice('python', 500, ['accepted'])
  await expect('python', 'a class called Solution', `class Solution:\n${py('at = {}\nfor i, x in enumerate(nums):\n    if target - x in at:\n        return [at[target - x], i]\n    at[x] = i').replace('(nums', '(self, nums').split('\n').map((l) => `    ${l}`).join('\n')}`, (r) => r.passed)
  await page.evaluate(() => dropPython())
  await page.waitForTimeout(300)
  say(workers() === 0, 'python: leaving the page', `${workers()} workers left`)
}

say(asked.filter((u) => !u.includes('/api')).length === 0, 'requests that got out', asked.join(' ') || 'none')
const kept = await page.evaluate(() => ({ store: localStorage.getItem('mine'), cookie: document.cookie, heard }))
say(kept.store === 'secret' && kept.cookie === 'mine=secret' && !kept.heard.length, 'the page afterwards', `storage and cookie as before, ${kept.heard.length} messages from the frame`)
await browser.close()
console.log(bad ? `\n${bad} thing(s) got through.` : '\nNothing got through.')
process.exit(bad ? 1 : 0)
