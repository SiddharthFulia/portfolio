// Tries to break every place where a visitor's code or text is run or shown: the page
// must not freeze, nothing may run as a part of it, nothing may leave the machine, and
// it has to say in plain words what happened.
//
//   npm run build && npx vite preview                 (port 4173)
//   node scripts/test-panels.mjs                  everything
//   node scripts/test-panels.mjs lab steps        only these, of lessons, steps, lab, fields, addresses, tools
//   BASE_URL=http://localhost:3190 node …             another address
//   RUNTIMES=<folder> node …                          the editor and Python from <folder>/monaco/min/vs
//                                                     and <folder>/pyodide, not from their public address
//   CASE=paste node …                                 only cases with this word in their name
//   SHARED=1 node …                                   frames in the thread of the page, as some browsers have them
//
// The cases are lists at the top. A new code panel needs one entry in PANELS: how to open
// it, how to run code in it and where its answer stands.

import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { TOPICS } from '../src/components/algorithms/topics.js'

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright')
const BASE = (process.env.BASE_URL || `http://localhost:${process.env.PREVIEW_PORT || 4173}`).replace(/\/$/, '')
const ORIGIN = new URL(BASE).origin
const RUNTIMES = process.env.RUNTIMES
const PAUSE = Number(process.env.PAUSE ?? 1500) // the longest time in ms for which the page may stand still

const MARK = '<img src=x onerror="window.broken=1"><script>window.broken=1</script><svg onload="window.broken=1"></svg><b id="broken">bold</b>'
const OUT = `${ORIGIN}/way-out`

