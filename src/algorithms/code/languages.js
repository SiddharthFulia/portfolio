// The languages a solution can come in, as the page knows them before anything runs.
//
//   runs    "here" in the visitor's browser too, "server" only on a server
//   note    how a comment begins
//
// How a task looks in each: code/forms.js and code/starters.js. What runs it: langs/ and
// judge/. Which versions there are is up to the server: run/languages.js.
export const LANGUAGES = [
  { id: 'python', name: 'Python', ext: 'py', runs: 'here', note: '#' },
  { id: 'js', name: 'JavaScript', ext: 'js', runs: 'here', note: '//' },
  { id: 'java', name: 'Java', ext: 'java', runs: 'server', note: '//' },
  { id: 'cpp', name: 'C++', ext: 'cpp', runs: 'server', note: '//' },
  { id: 'c', name: 'C', ext: 'c', runs: 'server', note: '//' },
  { id: 'ts', name: 'TypeScript', ext: 'ts', runs: 'server', note: '//' },
  { id: 'csharp', name: 'C#', ext: 'cs', runs: 'server', note: '//' },
  { id: 'kotlin', name: 'Kotlin', ext: 'kt', runs: 'server', note: '//' },
  { id: 'go', name: 'Go', ext: 'go', runs: 'server', note: '//' },
  { id: 'rust', name: 'Rust', ext: 'rs', runs: 'server', note: '//' },
]
/** The languages in which every solution of the library is written. */
export const STANDARD = ['python', 'js', 'java', 'cpp']
export const languageOf = (id) => LANGUAGES.find((l) => l.id === id)

// A mark at the end of a line, "#@ look" or "//@ look found", gives the line a name.
// Steps say which name they belong to. The visitor sees the code without the marks.
const MARK = /[ \t]*(?:#|\/\/)@[ \t]*([\w -]+?)[ \t]*$/
// The room that the marks took goes too, or a comment behind the code would stand far to the right.
const FAR = /(\S)[ \t]{3,}(?=(?:#|\/\/) )/
const read = new Map()
export function withoutMarks(code) {
  if (read.has(code)) return read.get(code)
  const lines = {}
  const text = code.replace(/^\n+|\s+$/g, '').split('\n').map((line, i) => {
    const mark = line.match(MARK)
    for (const name of mark?.[1].split(/\s+/) ?? []) (lines[name] ??= []).push(i + 1)
    return (mark ? line.slice(0, mark.index) : line).replace(FAR, '$1  ')
  }).join('\n')
  const out = { text, lines }
  read.set(code, out)
  return out
}
