// Is every key that a game keeps in the browser either progress or left out on purpose?
//
//   node scripts/check-saves.mjs              (npm run check:site runs it too)
//   node scripts/check-saves.mjs --all        also prints every key it found, and where
//
// Reads the source: from the pages of the games, chess, the runner and the
// algorithms it goes through everything they import, finds each
// localStorage.setItem and works out the key, through constants, templates and
// the functions that pass it on. A key has to match the list in
// src/lib/player/saves.js (it goes along with the player) or LEFT_OUT below (it
// stays with the browser). Fails when it is on neither, on both, or can't be read,
// and when the server was given an older list (scripts/share-saves.mjs).
import { parse } from '@babel/parser'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gameOf, isSave, PATTERNS } from '../src/lib/player/saves.js'

/** What stays with the browser, and why. * stands for one part of a name. */
const LEFT_OUT = {
  'codex.*.difficulty': 'the difficulty chosen last, a setting',
  'arcade.*.difficulty': 'the same under its old name',
  'codex.*.custom': 'the sliders of Custom, a setting',
  'arcade.*.custom': 'the same under its old name',
  'codex.*.figure': 'the figure one runs with, a choice of looks',
  'codex.*.coach': 'whether the first steps were shown on this device',
  'codex.*.known': 'whether the controls were shown on this device',
  'codex.recent': 'the games opened last in this browser, visits and not results',
  'codex.sound': 'sound on or off',
  'codex.checkers.board': 'the look of the board',
  'codex.connect-four.warn': 'a help switched on or off',
  'arcade.wordle.hard': 'a rule switched on or off',
  'codex.board.*': 'scoreboards: figure, on or off, what was sent, with a key of their own',
  'sid-chess-board': 'the look of the board',
  'sid-chess-pieces': 'the look of the pieces',
  'sid-chess-theme': 'the look of the board, old name',
  'sid-cg-pieceset': 'the look of the pieces, old name',
  'sid-chess-autoq-*': 'turn a pawn into a queen without asking, a setting',
  'sid-runner-difficulty': 'the difficulty chosen last, a setting',
  'sid-runner-name': 'the name on the list of best runs',
  'sid-runner-hand': 'how the camera is held on this device',
  'algo-monaco-theme': 'the look of the editor',
  'algo.code.*.*': 'typed code, up to any length: work, not progress',
  'algo-draft:*:*': 'typed code, up to any length: work, not progress',
  'play.lies.*': 'games for several: what was typed in a round, to go on after a reload',
  'sid-play-characters': 'games for several: the figures of this browser',
  'sid-play-key': 'games for several: the key of this browser',
  'kofi-rest': 'when the line about Ko-fi may show again',
  'perf.slow': 'that this device is slow',
  'sid-hints': 'which hints for fingers were shown on this device',
  'sid-theme': 'light or dark',
  'sid-vault-token': 'the vault, nothing to do with players',
  'sid-ytdl-key': 'the key to the downloads of this browser',
  'sid-player': 'who is logged in here',
  'sid-guest': 'the name of the guest in this browser',
  'sid-moving': 'accounts: somebody else is about to play here',
  'sid-leaving': 'accounts: logged out without a connection',
  'sid-sync': 'accounts: what the account had last',
  'sid-results': 'accounts: results on their way',
  'sid-offered': 'accounts: when a guest was asked last',
  'sid-aside:*': 'accounts: progress put aside for somebody',
}

const root = fileURLToPath(new URL('..', import.meta.url)), src = join(root, 'src')
const short = (file) => relative(root, file).replaceAll('\\', '/')
const pages = readdirSync(join(src, 'pages')).filter((f) => /^(Codex|Chess|Runner|Play|Algorithm|Problem|Player)\w*\.jsx$/.test(f)).map((f) => join(src, 'pages', f))
const inside = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? inside(join(dir, e.name)) : /\.jsx?$/.test(e.name) ? [join(dir, e.name)] : [])) : [])
const roots = [...pages, ...inside(join(src, 'pages/arcade')), ...inside(join(src, 'lib/player')), ...inside(join(src, 'components/algorithms'))]

/* ── The files, and what they import ─────────────────── */
const files = new Map()
const find = (from, what) => {
  if (!/^[./]/.test(what)) return null
  const base = what.startsWith('/') ? join(root, what) : join(dirname(from), what.split('?')[0])
  return [base, `${base}.js`, `${base}.jsx`, join(base, 'index.js'), join(base, 'index.jsx')].find((f) => /\.jsx?$/.test(f) && existsSync(f) && statSync(f).isFile()) ?? null
}
const kids = (n) => Object.entries(n).flatMap(([k, v]) => (k === 'loc' || k === 'up' || k.endsWith('Comments') || k === 'extra' ? [] : Array.isArray(v) ? v.filter((x) => x?.type) : v?.type ? [v] : []))
const walk = (n, f) => { f(n); for (const k of kids(n)) { k.up = n; walk(k, f) } }

