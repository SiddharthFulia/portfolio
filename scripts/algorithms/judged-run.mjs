// Runs solutions the way our server does: one program for each (code/judged.js), compiled
// once, that takes its tests from stdin one after the other. Times are those of the calls alone.
//
//   const got = await runJudged(jobs, { lanes, versions })   → Map: key → a list, one entry for each input
//   jobs     { key, p, code, lang, inputs, ms, version }     ms: a single test is stopped after this (default 10 s)
//   entry    { out, ms } or { error, ms, late, fault, line, text }, with `printed` and, on Linux, `memory` in MB
//            (the most that the program has used so far). `late` only when its time was up.
//            `ms` is the processor's time where the machine tells it, as on the server: see cpu.mjs
//            A test that is stopped or breaks the program does not touch the ones behind it.
//
// Compilers: java, c and cpp from COMPILERS (see run-code.mjs), python and node from this
// machine, and what is on the PATH for the others. `canRun(lang)` says whether they are there.
//
// Whoever imports this runs inside the limit for memory of limited.mjs, on Windows, without asking for it.
import './limited.mjs'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileSaid, crashSaid } from '../../src/algorithms/code/mistakes.js'
import { FELL, judged, reader, stdinOf, timeOf } from '../../src/algorithms/code/judged.js'
import { withoutMarks } from '../../src/algorithms/code/languages.js'
import { cpuOf } from './cpu.mjs'
import { NO_ROOM, TRIES, noRoom, roomAgain } from './full.mjs'

