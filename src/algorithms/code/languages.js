// The languages a solution can come in. The first four belong to every approach.
//   runs   "here": in the visitor's browser, "server": in the sandbox behind /api/code/run
export const LANGUAGES = [
  { id: 'python', name: 'Python', ext: 'py', runs: 'here', note: '#' },
  { id: 'js', name: 'JavaScript', ext: 'js', runs: 'here', note: '//' },
  { id: 'java', name: 'Java', ext: 'java', runs: 'server', note: '//' },
  { id: 'cpp', name: 'C++', ext: 'cpp', runs: 'server', note: '//' },
  { id: 'c', name: 'C', ext: 'c', note: '//' },
  { id: 'go', name: 'Go', ext: 'go', note: '//' },
  { id: 'rust', name: 'Rust', ext: 'rs', note: '//' },
]
export const STANDARD = ['python', 'js', 'java', 'cpp']
export const languageOf = (id) => LANGUAGES.find((l) => l.id === id)

// A mark at the end of a line, "#@ look" or "//@ look found", gives the line a name.
// Steps say which name they belong to. The visitor sees the code without the marks.
const MARK = /[ \t]*(?:#|\/\/)@[ \t]*([\w -]+?)[ \t]*$/
const read = new Map()
export function withoutMarks(code) {
  if (read.has(code)) return read.get(code)
  const lines = {}
  const text = code.replace(/^\n+|\s+$/g, '').split('\n').map((line, i) => {
    const mark = line.match(MARK)
    if (!mark) return line
    for (const name of mark[1].split(/\s+/)) (lines[name] ??= []).push(i + 1)
    return line.slice(0, mark.index)
  }).join('\n')
  const out = { text, lines }
  read.set(code, out)
  return out
}
