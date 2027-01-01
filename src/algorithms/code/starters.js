// The empty solution of a task in each language, and the node classes it may use.
//
//   starter(lang, problem)   an empty solution to fill in
//   helpers(lang, problem)   the node classes that are already there, for the visitor to read
import { FORMS, doesOf, fieldsOf, isClass, nodesOf, typeIn, typeOf, uses } from './forms.js'

export const helpers = (lang, problem) => nodesOf(lang, problem).trim()
export const starter = (lang, problem) => {
  const { call } = problem, f = FORMS[lang], type = typeIn(lang, problem)
  return EMPTY[lang]({ problem, f, type, call, name: isClass(problem) ? call.name : f.name(call.name), fields: fieldsOf(problem), does: isClass(problem) ? doesOf(problem) : null })
}

// One way to write the arguments for the languages that say "type name" or "name: type".
const typed = ({ f, type }, list) => list.map(([k, t]) => `${type(t)} ${f.word(k)}`).join(', ')
const named = ({ f, type }, list) => list.map(([k, t]) => `${f.word(k)}: ${type(t)}`).join(', ')

/* ── C has no lists: each one comes with its length, and the length of an answer goes back the same way ── */
export const taken = ({ f, type }, list) => list.flatMap(([k, t]) => { const { depth } = typeOf(t), n = f.word(k); return [`${type(t)} ${n}`, ...(depth ? [`int ${k}Size`] : []), ...(depth === 2 ? [`int* ${k}ColSize`] : [])] })
export const given = (t) => [[], ['int* returnSize'], ['int* returnSize', 'int** returnColumnSizes']][t === 'void' ? 0 : typeOf(t).depth]
const LONG = ['', 'Make the list with malloc and put its length into *returnSize.', 'Make the lists with malloc. Their number goes into *returnSize, and a list\n// made with malloc that holds the length of each into *returnColumnSizes.']
const sized = (t, space) => ['', `${space}*returnSize = 0;\n`, `${space}*returnSize = 0;\n${space}*returnColumnSizes = NULL;\n`][t === 'void' ? 0 : typeOf(t).depth]
export const small = (name) => name[0].toLowerCase() + name.slice(1)
const big = (name) => name[0].toUpperCase() + name.slice(1)