const WIN = process.platform === 'win32', HOME = process.env.COMPILERS
const inside = (name) => (HOME && existsSync(`${HOME}/${name}`) ? `${HOME}/${name}/${readdirSync(`${HOME}/${name}`)[0]}/bin/` : '')
const JDK = inside('jdk'), GCC = inside('gcc'), exe = (at, name) => `${at}${name}${WIN && at ? '.exe' : ''}`
const ENV = { ...process.env, ...(GCC && { PATH: `${GCC}${path.delimiter}${process.env.PATH}` }), DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' }

const found = (tool) => { try { execFileSync(WIN ? 'where' : 'which', [tool], { stdio: 'pipe' }); return true } catch { return false } }
const TSC = found('tsc')
// How each one is compiled and started: the same flags as in the room of the server. Java alone gets its memory
// in numbers: by itself it takes a 64th of the machine at once, and a quarter of it when it grows.
const gcc = (tool, std, ...more) => (at, v) => [exe(GCC, tool), ['-O2', '-w', `-std=${v ?? std}`, ...more, '-fmax-errors=20', '-o', `${at}/main.exe`, `${at}/main.${tool === 'gcc' ? 'c' : 'cpp'}`, '-lm', ...(WIN ? ['-Wl,--stack,268435456'] : [])]]
const jvm = (main) => (at) => [exe(JDK, 'java'), ['-Xss64m', '-Xms192m', '-Xmx700m', '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=4', '-cp', at, main]]
const HOW = {
  c: { make: gcc('gcc', 'gnu17'), run: (at) => [`${at}/main.exe`, []] },
  cpp: { make: (at, v) => { const [tool, args] = gcc('g++', 'c++17')(at, v); return [tool, ['-I', headers(v ?? 'c++17'), ...args]] }, run: (at) => [`${at}/main.exe`, []] },
  java: { make: (at, v) => [exe(JDK, 'javac'), ['-J-Xms64m', '-J-Xmx600m', '-J-XX:+UseSerialGC', ...(v ? ['--release', v] : []), '-nowarn', '-Xlint:-options', '-encoding', 'UTF-8', '-d', at, `${at}/Main.java`]], run: jvm('Main') },
  python: { run: (at) => ['python', ['-I', `${at}/main.py`]] },
  js: { run: (at) => [process.execPath, ['--stack-size=3900', `${at}/main.js`]] },
  // Without tsc on this machine esbuild takes the types away, and nobody looks at them.
  ts: { make: (at) => !TSC ? [process.execPath, ['-e', `const fs = require('fs'); try { fs.writeFileSync('main.js', require(${JSON.stringify(fileURLToPath(new URL('../../node_modules/esbuild', import.meta.url)))}).transformSync(fs.readFileSync('main.ts', 'utf8'), { loader: 'ts', format: 'cjs', sourcemap: 'inline', sourcefile: 'main.ts' }).code) } catch (e) { for (const { location: at, text } of e.errors) console.log('main.ts(' + at.line + ',' + at.column + '): error TS1000: ' + text); process.exitCode = 1 }`], { cwd: at }] : ['tsc', ['--target', 'es2023', '--module', 'commonjs', '--ignoreConfig', '--skipLibCheck', '--inlineSourceMap', '--strict', 'false', `${at}/main.ts`]], run: (at) => [process.execPath, ['--enable-source-maps', '--stack-size=3900', `${at}/main.js`]] },
  rust: { make: (at, v) => ['rustc', ['-O', '-A', 'warnings', '--edition', v ?? '2021', '-o', `${at}/main.exe`, `${at}/main.rs`]], run: (at) => [`${at}/main.exe`, []] },
  go: { make: (at) => ['go', ['build', '-o', `${at}/main.exe`, `${at}/main.go`]], run: (at) => [`${at}/main.exe`, []] },
  csharp: { files: { 'Main.csproj': '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><Nullable>disable</Nullable><ImplicitUsings>disable</ImplicitUsings><AllowUnsafeBlocks>true</AllowUnsafeBlocks><InvariantGlobalization>true</InvariantGlobalization><TieredPGO>false</TieredPGO><NoWarn>$(NoWarn);CS0162;CS0168;CS0219;CS0414;CS0649;CS8632</NoWarn><AssemblyName>main</AssemblyName></PropertyGroup></Project>' }, make: (at) => ['dotnet', ['build', `${at}/Main.csproj`, '-c', 'Release', '-v', 'q', '-o', `${at}/out`]], run: (at) => ['dotnet', [`${at}/out/main.dll`]] },
  kotlin: { make: (at) => ['kotlinc', [`${at}/Main.kt`, '-nowarn', '-include-runtime', '-d', `${at}/main.jar`]], run: (at) => [exe(JDK, 'java'), ['-Xss64m', '-Xms192m', '-Xmx700m', '-XX:+UseSerialGC', '-jar', `${at}/main.jar`]] },
}
// The large header of C++ is compiled once for each standard; each program is then ready in a fraction of the time.
// With CPP_HEADERS=<folder> it stays there for the next run.
const ready = new Map()
function headers(std) {
  if (!ready.has(std)) {
    const name = std.replace(/\W/g, 'p'), at = path.join(tmpdir(), `algo-headers-${process.pid}-${name}`), kept = process.env.CPP_HEADERS && path.join(process.env.CPP_HEADERS, name)
    if (kept && existsSync(`${kept}/bits/stdc++.h.gch`)) { ready.set(std, kept); return kept }
    mkdirSync(`${at}/bits`, { recursive: true })
    writeFileSync(`${at}/bits/stdc++.h`, '#include_next <bits/stdc++.h>\n') // for the second one in a file
    try { execFileSync(exe(GCC, 'g++'), ['-O2', '-w', `-std=${std}`, '-x', 'c++-header', `${at}/bits/stdc++.h`, '-o', `${at}/bits/stdc++.h.gch`], { env: ENV, stdio: 'pipe' }) } catch { /* without it is only slower */ }
    let stays = false
    if (kept) try { mkdirSync(process.env.CPP_HEADERS, { recursive: true }); renameSync(at, kept); stays = true } catch { /* somebody else was first, or it is another disk */ }
    if (!stays) process.on('exit', () => rmSync(at, { recursive: true, force: true }))
    ready.set(std, stays ? kept : at)
  }
  return ready.get(std)
}
/** Only a real compiler of TypeScript knows that a name is missing. */
export const checksTypes = (lang) => lang !== 'ts' || TSC
export function canRun(lang) {
  const how = HOW[lang], [tool] = (how.make ?? how.run)(tmpdir())
  return existsSync(tool) || found(tool)
}

// Windows has numbers where Linux has signals.
const WINDOWS = { 0xc0000005: 'SIGSEGV', 0xc0000094: 'SIGFPE', 0xc0000409: 'SIGABRT' }
const finish = (tool, args, options) => new Promise((done) => {
  const child = spawn(tool, args, { windowsHide: true, env: ENV, shell: WIN && !path.isAbsolute(tool) && /tsc|kotlinc/.test(tool), ...options })
  let text = ''
  child.stdout.on('data', (d) => { text += d }); child.stderr.on('data', (d) => { text += d })
  child.on('error', (e) => done({ code: -1, text: String(e) })); child.on('close', (code) => done({ code, text }))
})

/** One program with its tests, from the first that is left. Ends when all are done, one is late or the program is gone.
    Gives the test to go on with, or -1 - n when the machine had no room for test n. */
function stretch({ at, lang, p, code, tests, from, ms, results }) {
  return new Promise((done) => {
    const [tool, args] = HOW[lang].run(at), child = spawn(tool, args, { windowsHide: true, env: ENV, cwd: at })
    const token = randomBytes(18).toString('base64').replace(/\W/g, 'x'), read = reader(p, token)
    let n = from, err = '', timer, ended = false, isReady = false, rest = '', before, begun
    const memory = () => { try { return +/VmHWM:\s+(\d+)/.exec(readFileSync(`/proc/${child.pid}/status`, 'utf8'))[1] / 1024 } catch { return undefined } }
    const late = () => { ended = true; results[n] = { error: `stopped after ${ms} ms`, late: true, fault: 'slow', ms }; child.kill('SIGKILL') }
    // When the clock says that its time is up, the program may have had only a part of it: then it goes on.
    const look = async () => {
      const k = n, used = (await cpuOf(child.pid)) - before
      if (ended || k !== n) return
      if (used < ms && performance.now() - begun < 8 * ms + 10000) timer = setTimeout(look, Math.max(250, ms - used)); else late()
    }
    const ask = async () => {
      before = await cpuOf(child.pid)
      if (ended) return
      begun = performance.now(); child.stdin.write(`${stdinOf(p, tests[n])}\n`); timer = setTimeout(look, ms + (before === undefined ? 1500 : 150))
    }
    const take = async (e) => {
      if (ended) return
      if (e.kind === 'ready') { isReady = true; clearTimeout(timer); return ask() }
      if (e.kind === 'broken') { ended = true; for (; n < tests.length; n++) results[n] = { error: `${e.fault}: ${e.text}`, ...e }; child.kill('SIGKILL'); return }
      if (e.kind === 'rest') { rest = e.printed; return }
      clearTimeout(timer)
      const { wall, whole, out, changed, fault, text, line, printed } = e, cpu = wall > ms / 10 ? (await cpuOf(child.pid)) - before : NaN, took = timeOf(e, Number.isNaN(cpu) ? undefined : cpu)
      if (ended) return
      const more = { ms: took, wall, whole, memory: memory(), ...(printed && { printed }) }
      results[n] = took > ms ? { error: `${Math.round(took)} ms, ${ms} are allowed`, late: true, fault: 'slow', ...more }
        : fault ? { error: `${fault}: ${text ?? ''}`, fault, text, line, ...more } : changed ? { error: `${changed} is not as it was before the call`, changed, ...more } : { out, ...more }
      if (++n < tests.length) await ask(); else { ended = true; child.stdin.end() }
    }
    child.stdin.write(`${token}\n`)
    timer = setTimeout(late, 20000) // the start of the program itself
    child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8')
    let all = Promise.resolve() // one after the other, in the order they came
    const taken = (some) => { for (const e of some) all = all.then(() => take(e)) }
    child.stdout.on('data', (d) => taken(read.push(d)))
    child.stderr.on('data', (d) => { err = (err + d).slice(-4000) })
    child.stdin.on('error', () => { /* it is gone, `close` tells how */ })
    child.on('error', (e) => { err += e })
    child.on('close', async (exit, signal) => {
      clearTimeout(timer)
      taken(read.end()); await all; clearTimeout(timer)
      // One that fell has told its fault already, and the next test is not begun.
      if (!ended && n > from && exit === FELL) return void done(n)
      if (!ended) {
        const room = noRoom(exit, isReady ? '' : err), said = crashSaid(lang, { exit, signal: signal ?? WINDOWS[exit], text: exit === 0xc00000fd ? 'Stack overflow' : err, ready: isReady }, code)
        if (room || noRoom(0, '', said.fault)) return void done(-1 - n)
        if (!isReady) for (; n < tests.length; n++) results[n] = { error: `${said.fault}: ${said.text}`, ...said }
        else results[n++] = { error: `${said.fault}: ${said.text}`, ...said, ...(rest && { printed: rest }) }
      } else if (n < tests.length) n++
      done(n)
    })
  })
}

export async function runJudged(jobs, { lanes = +process.env.LANES || 2 } = {}) {
  const home = mkdtempSync(path.join(tmpdir(), 'algo-judged-')), all = new Map(), rest = jobs.map((job, i) => [job, i])
  const one = async ([job, i]) => {
    const { key, p, lang, inputs, ms = 10000, version } = job, code = withoutMarks(job.code).text, at = `${home}/${i}`, results = []
    mkdirSync(at)
    for (const [name, text] of Object.entries({ ...HOW[lang].files, ...judged(lang, p, code, { version }).files })) writeFileSync(`${at}/${name}`, text)
    const nobody = (n) => { for (; n < inputs.length; n++) results[n] = { error: NO_ROOM, fault: 'machine' } }
    let start = performance.now(), made = HOW[lang].make && await finish(...HOW[lang].make(at, version)), tries = 0
    while (made?.code && noRoom(made.code, made.text) && tries++ < TRIES) { await roomAgain(); start = performance.now(); made = await finish(...HOW[lang].make(at, version)) }
    const compileMs = performance.now() - start
    if (made?.code && noRoom(made.code, made.text)) nobody(0)
    else if (made?.code) { const said = compileSaid(lang, made.text, code); inputs.forEach((_, n) => { results[n] = { error: `does not compile${said.line ? `, line ${said.line}` : ''}: ${said.text}`, ...said, said: made.text } }) } else for (let n = 0; n < inputs.length;) {
      const next = await stretch({ at, lang, p, code, tests: inputs, from: n, ms, results })
      n = next < 0 ? -1 - next : next
      if (next < 0) { if (tries++ < TRIES) await roomAgain(); else { nobody(n); break } }
    }
    all.set(key, Object.assign(results, { compileMs }))
    try { rmSync(at, { recursive: true, force: true, maxRetries: 5 }) } catch { /* goes with the folder around it */ }
  }
  await Promise.all(Array.from({ length: Math.min(lanes, jobs.length) }, async () => { while (rest.length) await one(rest.shift()) }))
  try { rmSync(home, { recursive: true, force: true, maxRetries: 5 }) } catch { /* Windows still holds a file */ }
  return all
}