function open(path) {
  if (files.has(path)) return
  const at = { path, tree: null, imports: new Map(), exports: new Map(), calls: [], writes: [] }
  files.set(path, at)
  const code = readFileSync(path, 'utf8')
  at.tree = parse(code, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true }).program
  const next = []
  walk(at.tree, (n) => {
    if (n.type === 'ImportDeclaration' || ((n.type === 'ExportNamedDeclaration' || n.type === 'ExportAllDeclaration') && n.source)) {
      const to = find(path, n.source.value)
      if (to) next.push(to)
      for (const s of n.specifiers ?? []) {
        if (n.type === 'ImportDeclaration') at.imports.set(s.local.name, { to, name: s.type === 'ImportDefaultSpecifier' ? 'default' : s.imported?.name ?? '*' })
        else at.exports.set(s.exported.name, { to, name: s.local.name })
      }
    }
    if (n.type === 'ImportExpression' || (n.type === 'CallExpression' && n.callee.type === 'Import')) { const to = find(path, (n.source ?? n.arguments[0]).value ?? ''); if (to) next.push(to) }
    if (n.type === 'ExportDefaultDeclaration') at.exports.set('default', { node: n.declaration })
    if (n.type === 'CallExpression' || n.type === 'OptionalCallExpression' || n.type === 'JSXOpeningElement') at.calls.push(n)
    const store = (o) => (o.type === 'Identifier' ? o.name : o.property?.name)
    if (n.type.endsWith('CallExpression') && n.callee.property?.name === 'setItem' && store(n.callee.object) !== 'sessionStorage') at.writes.push([n, n.arguments[0]])
    if (n.type === 'AssignmentExpression' && n.left.type.endsWith('MemberExpression') && store(n.left.object) === 'localStorage') at.writes.push([n, n.left.computed ? n.left.property : { type: 'StringLiteral', value: n.left.property.name }])
  })
  next.forEach(open)
}
roots.forEach(open)

/* ── What a key can be ───────────────────────────────── */
const ANY = '*'
const isFunction = (n) => /Function/.test(n?.type ?? '')
const mix = (lists) => lists.reduce((all, l) => new Set([...all].flatMap((a) => [...l].map((b) => a + b)).slice(0, 400)), new Set(['']))

// Where a name comes from: a declaration, an import, or a place among the parameters.
const named = (pattern, name) => {
  if (pattern.type === 'AssignmentPattern') { const s = named(pattern.left, name); return s && { ...s, or: pattern.right } }
  if (pattern.type === 'Identifier') return pattern.name === name ? {} : null
  if (pattern.type !== 'ObjectPattern') return null
  for (const p of pattern.properties) if (p.value) { const s = named(p.value, name); if (s) return { ...s, prop: p.key.name } }
  return null
}
function where(node, name, at) {
  for (let n = node.up; n; n = n.up) {
    if (isFunction(n)) for (const [i, p] of n.params.entries()) { const s = named(p, name); if (s) return { param: n, i, ...s } }
    for (const d of Array.isArray(n.body) ? n.body.map((b) => b.declaration ?? b) : []) {
      if (d.type === 'FunctionDeclaration' && d.id?.name === name) return { value: d }
      if (d.type === 'VariableDeclaration') for (const v of d.declarations) if (v.id.type === 'Identifier' && v.id.name === name) return { value: v.init, from: v }
    }
  }
  const im = at.imports.get(name)
  return im?.to ? exported(files.get(im.to), im.name) : null
}
function exported(at, name) {
  const e = at?.exports.get(name)
  if (e?.to) return exported(files.get(e.to), e.name)
  const local = e?.node?.type === 'Identifier' ? e.node.name : e?.node ? null : name
  if (!local) return { value: e.node, at }
  for (const b of at?.tree.body ?? []) {
    const d = b.declaration ?? b
    if (d.type === 'FunctionDeclaration' && d.id?.name === local) return { value: d, at }
    if (d.type === 'VariableDeclaration') for (const v of d.declarations) if (v.id.name === local) return { value: v.init, at }
  }
  return null
}

// Which calls lead to which function, also through memo(…) and useCallback(…).
let calls = null
const callsOf = (fn) => {
  if (!calls) {
    calls = new Map()
    for (const at of files.values()) for (const c of at.calls) {
      const callee = c.type === 'JSXOpeningElement' ? c.name : c.callee, to = callee.name ? where(callee, callee.name, at)?.value : null
      for (const f of [to, ...(to?.type?.endsWith('CallExpression') ? to.arguments : [])]) if (isFunction(f)) calls.set(f, [...(calls.get(f) ?? []), [c, at]])
    }
  }
  return calls.get(fn) ?? []
}

