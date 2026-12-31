// Puts a check into every loop of a JavaScript solution, so that one that never
// ends stops by itself and can say in which line it was:
//
//   while (a < b) {        while (__loop(3) && (a < b)) {
//   for (;;) {             for (; __loop(7) ;) {
//   for (const x of xs) {  for (const x of xs) {__loop(9);
//   for (const x of xs) n++;   for (const x of xs) if (!__loop(9)) {} else n++;
//
// The text keeps its lines. With `calls`, functions with a body are counted as well.
export function guard(code, { calls = false } = {}) {
  const spans = plainParts(code)
  const solid = (i) => { let a = 0, b = spans.length - 1; while (a <= b) { const m = (a + b) >> 1; if (i < spans[m][0]) b = m - 1; else if (i >= spans[m][1]) a = m + 1; else return true } return false }
  const put = []
  const lineAt = (i) => { let n = 1; for (let k = code.indexOf('\n'); k >= 0 && k < i; k = code.indexOf('\n', k + 1)) n++; return n }
  const close = (from) => {
    const stop = { '(': ')', '[': ']', '{': '}' }, stack = []
    for (let i = from; i < code.length; i++) {
      if (!solid(i)) continue
      if (stop[code[i]]) stack.push(stop[code[i]])
      else if (code[i] === stack.at(-1)) { stack.pop(); if (!stack.length) return i }
    }
    return -1
  }
  for (const { index } of code.matchAll(/\b(?:while|for)\s*\(/g)) {
    if (!solid(index) || code[index - 1] === '.') continue
    const start = code.indexOf('(', index), end = close(start)
    if (end < 0) continue
    const call = `__loop(${lineAt(index)})`
    if (code.startsWith('while', index)) { put.push([start + 1, `${call} && (`], [end, ')']); continue }
    const semis = []
    for (let i = start + 1, deep = 0; i < end; i++) { if (!solid(i)) continue; if ('([{'.includes(code[i])) deep++; else if (')]}'.includes(code[i])) deep--; else if (code[i] === ';' && !deep) semis.push(i) }
    if (semis.length === 2) { if (code.slice(semis[0] + 1, semis[1]).trim()) put.push([semis[0] + 1, ` ${call} && (`], [semis[1], ')']); else put.push([semis[0] + 1, ` ${call}`]) } else { const body = code.slice(end + 1).match(/^\s*\{/); put.push(body ? [end + 1 + body[0].length, `${call};`] : [end + 1, ` if (!${call}) {} else `]) }
  }
  if (calls) for (const m of code.matchAll(/(?:\)\s*(?:=>\s*)?|=>\s*)\{/g)) {
    if (!solid(m.index)) continue
    const head = code.slice(0, m.index + 1), open = m[0].startsWith(')') ? backTo(head) : -1
    const word = open > 0 ? code.slice(0, open).match(/([\w$]+)\s*$/)?.[1] : ''
    if (!m[0].includes('=>') && ['if', 'for', 'while', 'switch', 'catch', 'with'].includes(word)) continue
    put.push([m.index + m[0].length, `__loop(${lineAt(m.index)});`])
  }
  function backTo(head) { let deep = 0; for (let i = head.length - 1; i >= 0; i--) { if (!solid(i)) continue; if (head[i] === ')') deep++; else if (head[i] === '(' && !--deep) return i } return -1 }
  put.sort((a, b) => a[0] - b[0])
  let out = '', at = 0
  for (const [i, text] of put) { out += code.slice(at, i) + text; at = i }
  return out + code.slice(at)
}

// The stretches that are program, not text, comment or pattern.
function plainParts(code) {
  const out = []
  let from = 0, i = 0
  const nest = [] // a template string can hold code, which can hold a template string
  const skipTo = (end) => { if (i > from) out.push([from, i]); i = end; from = end }
  const template = (k) => { while (k < code.length) { if (code[k] === '\\') k += 2; else if (code[k] === '`') return k + 1; else if (code[k] === '$' && code[k + 1] === '{') { nest.push(0); return k + 2 } else k++ } return k }
  while (i < code.length) {
    const c = code[i], two = code.slice(i, i + 2)
    if (two === '//') { const e = code.indexOf('\n', i); skipTo(e < 0 ? code.length : e) } else if (two === '/*') { const e = code.indexOf('*/', i + 2); skipTo(e < 0 ? code.length : e + 2) } else if (c === '"' || c === "'") { let k = i + 1; while (k < code.length && code[k] !== c && code[k] !== '\n') k += code[k] === '\\' ? 2 : 1; skipTo(k + 1) } else if (c === '`') skipTo(template(i + 1))
    else if (c === '/' && /(^|[=(,:[!&|?{};+\-*%~^<>]|\breturn|\btypeof|\bcase)\s*$/.test(code.slice(Math.max(0, i - 12), i))) { let k = i + 1, set = false; while (k < code.length && (code[k] !== '/' || set) && code[k] !== '\n') { if (code[k] === '\\') k++; else if (code[k] === '[') set = true; else if (code[k] === ']') set = false; k++ } skipTo(k + 1) } else if (c === '{' && nest.length) { nest[nest.length - 1]++; i++ } else if (c === '}' && nest.length) { if (nest[nest.length - 1] === 0) { nest.pop(); skipTo(template(i + 1)) } else { nest[nest.length - 1]--; i++ } } else i++
  }
  if (i > from) out.push([from, code.length])
  return out
}
