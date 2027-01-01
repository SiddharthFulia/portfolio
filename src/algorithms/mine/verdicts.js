// The seven answers a judge gives, by the names people know from other sites.
// The wire has the id, the page the words. `tone` is what it looks like.
export const VERDICTS = [
  { id: 'accepted', name: 'Accepted', tone: 'good' },
  { id: 'wrong-answer', name: 'Wrong answer', tone: 'bad' },
  { id: 'time-limit', name: 'Time limit exceeded', tone: 'late' },
  { id: 'memory-limit', name: 'Memory limit exceeded', tone: 'late' },
  { id: 'runtime-error', name: 'Runtime error', tone: 'bad' },
  { id: 'compile-error', name: 'Compile error', tone: 'bad' },
  { id: 'output-limit', name: 'Output limit exceeded', tone: 'late' },
]
// What run/judge.js calls them, and how they are written out.
const SHORT = { wrong: 'wrong-answer', time: 'time-limit', memory: 'memory-limit', error: 'runtime-error', compile: 'compile-error', output: 'output-limit', 'time limit exceeded': 'time-limit', 'memory limit exceeded': 'memory-limit', 'output limit exceeded': 'output-limit' }
/** 'wrong', 'Wrong answer', 'wrong_answer' and 'wrong-answer' are the same. */
export const verdictId = (v) => { const words = String(v ?? '').toLowerCase().replace(/[\s_-]+/g, ' ').trim(); return SHORT[words] ?? words.replace(/ /g, '-') }
export const verdictOf = (v) => VERDICTS.find((x) => x.id === verdictId(v)) ?? { id: verdictId(v), name: String(v ?? 'Unknown'), tone: 'bad' }