const EMPTY = {
  python: (x) => {
    if (!x.does) return `def ${x.name}(${named(x, x.fields)}) -> ${x.type(x.call.gives)}:\n    # your code\n    return ${x.f.blank(x.call.gives)}`
    const self = (list) => ['self', named(x, list)].filter(Boolean).join(', ')
    const does = x.does.map(([verb, takes, gives]) => `    def ${x.f.verb(verb)}(${self(takes)}) -> ${gives === 'void' ? 'None' : x.type(gives)}:\n        ${gives === 'void' ? 'pass' : `return ${x.f.blank(gives)}`}`)
    return `class ${x.name}:\n    def __init__(${self(x.fields)}):\n        pass  # your code\n\n${does.join('\n\n')}`
  },
  js: (x) => {
    const list = (of) => of.map(([k]) => k).join(', ')
    if (!x.does) return `function ${x.name}(${list(x.fields)}) {\n  // your code\n  return ${x.f.blank(x.call.gives)};\n}`
    return `class ${x.name} {\n  constructor(${list(x.fields)}) {\n    // your code\n  }\n${x.does.map(([verb, takes, gives]) => `  ${verb}(${list(takes)}) {${gives === 'void' ? '' : `\n    return ${x.f.blank(gives)};\n  `}}`).join('\n')}\n}`
  },
  ts: (x) => {
    if (!x.does) return `function ${x.name}(${named(x, x.fields)}): ${x.type(x.call.gives)} {\n  // your code\n  return ${x.f.blank(x.call.gives)};\n}`
    return `class ${x.name} {\n  constructor(${named(x, x.fields)}) {\n    // your code\n  }\n${x.does.map(([verb, takes, gives]) => `  ${verb}(${named(x, takes)}): ${gives === 'void' ? 'void {}' : `${x.type(gives)} {\n    return ${x.f.blank(gives)};\n  }`}`).join('\n')}\n}`
  },
  java: (x) => {
    if (!x.does) return `import java.util.*;\n\nclass Solution {\n  static ${x.type(x.call.gives)} ${x.name}(${typed(x, x.fields)}) {\n    // your code\n    return ${x.f.blank(x.call.gives)};\n  }\n}`
    return `import java.util.*;\n\nclass ${x.name} {\n  ${x.name}(${typed(x, x.fields)}) {\n    // your code\n  }\n${methods(x)}\n}`
  },
  csharp: (x) => {
    const head = 'using System;\nusing System.Collections.Generic;\nusing System.Linq;\n\n'
    if (!x.does) return `${head}class Solution {\n  public static ${x.type(x.call.gives)} ${x.name}(${typed(x, x.fields)}) {\n    // your code\n    return ${x.f.blank(x.call.gives)};\n  }\n}`
    return `${head}class ${x.name} {\n  public ${x.name}(${typed(x, x.fields)}) {\n    // your code\n  }\n${methods(x, 'public ')}\n}`
  },
  kotlin: (x) => {
    if (!x.does) return `fun ${x.name}(${named(x, x.fields)}): ${x.type(x.call.gives)} {\n  // your code\n  return ${x.f.blank(x.call.gives)}\n}`
    return `class ${x.name}(${named(x, x.fields)}) {\n  // your code\n\n${x.does.map(([verb, takes, gives]) => `  fun ${x.f.verb(verb)}(${named(x, takes)})${gives === 'void' ? ' {}' : `: ${x.type(gives)} {\n    return ${x.f.blank(gives)}\n  }`}`).join('\n')}\n}`
  },
  cpp: (x) => {
    const heavy = (t) => typeOf(t).depth || typeOf(t).base === 'string'
    const list = (of) => of.map(([k, t]) => `${heavy(t) ? `const ${x.type(t)}&` : x.type(t)} ${k}`).join(', '), head = '#include <bits/stdc++.h>\nusing namespace std;\n\n'
    if (!x.does) return `${head}${x.type(x.call.gives)} ${x.name}(${list(x.fields)}) {\n  // your code\n  return ${x.f.blank(x.call.gives)};\n}`
    return `${head}class ${x.name} {\n public:\n  ${x.name}(${list(x.fields)}) {\n    // your code\n  }\n${methods(x, '', list)}\n};`
  },
  c: (x) => {
    const head = '#include <stdbool.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n\n', note = (t) => (t !== 'void' && typeOf(t).depth ? `// ${LONG[typeOf(t).depth]}\n` : '')
    if (!x.does) return `${head}${note(x.call.gives)}${x.type(x.call.gives)} ${x.name}(${[...taken(x, x.fields), ...given(x.call.gives)].join(', ')}) {\n  // your code\n${sized(x.call.gives, '  ')}  return ${x.f.blank(x.call.gives)};\n}`
    const own = small(x.name), does = x.does.map(([verb, takes, gives]) => `${note(gives)}${gives === 'void' ? 'void' : x.type(gives)} ${own}${big(verb)}(${[`${x.name}* obj`, ...taken(x, takes), ...given(gives)].join(', ')}) {\n${gives === 'void' ? '' : `${sized(gives, '  ')}  return ${x.f.blank(gives)};\n`}}`)
    return `${head}typedef struct {\n  int size; // your fields\n} ${x.name};\n\n${x.name}* ${own}Create(${taken(x, x.fields).join(', ') || 'void'}) {\n  // your code\n  return calloc(1, sizeof(${x.name}));\n}\n\n${does.join('\n\n')}\n\nvoid ${own}Free(${x.name}* obj) {\n  free(obj);\n}`
  },
  rust: (x) => {
    const shared = uses(x.problem, 'tree') || uses(x.problem, 'ring') ? 'use std::cell::RefCell;\nuse std::rc::Rc;\n\n' : ''
    if (!x.does) return `${shared}fn ${x.name}(${named(x, x.fields)}) -> ${x.type(x.call.gives)} {\n    // your code\n    ${x.f.blank(x.call.gives)}\n}`
    const self = (list) => ['&mut self', named(x, list)].filter(Boolean).join(', ')
    return `${shared}struct ${x.name} {\n}\n\nimpl ${x.name} {\n    fn new(${named(x, x.fields)}) -> Self {\n        // your code\n        ${x.name} {}\n    }\n${x.does.map(([verb, takes, gives]) => `\n    fn ${x.f.verb(verb)}(${self(takes)})${gives === 'void' ? ' {\n    }' : ` -> ${x.type(gives)} {\n        ${x.f.blank(gives)}\n    }`}`).join('\n')}\n}`
  },
  go: (x) => {
    const list = (of) => of.map(([k, t]) => `${x.f.word(k)} ${x.type(t)}`).join(', ')
    if (!x.does) return `package main\n\nfunc ${x.name}(${list(x.fields)}) ${x.type(x.call.gives)} {\n\t// your code\n\treturn ${x.f.blank(x.call.gives)}\n}`
    return `package main\n\ntype ${x.name} struct {\n}\n\nfunc New${x.name}(${list(x.fields)}) *${x.name} {\n\t// your code\n\treturn &${x.name}{}\n}\n${x.does.map(([verb, takes, gives]) => `\nfunc (s *${x.name}) ${x.f.verb(verb)}(${list(takes)})${gives === 'void' ? ' {\n}' : ` ${x.type(gives)} {\n\treturn ${x.f.blank(gives)}\n}`}`).join('\n')}`
  },
}
function methods(x, open = '', list = (of) => typed(x, of)) {
  return x.does.map(([verb, takes, gives]) => `  ${open}${gives === 'void' ? 'void' : x.type(gives)} ${x.f.verb(verb)}(${list(takes)}) {${gives === 'void' ? ' ' : ` return ${x.f.blank(gives)}; `}}`).join('\n')
}
