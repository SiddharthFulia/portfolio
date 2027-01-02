// What a compiler or a broken program said, made short: the words and the line in the
// visitor's own code. Used on the server and in the tests; no page in here.
//
//   compileSaid(lang, text, code)   → { fault: 'compile', line, text, all, ours }   text: the first mistake, all: each of them in the
//                                     visitor's lines; ours: only the call of the solution is wrong, it has another name or takes something else
//   crashSaid(lang, { exit, signal, text, ready }, code)   → { fault, line, text }
//   signalSaid(lang, signal, code)   → what a signal that ended the program means, in a sentence, or undefined

// file, line, kind and words of a mistake in the way each compiler writes it
const SAID = {
  gcc: /^(?:your-code|(?:.*[\\/])?main\.c(?:pp)?):(\d+):(?:\d+:)? (?:fatal )?error: (.*)$/gm,
  java: /^(?:.*[\\/])?Main\.java:(\d+): error: (.*)$/gm,
  csharp: /^(?:.*[\\/])?Main\.cs\((\d+),\d+\): error \w+: (.*?)(?: \[.*\])?$/gm,
  kotlin: /^(?:.*[\\/])?Main\.kt:(\d+):\d+: error: (.*)$/gm,
  go: /^(?:.*[\\/])?main\.go:(\d+):(?:\d+:)? (.*)$/gm,
  rust: /^error(?:\[\w+\])?: (.*)\n\s*--> (?:.*[\\/])?main\.rs:(\d+):\d+/gm,
  ts: /^(?:.*[\\/])?main\.ts(?:\((\d+),\d+\)|:(\d+):\d+)(?: -|:) error TS\d+: (.*)$/gm,
}
SAID.c = SAID.cpp = SAID.gcc
// Node and Python show one mistake over several lines: the place, the code, a mark, the words.
const SHOWN = { js: /main\.js:(\d+)\n[\s\S]*?^(SyntaxError: .*)$/m, python: /(?:main\.py|your-code)", line (\d+)[\s\S]*?^(\w*(?:Error|Exception): .*)$/m }
const COLOUR = /\u001b\[[\d;]*m/g
const lines = (code) => code.split('\n').length

export function compileSaid(lang, said, code) {
  const text = said.replaceAll('\r', '').replace(COLOUR, ''), most = lines(code), all = []
  const shown = SHOWN[lang]?.exec(text)
  if (shown) return { fault: 'compile', line: Math.min(+shown[1], most), text: shown[2].slice(0, 600), all: '' }
  for (const m of text.matchAll(SAID[lang] ?? /$^/g)) all.push(lang === 'rust' ? { line: +m[2], text: m[1] } : lang === 'ts' ? { line: +(m[1] ?? m[2]), text: m[3] } : { line: +m[1], text: m[2] })
  // What the compiler has to say about our part comes from a function that isn't there or takes something else.
  const own = all.filter((m) => m.line >= 1 && m.line <= most), list = own.map((m) => `Line ${m.line}: ${m.text}`).slice(0, 20).join('\n')
  if (own.length) return { fault: 'compile', line: own[0].line, text: own[0].text.slice(0, 600), all: list.slice(0, 4000) }
  const first = all[0]?.text ?? text.split('\n').find((l) => l.trim()) ?? ''
  return { fault: 'compile', line: undefined, text: first.slice(0, 600), all: '', ours: !!all.length || /undefined reference to/.test(text) }
}

const DEEP = /overflowed its stack|^Stack overflow|stack exceeds \d+-byte limit|StackOverflowError|Maximum call stack/m
const MEMORY = /heap out of memory|out of memory|OutOfMemory|memory allocation of \d+ bytes failed|cannot allocate memory|bad_alloc|^MemoryError/im
const SIGNAL = { SIGSEGV: 'It used memory that is not its own, or it calls itself without end.', SIGBUS: 'It used memory that is not its own.', SIGFPE: 'It divided by zero.', SIGILL: 'It divided by zero, or came to a place that no run may reach.', SIGTRAP: 'It divided by zero, or came to a place that no run may reach.' }
/** Rust lets nobody out of his own memory without the word `unsafe`. So there only the stack can have run out, which its own words
    don't always say: in a closed room it can't find out how large that is. */
const stackFull = (lang, signal, code) => lang === 'rust' && signal === 'SIGSEGV' && !/\bunsafe\b/.test(code)
export const signalSaid = (lang, signal, code) => (stackFull(lang, signal, code) ? 'Its stack is full, so it probably calls itself without end.' : SIGNAL[signal])
/** A program that ended although it should have waited for the next test. `signal` SIGKILL says nothing about why, only the one who killed it knows. */
export function crashSaid(lang, { exit, signal, text: said = '', ready }, code) {
  const text = said.replaceAll('\r', '').replace(COLOUR, ''), most = lines(code)
  const line = [...text.matchAll(/(?:main|your-code)(?:\.\w+)?:(\d+)/gi)].map((m) => +m[1]).find((n) => n >= 1)
  const at = line === undefined ? undefined : Math.min(line, most)
  const spelling = !ready && /^(SyntaxError): (.*)$/m.exec(text)
  if (spelling) return { fault: 'compile', line: at, text: spelling[2].slice(0, 600) }
  if (DEEP.test(text) || stackFull(lang, signal, code)) return { fault: 'deep', line: at, text: '' }
  if (MEMORY.test(text)) return { fault: 'memory', line: at, text: '' }
  if (SIGNAL[signal]) return { fault: 'error', line: at, text: SIGNAL[signal] }
  const words = text.trim().split('\n').find((l) => /^(?:panic|fatal error|thread .* panicked|\w*(?:Error|Exception)\b|terminate called)/.test(l.trim()))?.trim()
  return { fault: 'error', line: at, text: (words ?? (exit === 0 ? 'The program ended by itself before it gave an answer.' : `The program ended by itself${exit ? ` with the number ${exit}` : ''} before it gave an answer.`)).slice(0, 600) }
}
