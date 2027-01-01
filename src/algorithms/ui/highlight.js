// Code as lines of [kind, text], for the viewer and the editor. Never HTML: both
// put the text into the page as text.
const WORDS = {
  python: 'and as assert async await break case class continue def del elif else except False finally for from global if import in is lambda match None nonlocal not or pass raise return self True try while with yield',
  js: 'async await break case catch class const continue default delete do else export extends false finally for function get if import in instanceof let new null of return set static super switch this throw true try typeof undefined var void while yield',
  java: 'abstract boolean break byte case catch char class continue default do double else enum extends false final finally float for if implements import instanceof int interface long new null package private protected public record return short static super switch this throw throws true try var void while',
  cpp: 'auto bool break case catch char class const constexpr continue default delete do double else enum explicit false float for if include int long namespace new noexcept nullptr operator private protected public return short signed size_t sizeof static struct switch template this throw true try typedef typename unsigned using virtual void while',
  c: 'bool break case char const continue default define do double else enum extern false float for goto if include int long NULL return short signed size_t sizeof static struct switch true typedef union unsigned void while',
  go: 'any bool break byte case chan const continue default defer else error fallthrough false float64 for func go if import int int64 interface len make map nil package range return rune select string struct switch true type var',
  rust: 'as bool break char const continue else enum false fn for i32 i64 if impl in let loop match mod move mut None pub ref return self Self Some static str struct trait true type u8 u32 u64 use usize vec where while',
}
const words = Object.fromEntries(Object.entries(WORDS).map(([l, w]) => [l, new Set(w.split(' '))]))
const TEXT = String.raw`"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?`
const REST = String.raw`|(\b\d[\w.]*)|([A-Za-z_$][\w$]*)(?=(\s*\()?)|([^\w\s])|(\s+)`
const python = new RegExp(String.raw`(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|${TEXT})${REST}`, 'g')
const others = new RegExp(String.raw`(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(\x60(?:\\[\s\S]|[^\x60\\])*\x60?|${TEXT})${REST}`, 'g')

export function highlight(code, lang) {
  const lines = [[]], known = words[lang] ?? words.js
  const add = (kind, text) => text.split('\n').forEach((t, i) => { if (i) lines.push([]); if (t) lines.at(-1).push([kind, t]) })
  for (const [all, note, text, number, name, call, sign] of code.matchAll(lang === 'python' ? python : others)) {
    if (note) add('note', all)
    else if (text) add('text', all)
    else if (number) add('number', all)
    else if (name) add(known.has(name) ? 'word' : call ? 'call' : /^[A-Z]/.test(name) ? 'type' : 'name', all)
    else add(sign ? 'sign' : 'name', all)
  }
  return lines
}

const ACROSS = { python: /\"{3}|'{3}/, others: /\/\*|`/ } // what may go on over the end of a line
/** The same for somebody who types: every line keeps its pieces until its own text changes. */
export function colours(lang) {
  let kept = new Map()
  return (code) => {
    if ((ACROSS[lang] ?? ACROSS.others).test(code)) return highlight(code, lang)
    const next = new Map(), lines = code.split('\n').map((text) => {
      const of = next.get(text) ?? kept.get(text) ?? highlight(text, lang)[0]
      next.set(text, of)
      return of
    })
    kept = next
    return lines
  }
}
