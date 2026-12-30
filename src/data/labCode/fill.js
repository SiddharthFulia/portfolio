// Turns the files of a demo (labCode/<demo>) into the code the panel shows. No
// browser in here: scripts/test-lab-code.mjs uses the same functions.
//
//   demo.js   default export {
//     values   the settings of the demo with the value each has in the files
//     files    kit id → paths, the component first. Or a function of the values,
//              for a demo in which a choice decides which file it is
//     choices  setting → every value `files` can be asked with (only for a function)
//     only     setting → (values, kit) => false where that setting doesn't exist
//     use      kit id → the line that puts it on a page
//     needs    kit id → the package it needs, with its version
//   }
//
// A shared piece stands in a file of its own. A line that holds only
// "@include core/marquee.css" in a comment is replaced by that file, which may
// include others. "@include {effect}/Text.css" takes the folder of the chosen effect.
//
// A setting is written once per language of a file, in the way of that language
// (the script and the style of a component can both hold its default):
//   speed = 30   speed: 30   SPEED = 30   speed = input(30)   --speed: 30s;
//   speed: { type: Number, default: 30 }
// What the visitor chose takes the place of the literal; the unit stays.

const INCLUDE = /^([ \t]*)(?:\/\*|\/\/|#|<!--)[ \t]*@include (\S+?)[ \t]*(?:\*\/|-->)?[ \t]*$/gm

const include = (text, read) => text.replace(INCLUDE, (_, indent, path) => {
  // inside a page nothing imports it, so nothing has to be exported
  const piece = include(read(path), read).trimEnd().replace(/^export (?:default )?(?=(?:async )?function|const|class)/gm, '')
  return piece.split('\n').map((line) => (line ? indent + line : line)).join('\n')
})

export const extensionOf = (path) => path.slice(path.lastIndexOf('.') + 1)
const MARKUP = new Set(['html', 'vue', 'svelte'])

/** The parts of a file that are written in different languages: [{ lang, text }], together the whole text. */
export function sections(text, ext) {
  const component = ext === 'ts' && text.includes('@Component(')
  if (!MARKUP.has(ext) && !component) return [{ lang: ext, text }]
  // Vue, Svelte and pages hold their script and style in tags, Angular its page and style in strings
  const inner = component ? /\b(template|styles): `([^`]*)`/g : /<(script|style)\b[^>]*>([\s\S]*?)<\/\1>/g
  const outer = component ? ext : 'html'
  const LANGS = { script: 'js', style: 'css', styles: 'css', template: 'html' }
  const out = []
  let at = 0
  for (const m of text.matchAll(inner)) {
    if (!m[2].trim() || /^<script[^>]*importmap/.test(m[0])) continue
    const start = m.index + m[0].indexOf(component ? '`' : '>') + 1
    out.push({ lang: outer, text: text.slice(at, start) }, { lang: LANGS[m[1]], text: m[2] })
    at = start + m[2].length
  }
  out.push({ lang: outer, text: text.slice(at) })
  return out
}

const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
const spellings = (name) => { const snake = kebab(name).replaceAll('-', '_'); return [...new Set([name, snake, snake.toUpperCase()])].join('|') }

const LITERAL = /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|0x[\da-fA-F]+|-?\d+(?:\.\d+)?[a-z%]*|\b(?:true|false|True|False)\b|\[(?:[^[\]'"]|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")*\]/y
const number = (n) => String(Math.round(n * 1000) / 1000)
// const FLICKER = [...] is not the setting flicker = 4
const fits = (value, old) => (Array.isArray(value) ? old[0] === '[' : typeof value === 'string' ? /^(?:['"]|0x)/.test(old) : typeof value === 'boolean' ? /^[tTfF]/.test(old) : /^-?\d/.test(old))

function write(value, old) {
  if (typeof value === 'string' && old.startsWith('0x')) return `0x${value.replace('#', '')}`
  if (/^['"]/.test(old)) return old[0] + String(value).replace(/\\/g, '\\\\').replaceAll(old[0], `\\${old[0]}`).replaceAll('</', '<\\/') + old[0]
  if (typeof value === 'boolean') return /^[TF]/.test(old) ? (value ? 'True' : 'False') : String(value)
  if (Array.isArray(value)) {
    const first = old.match(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|0x[\da-fA-F]+|-?[\d.]+/)?.[0] ?? "''"
    const items = value.map((v) => write(v, first))
    return `[${items.join(', ')}]`
  }
  return number(value) + (old.match(/^-?[\d.]+([a-z%]*)$/)?.[1] ?? '')
}

function fillCode(text, name, value) {
  const start = new RegExp(`(?<![\\w$.'"-])(?:${spellings(name)})(?:\\??: *[A-Za-z][\\w<>[\\]| ]*?)?\\s*[:=]\\s*(?:input(?:<[^>\\n]*>)?\\(|\\{[^{}]*?default:\\s*(?:\\(\\) => )?)?`, 'g')
  for (const m of text.matchAll(start)) {
    LITERAL.lastIndex = m.index + m[0].length
    const old = LITERAL.exec(text)
    if (old && fits(value, old[0])) return text.slice(0, old.index) + write(value, old[0]) + text.slice(old.index + old[0].length)
  }
  return null
}

function fillCss(text, name, value) {
  const m = new RegExp(`(--${kebab(name)}:\\s*)([^;]+);`).exec(text)
  if (!m) return null
  const said = Array.isArray(value) ? value.join(', ') : typeof value === 'number' ? number(value) + (m[2].match(/^-?[\d.]+([a-z%]*)$/)?.[1] ?? '') : /^['"]/.test(m[2]) ? write(value, m[2]) : String(value)
  return `${text.slice(0, m.index)}${m[1]}${said};${text.slice(m.index + m[0].length)}`
}

const inHtml = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('{', '&#123;')
const fillWords = (text, was, value) => (typeof was === 'string' && was.length > 1 && text.includes(`>${was}<`) ? text.replace(`>${was}<`, () => `>${inHtml(value)}<`) : null)

/** One file with the chosen values in it. missed: settings that stand nowhere in this file. */
export function fill(text, ext, values, chosen) {
  const parts = sections(text, ext)
  const missed = []
  for (const [name, value] of Object.entries(chosen)) {
    if (!(name in values) || JSON.stringify(value) === JSON.stringify(values[name])) continue
    let found = false
    for (const part of parts) {
      const done = part.lang === 'css' ? fillCss(part.text, name, value) : part.lang === 'html' ? fillWords(part.text, values[name], value) : fillCode(part.text, name, value)
      if (done !== null) { part.text = done; found = true }
    }
    if (!found) missed.push(name)
  }
  return { text: parts.map((p) => p.text).join(''), missed }
}

export const pathsOf = (demo, kit, chosen = {}) => (typeof demo.files === 'function' ? demo.files({ ...demo.values, ...chosen }) : demo.files)[kit]

/** Every file of one kit: [{ path, name, ext, text }]. `read` gives the source behind a path. */
export function compose(demo, source, kit, chosen = {}) {
  const now = { ...demo.values, ...chosen }
  const read = (path) => source(path.replace(/\{(\w+)\}/g, (_, name) => now[name])).replaceAll('\r\n', '\n')
  return pathsOf(demo, kit, chosen).map((path) => {
    const ext = extensionOf(path)
    const { text } = fill(include(read(path), read), ext, demo.values ?? {}, chosen)
    return { path, name: path.slice(path.lastIndexOf('/') + 1), ext, text: `${text.trimEnd()}\n` }
  })
}
