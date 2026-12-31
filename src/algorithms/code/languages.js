// The languages a solution can come in. One that runs is a file in langs/ and a
// line here; what a file has to offer is written in langs/shared.js.
import cpp from './langs/cpp.js'
import java from './langs/java.js'
import js from './langs/js.js'
import python from './langs/python.js'

export const LANGUAGES = [
  python, js, java, cpp,
  // To read and copy only, until each has a file of its own
  { id: 'c', name: 'C', ext: 'c', note: '//' },
  { id: 'go', name: 'Go', ext: 'go', note: '//' },
  { id: 'rust', name: 'Rust', ext: 'rs', note: '//' },
]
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
