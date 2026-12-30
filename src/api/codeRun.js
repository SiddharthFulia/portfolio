// The "Run" button of the /algorithms pages. The server hands the program to a
// sandbox that belongs to somebody else and keeps the answer for 15 minutes.
//
//   runCode({ language, code, stdin, own, signal })
//     → { data, error, code, retryAfterMs, aborted }
//
// `data`: { stdout, stderr, exit_code, compile_output, problems, ended, note,
//           runtime_ms, cached, language, version, truncated, limits }.
//   ended     ok · compile · error · slow · loud · broken
//   problems  [{ line, column, kind: 'error' | 'warning', message }], lines from 1
//   note      a sentence about the end; it also stands at the end of stderr
// `own` is for a program that has the visitor's code only as a part, see lib/runErrors.js.
// What a program prints is a stranger's text: here it becomes plain text of a length
// that a page can show.
// `error` is a sentence for the visitor, `code` its kind (RATE_MINUTE, SANDBOX_PAUSED…).

import { post } from './request'
import { ENDPOINTS } from './endpoints'
import { plain } from '../lib/plainError'
import { stopAfter } from '../lib/stopAfter'

const MOST_CODE = 20 * 1024     // bytes, as on the server
const MOST_SHOWN = 65_000       // characters, a little more than the server sends
const WAIT = 30_000             // the server gives up after 25 s

// Colours and cursor moves for a terminal, then the other signs nobody can see
const TERMINAL = /\u001b(?:\[[0-?]*[ -/]*[@-~]|\][^\u0007\u001b]*(?:\u0007|\u001b\\)?|[@-Z\\-_])/g
const UNSEEN = /[\0-\u0008\u000b-\u001f\u007f]/g

const words = (v) => {
  if (typeof v !== 'string') return ''
  const cut = v.length > MOST_SHOWN
  return `${v.slice(0, MOST_SHOWN).replace(TERMINAL, '').replace(UNSEEN, '')}${cut ? '\n[Shortened here. The rest is too long for this page.]' : ''}`
}
const number = (v) => (Number.isFinite(v) ? v : null)
const short = (v) => (typeof v === 'string' ? v.slice(0, 40) : '')
const place = (v) => (Number.isInteger(v) && v > 0 ? v : null)

const ENDS = ['ok', 'compile', 'error', 'slow', 'loud', 'broken']
const TOO_LOUD = /^The program (?:was stopped because it printed too much|printed far too much)/

/** How it ended. A server from before the end of 2026 sends the text of the sandbox as it came. */
async function ending(d, { language, code, own }) {
  const stdout = words(d.stdout), compiler = words(d.compile_output), stderr = words(d.stderr)
  if (Array.isArray(d.problems) && ENDS.includes(d.ended)) {
    const problems = d.problems.slice(0, 20).map((p) => ({ line: place(p?.line), column: place(p?.column), kind: p?.kind === 'warning' ? 'warning' : 'error', message: words(p?.message).slice(0, 400) })).filter((p) => p.message)
    return { stdout, stderr, compile_output: compiler, problems, ended: d.ended, note: words(d.note) }
  }
  const said = compiler || stderr
  if (TOO_LOUD.test(said)) return { stdout, stderr: said, compile_output: '', problems: [], ended: 'loud', note: said }
  const { readRun, withNote } = await import('../lib/runErrors')
  const r = readRun({ language, ran: d.exit_code !== 1, stdout, stderr: said, ms: number(d.runtime_ms) ?? 0, code, own }), text = withNote(r.text, r.note)
  return { stdout: r.stdout, stderr: r.ended === 'compile' ? '' : text, compile_output: r.ended === 'compile' ? text : '', problems: r.problems, ended: r.ended, note: r.note }
}

async function read(answer, asked) {
  const d = answer?.data
  if (typeof d?.stdout !== 'string' && typeof d?.stderr !== 'string') return null
  const limits = Object.fromEntries(Object.entries(d.limits && typeof d.limits === 'object' ? d.limits : {}).filter(([, v]) => Number.isFinite(v)))
  return {
    ...await ending(d, asked), exit_code: number(d.exit_code), runtime_ms: number(d.runtime_ms),
    language: short(d.language) || asked.language, version: short(d.version) || null, cached: d.cached === true, truncated: d.truncated === true, limits,
  }
}

const no = (error, more) => ({ data: null, error, ...more })

export async function runCode({ language, code, stdin = '', own, signal } = {}) {
  if (new Blob([code]).size > MOST_CODE) return no('The code is too long. The limit is 20 KB.', { code: 'TOO_LARGE' })
  const stop = stopAfter(WAIT, signal)
  try {
    const answer = await post(ENDPOINTS.CODE_RUN, { language, code, stdin, own }, { signal: stop })
    const data = await read(answer, { language, code, own })
    return data ? { data, error: null } : no('The answer could not be read. Try again in a minute.')
  } catch (err) {
    if (signal?.aborted) return no(null, { aborted: true })
    if (stop.aborted) return no('No answer came within 30 seconds. Try again in a minute.')
    // A dead connection throws TypeError('Failed to fetch').
    if (err instanceof TypeError) return no('Could not reach the code runner. Check your connection and try again.')
    return no(plain(err?.message) || 'The code could not be run just now. Try again in a minute.', { code: err?.code, retryAfterMs: err?.retryAfterMs })
  }
}
