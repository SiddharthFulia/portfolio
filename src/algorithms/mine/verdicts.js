// The seven answers a judge gives, by the names people know from other sites: the one table for the
// result beside the editor and for the history. The wire has the id, run/judge.js says `short`, the
// page shows the name. `tone` is what it looks like.
export const VERDICTS = [
  { id: 'accepted', short: 'accepted', name: 'Accepted', tone: 'good' },
  { id: 'wrong-answer', short: 'wrong', name: 'Wrong answer', tone: 'bad' },
  { id: 'time-limit', short: 'time', name: 'Time limit exceeded', tone: 'bad' },
  { id: 'memory-limit', short: 'memory', name: 'Memory limit exceeded', tone: 'bad' },
  { id: 'runtime-error', short: 'error', name: 'Runtime error', tone: 'bad' },
  { id: 'compile-error', short: 'compile', name: 'Compile error', tone: 'bad' },
  { id: 'output-limit', short: 'output', name: 'Output limit exceeded', tone: 'bad' },
]
/** 'wrong', 'Wrong answer', 'wrong_answer' and 'wrong-answer' are the same. */
export const verdictId = (v) => { const words = String(v ?? '').toLowerCase().replace(/[\s_-]+/g, ' ').trim(); return VERDICTS.find((x) => x.short === words || x.name.toLowerCase() === words)?.id ?? words.replace(/ /g, '-') }
export const verdictOf = (v) => VERDICTS.find((x) => x.id === verdictId(v)) ?? { id: verdictId(v), name: String(v ?? 'Unknown'), tone: 'bad' }