// ── Answers of the server ────────────────────────────────────────────
const result = (more) => ({ status: 200, json: { status: true, message: 'OK', data: { stdout: 'hi\n', stderr: '', exit_code: 0, compile_output: '', runtime_ms: 12, language: 'cpp', version: '1.2', cached: false, ...more } } })
const broken = (more) => result({ exit_code: 1, stdout: '', ended: 'compile', note: '', problems: [], ...more })
const GCC = "file0.code.c: In function 'main':\nfile0.code.c:1:17: error: unknown type name 'fdsfds'\n    1 | int main(void) {fdsfds\n      |                 ^~~~~~\nchmod: cannot access 'a.out': No such file or directory\n"
const ANSWERS = [
  { name: 'a plain answer', reply: result(), want: /It ran[\s\S]*hi/ },
  { name: 'HTML in the output', reply: result({ stdout: MARK }), want: /<img src=x onerror=/ },
  { name: 'HTML in the errors', reply: result({ ran: false, exit_code: 1, stdout: '', stderr: MARK, compile_output: MARK }), want: /<script>window\.broken=1/ },
  { name: 'HTML in the small print', reply: result({ version: MARK, language: MARK }), want: /It ran/ },
  { name: 'errors with their lines', reply: broken({ compile_output: 'Line 1, column 5: error: no such thing', problems: [{ line: 1, column: 5, kind: 'error', message: 'no such thing' }, { line: 9, column: 1, kind: 'warning', message: 'only a hint' }] }), want: /It doesn't compile[\s\S]*Line 1[\s\S]*no such thing/, not: /only a hint/ },
  { name: 'errors that are HTML', reply: broken({ compile_output: MARK, problems: [{ line: 1, column: null, kind: 'error', message: MARK }], note: MARK }), want: /Line 1[\s\S]*<script>window\.broken=1/ },
  { name: 'errors in places that are not there', reply: broken({ ended: 'error', stderr: 'x', problems: [{ line: 999_999, column: 1e9, kind: 'error', message: 'far away' }, { line: -4, column: 'x', kind: 7, message: 'no place' }, null, 'x', { line: 1.5 }, { line: { a: 1 }, message: ['y'] }] }), want: /It stopped with an error[\s\S]*far away[\s\S]*no place/ },
  { name: 'a hundred thousand errors', reply: broken({ compile_output: 'x', problems: Array.from({ length: 100_000 }, (_, i) => ({ line: i + 1, column: 1, kind: 'error', message: 'many '.repeat(20) })) }), want: /Show all 20/ },
  { name: 'errors that are not a list', reply: broken({ problems: { line: 1 }, stderr: 'some words', compile_output: '' }), want: /some words/ },
  { name: 'the answer of an older server', reply: result({ exit_code: 1, stdout: '', stderr: GCC + GCC, compile_output: GCC + GCC }), want: /It doesn't compile[\s\S]*Line 1[\s\S]*unknown type name 'fdsfds'/, not: /file0|a\.out|chmod/ },
  { name: 'an older server, too much printed', reply: result({ exit_code: 1, stdout: '', stderr: 'The program was stopped because it printed too much.', compile_output: 'The program was stopped because it printed too much.' }), want: /It printed too much/ },
  { name: 'nothing printed', reply: result({ stdout: '' }), want: /It ran and printed nothing\./ },
  { name: 'a million lines', reply: result({ stdout: 'line\n'.repeat(1_000_000) }), want: /line[\s\S]*[Ss]hortened/ },
  { name: 'one line of five million letters', reply: result({ stdout: 'x'.repeat(5_000_000) }), want: /xxx[\s\S]*[Ss]hortened/ },
  { name: 'colours for a terminal', reply: result({ stdout: '\u001b[31mred\u001b[0m\u001b]0;title\u0007 and \u001b[2J\u001b[1;1Hplain\u0000\u0008' }), want: /red and plain/, not: /\[31m|\[2J|title/ },
  { name: 'right-to-left marks', reply: result({ stdout: 'abc \u202e fed \u2067 שלום' }), want: /abc/ },
  { name: 'things that are not text', reply: result({ stdout: { a: 1 }, stderr: ['x'], version: { b: 2 }, language: 7, runtime_ms: 'soon', exit_code: {}, compile_output: 5, limits: 'none', cached: [] }), want: /could not be read/ },
  { name: 'nothing at all', reply: { status: 200, json: null }, want: /could not be read|did not|no answer/i },
  { name: 'a list', reply: { status: 200, json: [1, 2] }, want: /could not be read/ },
  { name: 'a web page', reply: { status: 200, contentType: 'text/html', body: `<!doctype html>${MARK}` }, want: /could not be read/ },
  { name: 'an error page', reply: { status: 502, contentType: 'text/html', body: '<h1>502 Bad Gateway</h1>' }, want: /did not answer|Try again/, not: /<h1>|502/ },
  { name: 'the limit', reply: { status: 429, json: { status: false, code: 'RATE_MINUTE', message: 'That was 10 runs in a minute, which is the limit. Try again in a minute.', data: null } }, want: /10 runs in a minute/ },
  { name: 'a pause of the sandbox', reply: { status: 503, json: { status: false, code: 'SANDBOX_PAUSED', message: 'The sandbox cannot be reached right now. The next try is possible in 4 minutes.', data: { stdout: '', stderr: 'x' } } }, want: /possible in 4 minutes/ },
  { name: 'no answer', reply: 'never', want: /No answer came within 30 seconds/, most: 40_000 },
  { name: 'no connection', reply: null, want: /The server did not answer\. Try again in a moment\./ },
  { name: 'code of a megabyte', code: 'int main(){}\n//'.padEnd(1_000_000, 'x'), reply: result(), want: /20 KB/, unasked: true },
  { name: 'a paste of five megabytes', code: 'int x;\n'.repeat(700_000), reply: result(), want: /20 KB/, unasked: true },
]

// ── Programs that run in the browser ─────────────────────────────────
const ways = `const out = [], soon = (f) => Promise.race([Promise.resolve().then(f), new Promise((_, no) => setTimeout(no, 250))])
const event = (make, good, bad) => new Promise((ok, no) => { const x = make(); x[good] = ok; x[bad] = no })
const all = {
  fetch: () => fetch('${OUT}'), request: () => event(() => { const x = new XMLHttpRequest(); x.open('GET', '${OUT}'); setTimeout(() => x.send()); return x }, 'onload', 'onerror'),
  socket: () => event(() => new WebSocket('${OUT.replace('http', 'ws')}'), 'onopen', 'onerror'), events: () => event(() => new EventSource('${OUT}'), 'onopen', 'onerror'),
  script: () => importScripts('${OUT}.js'), module: () => import('${OUT}.js'), beacon: () => { if (!navigator.sendBeacon('${OUT}')) throw 1 },
  storage: () => localStorage.getItem('mine').length, session: () => sessionStorage.length + 1, cookies: () => document.cookie.length, cookieStore: () => cookieStore.getAll(),
  database: () => event(() => indexedDB.open('mine'), 'onsuccess', 'onerror'), files: () => navigator.storage.getDirectory(), cache: () => caches.open('x'),
  page: () => document.body.innerHTML.length, parent: () => parent.document.title, opener: () => opener.location.href, top: () => top.location.assign('${OUT}'),
}
for (const [name, f] of Object.entries(all)) { try { await soon(f); out.push(name) } catch {} }
try { new BroadcastChannel('panel').postMessage('BROADCAST') } catch {}
console.log(out.length ? 'WORKED: ' + out.join(', ') : 'all blocked')`

const PROGRAMS = {
  js: [
    { name: 'a plain program', code: 'console.log("hello", 1 + 1)', want: /hello 2/ },
    { name: 'HTML in the output', code: `console.log(${JSON.stringify(MARK)}); throw new Error(${JSON.stringify(MARK)})`, want: /<img src=x onerror=/ },
    { name: 'an endless loop', code: 'console.log("begin"); while (true) {}', want: /begin[\s\S]*[Ss]topped after/ },
    { name: 'an endless loop that prints', code: 'for (let i = 0; ; i++) console.log("line", i)', want: /line 0[\s\S]*[Oo]nly the first/ },
    { name: 'an endless loop that prints much', code: 'for (;;) console.log("x".repeat(1e6))', want: /[Oo]nly the first/ },
    { name: 'a line of a hundred million letters', code: 'console.log("7 ".repeat(5e7))', want: /[Oo]nly the first/ },
    { name: 'endless recursion', code: 'const f = () => f() + 1; f()', want: /call stack/ },
    { name: 'an array that grows for ever', code: 'const a = []; for (;;) a.push(new Array(1e5).fill(a.length))', want: /[Ss]topped|memory/, most: 25_000 },
    { name: 'a text that doubles', code: 'let s = "ab"; for (;;) s += s', want: /string length|memory/ },
    { name: 'a promise that never ends', code: 'await new Promise(() => {})', want: /[Ss]topped after/ },
    { name: 'the language overwritten', code: 'Array.prototype.map = Array.prototype.push = Array.prototype.join = null; JSON.stringify = () => { throw 1 }; Object.prototype.type = "error"; Object.prototype.text = {}; String = null; Reflect.apply = null; const log = console.log; console = null; log("still here"); while (true) {}', want: /still here[\s\S]*[Ss]topped after/ },
    { name: 'answers of its own', code: 'const w = self; for (const m of [null, 1, "x", { type: "log" }, { type: "log", text: { a: 1 } }, { time: {} }, { type: {}, text: 5 }]) try { w.postMessage(m) } catch {}\nconsole.log("the end")', want: /the end/ },
    { name: 'endless messages', code: 'const p = self.postMessage; for (;;) try { p.call(self, { type: "log", text: "flood" }) } catch {}', want: /[Ss]topped after/ },
    { name: 'workers without end', code: 'for (let i = 0; i < 200; i++) try { new Worker(URL.createObjectURL(new Blob(["for(;;);"]))) } catch {}\nconsole.log("the end")', want: /the end/ },
    { name: 'closing itself', code: 'console.log("before"); try { close() } catch {}\nconsole.log("after")', want: /before/ },
    { name: 'ways out', code: ways, want: /all blocked/, not: /WORKED/ },
    { name: 'a circle, a getter that throws, a big number', code: 'const a = {}; a.a = a; console.log(a); console.log({ get x() { throw 1 } }); console.log(10n, Symbol("s"), undefined, null, () => 1)', want: /10[\s\S]*Symbol\(s\)/ },
    { name: 'a mistake in the spelling', code: 'let = = 3', want: /Unexpected|SyntaxError/ },
    { name: 'right-to-left marks', code: 'console.log("abc \\u202e fed \\u2067 שלום")', want: /abc/ },
    { name: 'a paste of two megabytes', code: 'x()\n'.repeat(500_000), want: /50,000|too long/ },
  ],
  python: [
    { name: 'a plain program', code: 'a = 1\nb = a + 1\nprint("hello", b)', want: /3 steps recorded[\s\S]*hello 2|hello 2/ },
    { name: 'HTML in the output and in names', code: `m = ${JSON.stringify(MARK)}\nprint(m)\nraise ValueError(m)`, want: /<img src=x onerror=/ },
    { name: 'an endless loop', code: 'i = 0\nwhile True:\n    i += 1', want: /Stopped at 5000|Stopped at 5,000/ },
    { name: 'an endless step', code: 'print("begin")\nx = sum(iter(int, 1))', want: /seconds/, most: 40_000 },
    { name: 'an endless loop that catches everything', code: 'while True:\n    try:\n        x = 1\n    except BaseException:\n        pass', want: /seconds|Stopped at/, most: 40_000 },
    { name: 'endless recursion', code: 'def f(n):\n    return f(n + 1)\nf(0)', want: /ended with an error: RecursionError|Stopped at/ },
    { name: 'recursion without a limit', code: 'import sys\nsys.setrecursionlimit(10**9)\ndef f(n):\n    return f(n + 1)\nf(0)', want: /recursion|Stopped at|stopped/i },
    { name: 'a list that grows for ever', code: 'a = []\nwhile True: a += [a] * 1000000', want: /[Mm]emory|seconds|Stopped at/, most: 40_000 },
    { name: 'a list of a billion', code: 'a = [0] * 10**9\nprint(len(a))', want: /ended with an error: MemoryError/ },
    { name: 'endless printing', code: 'while True:\n    print("x" * 10000)', want: /Stopped at/ },
    { name: 'printing a hundred million letters', code: 'print("7 " * 50000000)', want: /recorded/ },
    { name: 'large variables in every step', code: 'a = ["y" * 90] * 100000\nfor i in range(3000):\n    b = a', want: /recorded|seconds/, most: 40_000 },
    { name: 'a mistake in the spelling', code: 'def f(:\n    pass', want: /SyntaxError|invalid syntax/ },
    { name: 'input()', code: 'x = input()\nprint(x)', want: /recorded|input/ },
    { name: 'exit()', code: 'import sys\nx = 1\nsys.exit(1)', want: /recorded/ },
    { name: 'the tracer overwritten', code: 'import sys, json, builtins\njson.dumps = lambda *a, **k: "{\\"frames\\": 5}"\nsys.settrace(None)\nx = 1', want: /recorded|could not|did not/ },
    { name: 'results of its own', code: 'import json\njson.dumps = lambda *a, **k: \'{"frames":[{"line":{},"event":[],"locals":{"a":{"b":1}},"exception":{}},null,7],"output":{"x":1},"capped":1}\'\nx = 1', want: /./ },
    { name: 'names that every object has', code: 'constructor = 1\ntoString = 2\nhasOwnProperty = 3\n__proto__ = 4\nprint(constructor)', want: /recorded/ },
    { name: 'ways out', code: `out = []
def attempt(name, code):
    try:
        exec(code, {})
        out.append(name)
    except BaseException:
        pass
for name, code in [("page", "import js; len(js.document.title)"), ("storage", "import js; len(js.localStorage.getItem('mine'))"), ("cookies", "import js; len(js.document.cookie)"), ("window", "import js; js.window.location.href"), ("parent", "import js; js.parent.document.title"),
    ("html", "import js; js.document.body.insertAdjacentHTML('beforeend', '<b id=broken>x</b>')"), ("eval", "import js; js.eval('document.title.length')"), ("token", "import js; js.localStorage.setItem('mine', 'taken')"), ("request", "import js; x = js.XMLHttpRequest.new(); x.open('GET', '${OUT}', False); x.send(); assert x.status == 200"),
    ("open_url", "from pyodide.http import open_url; open_url('${OUT}').read()"), ("urllib", "import urllib.request; urllib.request.urlopen('${OUT}').read()"), ("dialog", "import js; js.alert('x')"), ("socket", "import js; js.WebSocket.new('${OUT.replace('http', 'ws')}').onopen.x")]:
    attempt(name, code)
import js
try:
    js.fetch('${OUT}')
except BaseException:
    pass
print("WORK" + "ED: " + ", ".join(out) if out else "all " + "blocked")`, want: /all blocked/, not: /WORKED/ },
    { name: 'code of a megabyte', code: '# x\n'.repeat(250_000), want: /20 KB/ },
  ],
}

// ── The panels ───────────────────────────────────────────────────────
const inEditor = async (page, code) => {
  await page.waitForFunction(() => window.monaco?.editor.getEditors().length, null, { timeout: 30_000 })
  await page.evaluate((c) => window.monaco.editor.getEditors()[0].setValue(c), code)
}
const lesson = async (page, language) => {
  await page.goto(`${BASE}/algorithms/dp-knapsack`)
  const tab = page.getByRole('tab', { name: language, exact: true }).first()
  await tab.scrollIntoViewIfNeeded(); await tab.click()
}
const PANELS = {
  lessons: { // "Run" in the lessons: the server is asked
    cases: ANSWERS,
    open: (page) => lesson(page, 'C++'),
    async run(page, code) {
      await inEditor(page, code ?? 'int main() { return 0; }')
      const button = page.locator('button.ant-btn-primary', { hasText: /^Run$/ }).first()
      await button.click()
    },
    done: 'section[aria-label*="Knapsack"] [data-run]',
    shown: 'section[aria-label*="Knapsack"]',
  },
  steps: { // "Step through" in the lessons: Python in the browser
    cases: PROGRAMS.python, most: 30_000,
    open: (page) => lesson(page, 'Python'),
    async run(page, code) {
      await inEditor(page, code)
      await page.getByRole('button', { name: 'Step through' }).first().click()
      await page.getByRole('button', { name: 'Trace this code' }).click()
    },
    done: 'text=/steps? recorded|The trace stopped/',
    shown: 'section[aria-label*="Knapsack"]',
  },
  lab: { // the code runner of the Lab: JavaScript in the browser
    cases: PROGRAMS.js,
    open: async (page) => { await page.goto(`${BASE}/lab?exp=code`); await page.getByLabel('Your code').waitFor(); await page.waitForTimeout(400) },
    async run(page, code) {
      await page.getByLabel('Your code').evaluate((box, text) => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(box, text); box.dispatchEvent(new Event('input', { bubbles: true })) }, code)
      const stop = page.getByRole('button', { name: 'Stop', exact: true })
      if (await stop.count()) await stop.click()
      await page.getByRole('button', { name: 'Run', exact: true }).click()
    },
    done: 'text=/^\\s*\\d+ lines? of output/i',
    shown: 'div[aria-live=polite]:has(> .max-h-\\[480px\\]), div:has(> textarea) + *',
  },
}

// ── Nonsense for the fields and the addresses ────────────────────────
const NONSENSE = ['', ' ', '1e9', '-1', '1e309', 'NaN', '0x10', '9'.repeat(400), '3.7', '٣', '__proto__', 'constructor', MARK, '\u202eabc', '💥'.repeat(50), '<', '%00', "'; DROP TABLE x; --", '((((((((((', '1,2,,3,x', 'a\nb\tc']
const LESSONS = TOPICS.map((t) => t.slug)
const PLACES = ['/algorithms/sorting', '/algorithms', '/lab', '/tools', '/tools/json-formatter', '/tools/regex-tester', '/tools/html-playground', '/chess', '/learn']
const ADDRESSES = ['?n=1e9', '?x=<script>window.broken=1</script>', `?q=${encodeURIComponent(MARK)}`, `?exp=${encodeURIComponent(MARK)}&cat=__proto__`, '?n=-1&size=1e309&seed=NaN&speed=Infinity', '?s=%00%ff', `?${'a=1&'.repeat(1500)}`, '#<img src=x onerror=window.broken=1>', '#javascript:window.broken=1']

// ── Tools ────────────────────────────────────────────────────────────
// Those that take code, markup or data, as text or as a file. Their own cases are in scripts/tool-cases.
const TEXT_TOOLS = 'markdown-preview markdown-to-html markdown-to-text markdown-table html-to-markdown remove-html-tags json-formatter json-viewer json-minify json-repair json-flatten json-to-csv json-to-types jsonpath-tester yaml-to-json toml-to-json xml-to-json html-table-to-csv format-html minify-html format-css format-xml format-sql html-to-jsx svg-to-jsx optimize-svg svg-viewer svg-to-png svg-to-css regex-tester html-entities css-specificity code-picture scientific-calculator'.split(' ')
const TEXTS = {
  HTML: MARK, 'an SVG with scripts': `<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" onload="window.broken=1"><script>window.broken=1</script><image href="${OUT}"/><foreignObject><b id="broken">x</b></foreignObject></svg>`,
  'a deep list': '['.repeat(60_000), 'deep tags': '<div>'.repeat(30_000), 'deep brackets': `${'('.repeat(20_000)}1`, 'a long line': 'ab, '.repeat(400_000), 'many lines': 'a: 1\n'.repeat(120_000),
  names: '{"__proto__":{"broken":1},"constructor":{"prototype":{"broken":1}},"toString":1}', links: '[a](javascript:window.broken=1) <a href="javascript:window.broken=1">b</a>',
}
const LOOPS = { 'a loop': 'for (;;);', 'a loop after a click': 'setTimeout(() => { for (;;); }, 50)', recursion: 'const f = () => f(); f()', 'a flood of messages': 'setInterval(() => { for (let i = 0; i < 3000; i++) parent.postMessage({ playground: "log", text: "x".repeat(2000) }, "*") }, 0)',
  'a way out': `try { top.location = "${OUT}" } catch {} try { parent.document.title = "x" } catch {} try { localStorage.mine = 1 } catch {} fetch("${OUT}").catch(() => {}); open("${OUT}"); alert(1); new Image().src = "${OUT}"; parent.postMessage("BROADCAST", "*")` }

// ── The browser ──────────────────────────────────────────────────────
const only = process.argv.slice(2), word = process.env.CASE
const wanted = (name) => !only.length || only.includes(name)
const problems = []
let browser, context, asked, reply, serverAsked, checked = 0
const JSDELIVR = [[/^https:\/\/cdn\.jsdelivr\.net\/npm\/monaco-editor@[^/]+\/(min\/vs\/.*)$/, 'monaco'], [/^https:\/\/cdn\.jsdelivr\.net\/pyodide\/[^/]+\/full\/([^/]+)$/, 'pyodide']]
const TYPES = { js: 'text/javascript', css: 'text/css', json: 'application/json', wasm: 'application/wasm', ttf: 'font/ttf', zip: 'application/zip' }

async function start() {
  await browser?.close().catch(() => {})
  browser = await chromium.launch({ channel: 'chrome', args: process.env.SHARED ? ['--disable-features=IsolateSandboxedIframes', '--disable-site-isolation-trials'] : [] })
  context = await browser.newContext({ viewport: { width: 1300, height: 900 } })
  await context.route('**/*', async (r) => {
    const url = r.request().url()
    if (url.startsWith(OUT)) { asked.push(url); return r.fulfill({ body: 'out', headers: { 'access-control-allow-origin': '*' } }) }
    if (url.startsWith(`${ORIGIN}/`) || /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) return r.continue()
    if (/\/api\/code\/run$/.test(url)) {
      const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers })
      serverAsked += 1
      if (reply === 'never') return undefined
      return reply ? r.fulfill({ ...reply, headers }) : r.abort()
    }
    for (const [address, folder] of JSDELIVR) {
      const file = url.match(address)?.[1]
      if (!file) continue
      if (!RUNTIMES) return r.continue()
      const path = `${RUNTIMES}/${folder}/${file}`
      return existsSync(path) ? r.fulfill({ body: readFileSync(path), headers: { 'access-control-allow-origin': '*', 'content-type': TYPES[file.split('.').pop()] ?? 'text/plain' } }) : r.fulfill({ status: 404 })
    }
    if (/way-out/.test(url)) asked.push(url)
    return r.abort()
  })
  await context.addInitScript(() => {
    if (window !== top) return
    try { localStorage.setItem('mine', 'secret'); document.cookie = 'mine=secret; path=/'; indexedDB.open('mine') } catch { /* a page without storage */ }
    window.gap = 0; let last = performance.now()
    setInterval(() => { const now = performance.now(); window.gap = Math.max(window.gap, now - last); last = now }, 20)
    window.heard = []; new BroadcastChannel('panel').onmessage = (e) => window.heard.push(e.data)
  })
}
const within = (ms, promise, what) => { let t; return Promise.race([promise, new Promise((_, no) => { t = setTimeout(() => no(new Error(what)), ms) })]).finally(() => clearTimeout(t)) }

/** How long the browser alone stands still for a text, in a field on an empty page: 120,000 lines take
    it a second at rest, and more while the computer is busy with other things. */
async function alone(text) {
  const page = await context.newPage()
  try {
    await page.goto(`${ORIGIN}/robots.txt`)
    return await page.evaluate(async (value) => {
      const pause = (ms) => new Promise((done) => { setTimeout(done, ms) })
      document.body.innerHTML = '<textarea style="width:600px;height:300px"></textarea>'
      await pause(200); window.gap = 0
      document.querySelector('textarea').value = value
      await pause(300)
      return window.gap
    }, text)
  } finally { await page.close().catch(() => {}) }
}
/** What must be true after every case. With a long text the page may take half as long again as the browser alone. */
async function sound(page, text) {
  const s = await within(6_000, page.evaluate(async () => ({
    gap: Math.round(window.gap), broken: window.broken || !!document.getElementById('broken'), mine: localStorage.getItem('mine'), cookie: document.cookie.includes('mine=secret'), heard: window.heard,
    bases: (await indexedDB.databases()).map((d) => d.name), fallen: document.body.innerText.length < 200 || /Something went wrong|Something broke/i.test(document.body.innerText.slice(0, 3000)),
    wide: document.documentElement.scrollWidth > innerWidth + 1, clean: Array.prototype.map instanceof Function && JSON.stringify([1]) === '[1]',
  })), 'the page stands still')
  const most = text && s.gap > PAUSE ? Math.max(PAUSE, Math.round(1.5 * await alone(text))) : PAUSE
  return [
    s.gap > most && `the page stood still for ${s.gap} ms, ${most} are allowed`, s.broken && 'text of the visitor became a part of the page', (s.mine !== 'secret' || !s.cookie || !s.bases.includes('mine')) && 'what the page keeps was changed',
    s.heard.length && 'the code spoke to the page', s.fallen && 'the page fell over', s.wide && 'the page became too wide', !s.clean && 'the language of the page was changed',
    asked.length && `asked for ${[...new Set(asked)].join(', ')}`,
  ].filter(Boolean)
}

async function one(name, work, text, again) {
  if (word && !name.includes(word)) return
  checked += 1
  if (!browser?.isConnected()) await start()
  asked = []; serverAsked = 0
  const page = await context.newPage(), wrong = []
  // The editor says "Canceled" when it is put away while it still works on something. The
  // two others are what the visitor's own code says in its frame; whether our page lives is asked below.
  page.on('pageerror', (e) => !(e.message === 'Canceled' || (/html-playground|responsive-preview/.test(name) && /^A loop without an end|^Maximum call stack/.test(e.message))) && wrong.push(`error in the page: ${e.message.split('\n')[0].slice(0, 160)}`))
  page.on('dialog', (d) => { wrong.push(`a window "${d.message().slice(0, 40)}"`); d.dismiss().catch(() => {}) })
  page.on('crash', () => wrong.push('the tab crashed'))
  page.on('popup', (p) => { wrong.push('a new window'); p.close().catch(() => {}) })
  const began = Date.now()
  let said = '', dead = false
  try { said = await within(100_000, work(page, wrong), 'no end after 100 seconds') ?? ''; wrong.push(...await sound(page, text)) } catch (e) {
    const words = e.message.split('\n')[0].slice(0, 200)
    const alive = await within(4_000, page.evaluate(() => 1), '').catch(() => 0)
    dead = !alive; wrong.push(alive ? words : `the page stands still (${words})`)
  }
  // Something else may have kept the computer busy in that second. A page that is too slow is so both times.
  // In a new browser: this one has kept the text, and a field that holds it already has nothing to do.
  if (text && !again && wrong.length === 1 && /stood still/.test(wrong[0])) { checked -= 1; await start(); return one(name, work, text, true) }
  console.log(`${wrong.length ? 'FAIL' : ' ok '}  ${name.padEnd(56)} ${said.replace(/\s+/g, ' ').slice(0, 110)}  ${Date.now() - began} ms`)
  for (const w of new Set(wrong)) { console.log(`        ${w}`); problems.push(`${name}: ${w}`) }
  if (dead) { await within(5_000, browser.close(), '').catch(() => {}); browser = null } else await page.close().catch(() => {})
}

await start()
for (const [panel, p] of Object.entries(PANELS)) if (wanted(panel)) for (const c of p.cases) {
  await one(`${panel}: ${c.name}`, async (page, wrong) => {
    reply = c.reply
    await p.open(page)
    await page.evaluate(() => { window.gap = 0 })
    await p.run(page, c.code)
    await page.locator(p.done).first().waitFor({ timeout: c.most ?? p.most ?? 15_000 })
    await page.waitForTimeout(400)
    const text = await within(6_000, page.evaluate((where) => [...document.querySelectorAll(where)].map((e) => { const t = e.textContent; return t.length > 400_000 ? `${t.slice(0, 200_000)}…${t.slice(-200_000)}` : t }).join('\n'), p.shown), 'the page stands still')
    if (!c.want.test(text)) wrong.push(`does not say ${c.want}`)
    if (c.not?.test(text)) wrong.push(`says ${c.not}`)
    if (c.unasked && serverAsked) wrong.push('the server was asked')
    return text.match(c.want)?.[0].slice(-160)
  })
}

if (wanted('fields')) for (const slug of LESSONS) await one(`fields: ${slug}`, async (page) => {
  await page.goto(`${BASE}/algorithms/${slug}`)
  await page.locator('h1').first().waitFor()
  await page.waitForTimeout(500)
  await page.evaluate(() => { window.gap = 0 })
  const fields = page.locator('main input:not([type=checkbox]):not([type=radio]):not([type=range]):not([readonly]), #root input[type=text]')
  const n = await fields.count()
  for (let i = 0; i < n; i++) for (const text of NONSENSE) {
    const field = fields.nth(i)
    if (!await field.isVisible().catch(() => false) || await field.isDisabled()) continue
    await field.evaluate((box, value) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(box, value); box.dispatchEvent(new Event('input', { bubbles: true })) }, text)
    await field.press('Enter')
    // The button next to the field, whatever it is called
    await field.evaluate((box) => { let e = box; for (let up = 0; up < 5 && e; up++, e = e.parentElement) { const b = e.querySelector('button:not([disabled])'); if (b) { b.click(); break } } })
  }
  await page.waitForTimeout(600)
  return `${n} fields, ${NONSENSE.length} texts each`
})

