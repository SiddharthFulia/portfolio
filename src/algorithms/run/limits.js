// The limits of the code panel, in one place. The page, the tests of the library and
// the server all take them from here. No imports: it also runs in plain Node.
//
//   limitsOf(problem, lang)    → { time: ms, memory: MB } for one test
//   limitSaid(problem, lang)   → "1 s · 256 MB"
//   limitNote(problem, lang)   → the same in two sentences, with what counts
//
// One second and 256 MB are what Codeforces gives most of its problems. A problem that
// needs more says so itself, `time` in ms and `memory` in MB, meant for C++. Slower
// languages get a multiple. Java 2, C# 2 and Python 5 are what CodeChef's forum lists
// and HackerEarth publishes, Kotlin 2 and Go 2 come from HackerEarth too:
//   https://discuss.codechef.com/t/time-limit-for-different-languages-in-codechef-contests/13180
//   https://www.hackerearth.com/docs/wiki/developers/judge/
// Rust and JavaScript are our own choice: Rust becomes machine code like C++, and
// a JavaScript engine compiles what runs often, like Java does.
const TIME = 1000, MEMORY = 256
export const TIMES = { c: 1, cpp: 1, rust: 1, go: 2, java: 2, kotlin: 2, csharp: 2, js: 2, ts: 2, python: 5 }

export const limitsOf = (problem, lang) => ({ time: (problem?.time ?? TIME) * (TIMES[lang] ?? 1), memory: problem?.memory ?? MEMORY })
/** In the browser. Python is 2 to 4 times slower there than on a computer, so the large hidden tests may take twice as long. */
export const limitsHere = (problem, lang, large) => { const { time, memory } = limitsOf(problem, lang); return { time: large && lang === 'python' ? 2 * time : time, memory } }
export const limitSaid = (problem, lang) => { const { time, memory } = limitsOf(problem, lang); return `${time / 1000} s · ${memory} MB` }

const TIMES_SAID = { 2: 'twice', 3: 'three times', 4: 'four times', 5: 'five times' }
export const limitNote = (problem, lang) => {
  const { time, memory } = limitsOf(problem, lang), times = TIMES_SAID[TIMES[lang]]
  return `Each test may take ${time / 1000} s and ${memory} MB${times ? `, which is ${times} the time C++ gets` : ''}. Only your solution counts: not the start of the language, not reading the input, and not the memory the language needs for itself.`
}

export const LIMITS = {
  code: 20 * 1024, // letters of code
  whole: 60000, // ms for one press in the browser
  output: 16 * 1024, // letters a solution may print in one test
  answer: 3 * 1024 * 1024, // letters of an answer; the largest right one is checked to stay below two thirds
  python: 384 * 1024 * 1024, // bytes for Python in the browser, with Python itself in it
  ownTests: 12,
  ownText: 20000, // letters in one input field
}
