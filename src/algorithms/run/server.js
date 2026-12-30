// Runs the languages that need a compiler through the server, which hands them to
// a public service. All tests of one press are one program. It asks by itself and
// not through api/request.js: that one opens the password dialog when it hears 401.
//
//   runThere({ lang, problem, code, inputs, signal }) → the same as runHere
//
// Limits of that service: 20 KB of source, a few seconds, ten runs a minute.
import { ENDPOINTS } from '../../api/endpoints.js'
import { program, readPrinted } from '../code/programs.js'

// The same for the whole visit: the server keeps the answers to a program it has seen.
const token = Array.from(crypto.getRandomValues(new Uint32Array(2)), (x) => x.toString(36)).join('')
const WAIT = 28000
const cut = (text, n = 1200) => (text.length > n ? `${text.slice(0, n)}\n…` : text)

export async function runThere({ lang, problem, code, inputs, signal }) {
  const results = Array(inputs.length).fill(null)
  const ask = new AbortController(), stop = () => ask.abort()
  const late = setTimeout(stop, WAIT)
  signal?.addEventListener('abort', stop)
  let data, status = 0
  try {
    const res = await fetch(`${import.meta.env.VITE_BE_URL || ''}${ENDPOINTS.CODE_RUN}`, {
      method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, signal: ask.signal,
      body: JSON.stringify({ language: lang, code: program(lang, problem, code, inputs, { token }), stdin: '' }),
    })
    status = res.status
    if (res.ok) data = (await res.json())?.data
  } catch { /* no answer, or one that cannot be read */ }
  clearTimeout(late)
  signal?.removeEventListener('abort', stop)
  if (signal?.aborted) return { results, stopped: true }
  if (!data) return { results, fault: { fault: status === 429 ? 'busy' : status === 413 ? 'full' : 'away' } }
  const stdout = String(data.stdout ?? ''), stderr = String(data.stderr ?? ''), compiler = String(data.compile_output ?? '')
  const read = readPrinted(stdout.replaceAll('\r', ''), inputs.length, token)
  if (read.results.every((r) => !r) && !stdout.includes(`@@${token}`)) {
    if (compiler.trim()) return { results, fault: { fault: 'compile', text: cut(ownLines(compiler, lang)), line: lineIn(compiler, lang) } }
    return { results, fault: { fault: /time|killed/i.test(stderr) || data.exit_code === 137 ? 'slow' : 'crash', text: cut(stderr) }, printed: cut(read.printed, 16384) }
  }
  // It stopped in the middle: the first test without an answer is the one.
  const first = read.results.findIndex((r) => !r)
  read.results.forEach((r, i) => {
    if (r) results[i] = r.error ? { fault: /StackOverflow/.test(r.error) ? 'deep' : /OutOfMemory|bad_alloc/.test(r.error) ? 'memory' : 'error', text: cut(r.error.replace(/ \(line \d+\)$/, '')), line: +(r.error.match(/ \(line (\d+)\)$/)?.[1] ?? 0) || undefined } : { value: r.out, ms: r.ms }
    else if (i === first) results[i] = { fault: 'ended', text: cut(stderr) }
  })
  return { results, printed: cut(read.printed, 16384) }
}

// Compilers call the file by the name they were given; the visitor only knows their code.
const NAMES = { java: /(?:\S*[\\/])?(\w+)\.java:(\d+):/, cpp: /(?:\S*[\\/])?your-code:(\d+):/ }
const ownLines = (text, lang) => text.replaceAll('\r', '').split('\n').map((l) => (lang === 'java' ? l.replace(/^(?:\S*[\\/])?\w+\.java:(\d+):/, 'Line $1:') : l.replace(/^(?:\S*[\\/])?your-code:(\d+):(\d+):/, 'Line $1:'))).filter((l) => !/^\S*: In (function|member function)|^In file included/.test(l)).join('\n').trim()
const lineIn = (text, lang) => { const m = text.match(NAMES[lang]); return m ? +m[m.length - 1] : undefined }