// Everything a function is called with at one place of its parameters.
function given({ param: fn, i, prop }, seen) {
  const out = new Set()
  for (const [c, at] of callsOf(fn)) {
    let arg = c.type === 'JSXOpeningElement' ? null : c.arguments[i]
    if (c.type === 'JSXOpeningElement') { const a = c.attributes.find((x) => x.name?.name === prop); arg = a?.value?.type === 'JSXExpressionContainer' ? a.value.expression : a?.value }
    else if (prop) arg = arg?.type === 'ObjectExpression' ? arg.properties.find((p) => p.key?.name === prop)?.value : null
    for (const v of arg ? values(arg, at, new Map(), seen) : [ANY]) out.add(v)
  }
  return out.size ? out : new Set([ANY])
}
const result = (fn) => (fn.body.type !== 'BlockStatement' ? [fn.body] : fn.body.body.filter((s) => s.type === 'ReturnStatement').map((s) => s.argument))
function values(n, at, env, seen = new Set()) {
  const go = (x) => values(x, at, env, seen), all = (list) => new Set(list.flatMap((x) => [...go(x)]))
  switch (n?.type) {
    case 'StringLiteral': case 'NumericLiteral': return new Set([String(n.value)])
    case 'TemplateLiteral': return mix(n.quasis.flatMap((q, i) => [new Set([q.value.cooked]), ...(n.expressions[i] ? [go(n.expressions[i])] : [])]))
    case 'BinaryExpression': return n.operator === '+' ? mix([go(n.left), go(n.right)]) : new Set([ANY])
    case 'ConditionalExpression': return all([n.consequent, n.alternate])
    case 'LogicalExpression': return all([n.left, n.right])
    case 'MemberExpression': {
      const o = n.object.type === 'Identifier' ? where(n.object, n.object.name, at) : null
      if (o?.value?.type !== 'ObjectExpression') return new Set([ANY])
      const props = o.value.properties.filter((p) => p.value && (n.computed || p.key.name === n.property.name))
      return new Set(props.flatMap((p) => [...values(p.value, o.at ?? at, new Map(), seen)]))
    }
    case 'CallExpression': case 'OptionalCallExpression': {
      if (n.callee.type === 'MemberExpression' && n.callee.property.name === 'toLowerCase') return new Set([...go(n.callee.object)].map((v) => v.toLowerCase()))
      const f = n.callee.type === 'Identifier' ? where(n.callee, n.callee.name, at) : null
      if (!isFunction(f?.value)) return new Set([ANY])
      const inner = new Map(f.value.params.map((p, i) => [p, n.arguments[i] ? go(n.arguments[i]) : new Set([ANY])]))
      return new Set(result(f.value).flatMap((r) => [...values(r, f.at ?? at, inner, seen)]))
    }
    case 'Identifier': {
      const w = where(n, n.name, at)
      if (!w) return new Set([ANY])
      if (!w.param) return w.value && !isFunction(w.value) ? values(w.value, w.at ?? at, new Map(), seen) : new Set([ANY])
      const p = w.param.params[w.i]
      if (env.has(p) && !w.prop) return env.get(p)
      const id = `${at.path} ${w.param.start} ${w.i} ${w.prop}`
      if (seen.has(id)) return new Set([ANY])
      return given(w, new Set([...seen, id]))
    }
    default: return new Set([ANY])
  }
}

/* ── Is it on one of the lists? ──────────────────────── */
const out = Object.entries(LEFT_OUT).map(([k, why]) => ({ match: new RegExp(`^${k.replace(/[.]/g, '\\.').replaceAll('*', '[^.:]+')}$`), why }))
// A part nobody can read out of the source is tried with a few names it could be.
const TRIES = ['any-game', 'Easy', 'easy', 'beginner', 'single', '4', '1']
const tries = (key) => (key.includes(ANY) ? TRIES.flatMap((t) => tries(key.replace(ANY, t))) : [key])

const found = new Map(), wrong = []
for (const at of files.values()) for (const [n, arg] of at.writes) for (const key of values(arg, at, new Map())) {
  if (!found.has(key)) found.set(key, new Set())
  found.get(key).add(`${short(at.path)}:${n.loc.start.line}`)
}
const rows = [...found].sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, places]) => {
  const names = tries(key), save = names.find(isSave), left = out.find((o) => names.some((k) => o.match.test(k)))
  const at = [...places].join(', ')
  if (save && left) wrong.push(`${key} is on both lists (${at})`)
  if (!save && !left) wrong.push(`${key} is on neither list (${at})`)
  return `${(save ? 'progress' : left ? 'left out' : '???').padEnd(9)} ${(save ? gameOf(save) : '').padEnd(16)} ${key.padEnd(40)} ${left ? left.why : at}`
})
for (const k of Object.keys(LEFT_OUT)) for (const key of tries(k)) if (isSave(key)) wrong.push(`${k} is left out, but the list of progress takes ${key}`)
if (process.argv.includes('--all')) console.log(rows.join('\n'))
if (wrong.length) {
  console.error([...new Set(wrong)].join('\n'))
  console.error(`\n${wrong.length} keys need a decision: progress goes into src/lib/player/saves.js, the rest into LEFT_OUT of scripts/check-saves.mjs.`)
  process.exit(1)
}
if (JSON.stringify(JSON.parse(readFileSync(join(root, 'scripts/saves-shared.json'), 'utf8')).patterns) !== JSON.stringify(PATTERNS)) {
  console.error('The server has another list of keys. Run: node scripts/share-saves.mjs <folder of sid-be>')
  process.exit(1)
}
console.log(`${found.size} keys in ${files.size} files: ${rows.filter((r) => r.startsWith('p')).length} are progress, ${rows.filter((r) => r.startsWith('l')).length} left out on purpose.`)