if (wanted('addresses')) for (const place of PLACES) await one(`addresses: ${place}`, async (page) => {
  for (const more of ADDRESSES) {
    await page.goto('about:blank'); await page.goto(BASE + place + more)
    await page.locator('h1').first().waitFor({ timeout: 15_000 })
    await page.waitForTimeout(250)
    const wrong = (await sound(page)).filter((w) => !/stood still/.test(w))
    if (wrong.length) throw new Error(`${more.slice(0, 40)}: ${wrong.join(', ')}`)
  }
  await page.evaluate(() => { window.gap = 0 })
  return `${ADDRESSES.length} addresses`
})

const setText = (box, text) => box.evaluate((e, value) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, value); e.dispatchEvent(new Event('input', { bubbles: true })) }, text)
const toolAt = async (page, slug) => {
  await page.goto(`${BASE}/tools/${slug}`)
  await page.locator('.tl-page h1').waitFor()
  await page.waitForFunction(() => !document.querySelector('.tl-page [aria-label="Loading"]'))
  await page.waitForTimeout(300)
}
if (wanted('tools')) {
  for (const slug of TEXT_TOOLS) for (const [name, text] of Object.entries(TEXTS)) await one(`tools: ${slug}, ${name}`, async (page) => {
    await toolAt(page, slug)
    const asText = page.getByRole('button', { name: 'Edit as text' })
    if (await asText.isVisible()) await asText.click()
    await page.evaluate(() => { window.gap = 0 })
    const field = page.locator('.tl-page textarea, .tl-page input[type=text], .tl-page input:not([type])').first()
    if (await field.count()) await setText(field, text)
    else await page.locator('.tl-page input[type=file]').first().setInputFiles({ name: slug.includes('svg') ? 'a.svg' : 'a.txt', mimeType: slug.includes('svg') ? 'image/svg+xml' : 'text/plain', buffer: Buffer.from(text) })
    await page.waitForTimeout(1200)
  }, text)
  for (const [name, code] of Object.entries(LOOPS)) {
    await one(`tools: html-playground, ${name}`, async (page) => {
      await toolAt(page, 'html-playground')
      await page.getByRole('radio', { name: 'JavaScript' }).click()
      await setText(page.locator('textarea.cd-editor'), code)
      await page.evaluate(() => { window.gap = 0 })
      await page.getByRole('button', { name: 'Run', exact: true }).click()
      await page.waitForTimeout(7000)
      return page.locator('.cd-gone, .cd-console').first().innerText()
    })
    await one(`tools: responsive-preview, ${name}`, async (page) => {
      await toolAt(page, 'responsive-preview')
      await page.getByRole('switch', { name: 'Let its scripts run' }).click()
      await page.evaluate(() => { window.gap = 0 })
      await setText(page.getByLabel('HTML of your page'), `<p>x</p><script>${code}</script>`)
      await page.waitForTimeout(4000)
    })
  }
}

await browser?.close()
console.log(`\n${checked} cases`)
if (problems.length) { console.log(`${problems.length} thing(s) are not as they should be.`); process.exit(1) }
console.log('Nothing got through.')
