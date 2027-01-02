// Every place of the source where something is sent, and whether it goes out under a key as it should.
//
//   placesIn(files)   files: [[name, text]]   → [{ file, line, way, keyed }]   way: '/api/cinema/:x/render', null: not readable
//   wrongWith(places) → sentences, empty when all is well
//
// It reads the source with a parser: post() of api/request.js, fetch, XMLHttpRequest and the few functions that stand
// in between. scripts/test-queues.mjs runs it over src/. A new address where something is sent has to go on one of two lists:
// ORDERS in src/lib/orderPlaces.js, or NONE below with the reason.
import { parse } from '@babel/parser'
import { ENDPOINTS } from '../../src/api/endpoints.js'
import { ORDERS } from '../../src/lib/orderPlaces.js'

/** Nothing is ordered there. By the beginning of the address, or the whole of it. */
export const NONE = [
  [/^\/api\/(admin|auth|agents)\//, 'only the owner gets there'],
  [/^\/api\/[\w-]+\/bulk$|^\/api\/edit\/bulk-delete$/, 'moves or deletes what is there'],
  [/^\/api\/player\//, 'accounts, and what a player has saved: the last one counts'],
  [/^\/api\/games\//, 'results, likes and plays, each with a number of its own'],
  [/^\/api\/chess\//, 'moves and saved games; the server knows the position'],
  [/^\/api\/ml\//, 'has an order word of its own (`request`), and the server sees to it'],
  [/^\/api\/algo\//, 'stars, what is solved and past runs of code: kept, not made'],
  [/^\/api\/judge\/runs$/, 'a run of code for a page that waits for it. Its line has rules of its own, and it ends when nobody listens'],
  [/^\/api\/(physics|chernobyl)\//, 'a calculation: asked twice, it is the same answer'],
  [/^\/api\/(generate-image|image-edit|gemini\/vision|tts|stt|summarize|ai\/scene|ai\/prompt-coach|realism\/enrich-prompt|pathfinding\/recommend|toolbox\/help|face-analyze|detect-objects|tattoo\/analyze|vision\/deep-analyze|vision\/extract-subject|code\/run)$/, 'answers at once and leaves no job behind'],
  [/^\/api\/cinema\/:x\/shots\/:x\/(review|fix-action)$/, 'answers at once and leaves no job behind'],
  [/^\/api\/cinema\/render\/:x\/cancel$|\/stop$/, 'ends something: twice is as good as once'],
  [/^\/api\/(ai-video\/upload-image|combine\/upload)$/, 'only a file on its way. The order comes after it'],
  [/^\/api\/sentinel\/(sessions\/:x\/upload-chunk|faces)$/, 'a piece of a film with its number; faces are the owner\'s'],
  [/^\/api\/swarm\/(memory|documents)/, 'notes and documents that somebody writes'],
  [/^\/api\/editor\/(media|projects)(\/:x)?(\/(complete|duplicate|chunks\/:x|overlays\/:x))?$/, 'files and projects that somebody keeps'],
  [/^\/api\/toolbox\/work\//, 'kept work: the last one counts'],
  [/^\/api\/(lab\/copies|qr-saves|qr-saves\/.+|image-tools)$/, 'a count, or something saved by hand'],
]

/** Functions that send for others: [file, name, where the method stands, where the address stands, what comes before it]. A number: that argument. */
const BETWEEN = [
  ['src/api/swarm.js', 'call', 0, 1, '/api/swarm'], ['src/api/editor.js', 'call', 0, 1, '/api/editor'], ['src/api/ml.js', 'call', 0, 1, '/api/ml'], ['src/api/ml.js', 'send', 0, 1, '/api/ml'],
  ['src/algorithms/mine/api.js', 'call', 0, 1, '/api/algo'], ['src/algorithms/run/line.js', 'call', 0, 1, '/api/judge'],
  ['src/api/care.js', 'once', 0, 1, '/api/admin/care'], ['src/api/care.js', 'wanted', 0, 1, '/api/admin/care'], ['src/api/queues.js', 'wanted', 0, 1, '/api'], ['src/lib/player/', 'ask', null, 0, '/api/player/'], ['src/components/arcade/likes/', 'ask', null, 0, '/api/games/'], ['', 'toolbox', null, 0, '/api/toolbox'],
]
const SENDS = ['POST', 'PUT']
const kids = (n) => Object.entries(n).flatMap(([k, v]) => (k === 'loc' || k === 'up' || k.endsWith('Comments') || k === 'extra' ? [] : Array.isArray(v) ? v.filter((x) => x?.type) : v?.type ? [v] : []))
const walk = (n, f) => { f(n); for (const k of kids(n)) { k.up = n; walk(k, f) } }

export function placesIn(files) {
  const all = []
  for (const [file, text] of files) {
    if (!/['"`](?:POST|PUT)['"`]|\bpost\b|sendBeacon|sendLoud/.test(text)) continue
    const tree = parse(text, { sourceType: 'module', plugins: ['jsx'] }).program, consts = new Map(), calls = []
    let post = null, tools = false
    walk(tree, (n) => {
      if (n.type === 'ImportDeclaration' && /(^|\/)request(\.js)?$/.test(n.source.value)) for (const s of n.specifiers) if (s.imported?.name === 'post') post = s.local.name
      if (n.type === 'ImportDeclaration' && /work\/online$/.test(n.source.value)) tools = n.specifiers.some((s) => s.local.name === 'API')
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init && !consts.has(n.id.name)) consts.set(n.id.name, n.init)
      if (n.type === 'CallExpression') calls.push(n)
    })
    const functionOf = (n) => { let at = n.up; while (at && !/Function/.test(at.type)) at = at.up; return at }
    const nameOf = (f) => f?.id?.name ?? f?.up?.id?.name
    /** Is this written inside one of the functions that send for others? */
    const ofBetween = (n) => { for (let f = functionOf(n); f; f = functionOf(f)) if (BETWEEN.some(([where, fn]) => where && file.startsWith(where) && fn === nameOf(f))) return true; return false }
    const called = (c) => c.callee.name ?? c.callee.property?.name
    /** The texts an expression can be. :x stands for what only the running page knows. */
    const texts = (n, deep = 0) => {
      if (!n || deep > 6) return [null]
      if (n.type === 'StringLiteral') return [n.value]
      if (n.type === 'TemplateLiteral') return n.quasis.reduce((was, q, i) => {
        const part = i < n.expressions.length ? texts(n.expressions[i], deep + 1).map((t) => t ?? ':x') : ['']
        return was.flatMap((w) => part.map((p) => w + q.value.cooked + p))
      }, [''])
      if (n.type === 'LogicalExpression') return texts(n.right, deep + 1)
      if (n.type === 'ConditionalExpression') return [...texts(n.consequent, deep + 1), ...texts(n.alternate, deep + 1)]
      if (n.type === 'MemberExpression' && n.object.name === 'ENDPOINTS') return [ENDPOINTS[n.property.name] ?? null]
      if (n.type === 'BinaryExpression') return texts(n.left, deep + 1).flatMap((l) => texts(n.right, deep + 1).map((r) => (l ?? '') + (r ?? ':x')))
      if (n.type === 'Identifier') {
        if (tools && n.name === 'API') return ['/api/toolbox']
        let f = functionOf(n), i = -1
        for (; f; f = functionOf(f)) { i = f.params.findIndex((p) => p.name === n.name || p.left?.name === n.name); if (i >= 0) break }
        if (i >= 0) { const from = calls.filter((c) => c.callee.type === 'Identifier' && c.callee.name === nameOf(f)); return from.length ? from.flatMap((c) => texts(c.arguments[i], deep + 1)) : [null] }
        if (consts.has(n.name)) return texts(consts.get(n.name), deep + 1)
      }
      return [null]
    }
    const option = (n, name) => (n?.type === 'ObjectExpression' ? n.properties.find((p) => p.key?.name === name)?.value : null)
    const short = (t) => { const way = t?.replace(/^https?:\/\/[^/]+/, '').replace(/^:x(?=\/api\/)/, '').split('?')[0]; return way?.startsWith('/api/') ? way.replace(/(?<!\/):x$/, '').replace(/\/$/, '') : null }
    const inside = (n) => { for (let at = n; at; at = at.up) if (at.type === 'CallExpression' && called(at) === 'placeOrder') return texts(at.arguments[0]).map(short); return null }
    const add = (n, from, keyed) => { for (const t of new Set(texts(from).map(short))) all.push({ file, line: n.loc.start.line, way: t, keyed: typeof keyed === 'function' ? keyed(t) : keyed }) }
    const covered = (n) => { const by = inside(n); return (t) => !!by && by.some((b) => b === t) }
    for (const c of calls) {
      const name = called(c), between = BETWEEN.find(([where, fn]) => file.startsWith(where) && fn === c.callee.name)
      if (post && c.callee.name === post) add(c, c.arguments[0], true) // post() looks by itself
      else if (between) {
        const [, , method, at, before] = between, how = method === null ? texts(option(c.arguments.find((a) => option(a, 'method')), 'method')) : texts(c.arguments[method])
        if (!how.some((h) => SENDS.includes(h))) continue
        if (ofBetween(c)) continue // one of them calls another
        const ordered = c.arguments.some((a) => option(a, 'ordered'))
        for (const t of texts(c.arguments[at])) all.push({ file, line: c.loc.start.line, way: short(before + (t ?? ':x')), keyed: ordered })
      } else if (c.callee.name === 'fetch' && texts(option(c.arguments[1], 'method')).some((m) => SENDS.includes(m))) {
        if (!ofBetween(c)) add(c, c.arguments[0], covered(c))
      } else if (name === 'sendLoud') add(c, option(c.arguments[0], 'url'), covered(c))
      else if (name === 'open' && SENDS.includes(texts(c.arguments[0])[0])) add(c, c.arguments[1], covered(c))
      else if (name === 'sendBeacon') add(c, c.arguments[0], covered(c))
    }
  }
  return all
}

const plain = (way) => way.replace(/:\w+/g, ':x')
const KEYED = new Set(Object.keys(ORDERS).map(plain))
/** Places whose address nobody can read off the source, and what they are. */
const KNOWN = { 'src/components/settings/agents/askOracle.js': 'a question of the owner, answered at once', 'src/components/settings/apis/ApiDetailPane.jsx': 'the owner tries any address', 'src/api/request.js': 'post() itself', 'src/api/order.js': 'sendLoud() itself' }

export function wrongWith(places) {
  const wrong = []
  for (const { file, line, way, keyed } of places) {
    const at = `${file}:${line}`
    if (way === null) { if (!KNOWN[file]) wrong.push(`${at} sends something, and its address can't be read. Write it so that it can, or name the file in KNOWN (scripts/queues/places.mjs).`); continue }
    const order = KEYED.has(plain(way)), none = NONE.some(([what]) => what.test(way))
    if (order && none) wrong.push(`${way} stands on both lists.`)
    else if (order && !keyed) wrong.push(`${at} orders at ${way} without a key. Send it through placeOrder() of src/api/order.js.`)
    else if (!order && !none) wrong.push(`${at} sends to ${way}, which is on no list. Does it start something that leaves a job behind? Then it belongs into ORDERS (src/lib/orderPlaces.js), otherwise into NONE (scripts/queues/places.mjs) with the reason.`)
  }
  for (const way of KEYED) if (places.length > 20 && !places.some((p) => p.way && plain(p.way) === way)) wrong.push(`${way} is on the list of orders, but nothing is sent there any more.`)
  return wrong
}
