// Runs the languages that need a compiler through the server, which hands them to
// a public service. All tests of one press are one program.
//
//   runThere({ lang, problem, code, inputs, signal }) → the same as runHere
//
// That service takes 20 KB of source and gives it a few seconds. How often somebody
// may ask is up to the server: its own sentence says so, and that is shown. It stops a
// program that prints more than 1,000 letters; how the programs keep to it: code/room.js.
import { program, readPrinted } from '../code/programs.js'

// The same for the whole visit: the server keeps the answers to a program it has seen.
const token = Array.from(crypto.getRandomValues(new Uint32Array(3)), (x) => (x % 36).toString(36)).join('')
const WAIT = 28000
const KINDS = { d: 'deep', m: 'memory', e: 'error' }
const cut = (text, n = 1200) => (text.length > n ? `${text.slice(0, n)}\n…` : text)

/** Why there is no answer. `code` and `retryAfterMs` are left out by some versions of runCode. */
function refusal({ error, code, retryAfterMs }) {
  if (code === 'TOO_LARGE' || /too (long|large)/i.test(error ?? '')) return { fault: 'full' }
  if (!error || /^(Request|Run) failed/.test(error)) return { fault: 'away' }
  return { fault: 'refused', text: error.slice(0, 300), wait: retryAfterMs / 1000 || 0 }
}

export async function runThere({ lang, problem, code, inputs, signal }) {
  const results = Array(inputs.length).fill(null)
  const ask = new AbortController(), stop = () => ask.abort()
  const limit = setTimeout(stop, WAIT)
  signal?.addEventListener('abort', stop)
  const { runCode } = await import('../../api/codeRun')
  const { data, ...no } = await runCode({ language: lang, code: program(lang, problem, code, inputs, { token }), signal: ask.signal })
  clearTimeout(limit)
  signal?.removeEventListener('abort', stop)
  if (signal?.aborted) return { results, stopped: true }
  if (typeof (data?.stdout ?? data?.stderr ?? data?.compile_output) !== 'string') return { results, fault: refusal(no) }
  // What a crash prints arrives in compile_output too; only a compiler says "error:".
  const stdout = String(data.stdout ?? ''), stderr = tidy(data.stderr), compiler = /\berror: /.test(data.compile_output) ? tidy(data.compile_output) : ''
  const late = data.runtime_ms >= (data.limits?.run_timeout_ms ?? Infinity) || data.exit_code === 137
  const read = readPrinted(stdout.replaceAll('\r', ''), inputs.length, token)
  const printed = cut(read.printed, 4000) + (read.lost ? `${/[^\n]$/.test(read.printed) ? '\n' : ''}… and ${read.lost.toLocaleString('en-US')} more letters. In Java and C++ only the first ones fit.` : '')
  if (!read.begun) {
    if (compiler.trim()) return { results, fault: { fault: 'compile', text: cut(ownLines(compiler, lang)), line: lineIn(compiler, lang) } }
    return { results, fault: { fault: late ? 'late' : 'crash', text: cut(stderr) } }
  }
  // It stopped in the middle: the first test without an answer is the one.
  const first = read.results.findIndex((r) => !r)
  read.results.forEach((r, i) => {
    if (r) results[i] = r.kind ? { fault: KINDS[r.kind], text: r.error, line: r.line } : r.changed ? { changed: r.changed, ms: r.ms } : r.mark ? { mark: r.mark, long: r.long, ms: r.ms } : { value: r.out, ms: r.ms }
    else if (i === first) results[i] = late ? { fault: 'slow' } : { fault: 'ended', text: cut(stderr) }
  })
  return { results, printed }
}

// The sandbox goes on after a compiler has failed, and says so in lines of its own.
const tidy = (text) => String(text ?? '').replace(/^(?:chmod: [\s\S]*|error: compilation failed\s*)$/m, '').replace(/^Sandbox keeper received.*$/gm, '')

// Compilers call the file by the name they were given; the visitor only knows their code.
const NAMES = { java: /(?:\S*[\\/])?([\w.]+)\.java:(\d+):/, cpp: /(?:\S*[\\/])?your-code:(\d+):/ }
const ownLines = (text, lang) => text.replaceAll('\r', '').split('\n').map((l) => (lang === 'java' ? l.replace(/^(?:\S*[\\/])?[\w.]+\.java:(\d+):/, 'Line $1:') : l.replace(/^(?:\S*[\\/])?your-code:(\d+):(\d+):/, 'Line $1:'))).filter((l) => !/^\S*: In (function|member function)|^In file included/.test(l)).join('\n').trim()
// Newer versions of the server write "Line 12: error: …" themselves.
const lineIn = (text, lang) => { const m = text.match(NAMES[lang]) ?? text.match(/^Line (\d+)\b/m); return m ? +m[m.length - 1] : undefined }
