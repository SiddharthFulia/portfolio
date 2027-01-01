// A small server that answers /api/algo as sid-be/services/algo does, from memory, so that
// the pages can be tried and tested without the real one. What it knows is gone when it ends.
//
//   node scripts/algorithms/stand-in.mjs 3276
//   import { standIn } from './algorithms/stand-in.mjs'     const { server, state } = await standIn(port)
//
// POST /say { slow: ms, down: true, old: true, refuse: 'RATE_MINUTE' } changes how it answers;
// GET /say gives everything it has heard. An account is a cookie "player=<name>".
import { createHash, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { allProblems } from './files.mjs'
import { LEVELS, sectionsOf } from '../../src/algorithms/sections.js'

const VERDICTS = ['accepted', 'wrong-answer', 'time-limit', 'memory-limit', 'runtime-error', 'compile-error', 'output-limit']
// The server writes languages out and keeps memory in bytes, whatever a page calls them.
const LANGS = ['javascript', 'python', 'java', 'cpp', 'c', 'typescript', 'rust', 'go', 'csharp', 'kotlin'], ALSO = { js: 'javascript', ts: 'typescript' }
const langOf = (word) => { const lang = ALSO[word] ?? word; if (!LANGS.includes(lang)) throw new No(400, 'VALIDATION', 'This lang is not known.'); return lang }
const whole = (n) => (Number.isFinite(n) && n >= 0 ? Math.round(n) : null)
const MOST_CODE = 50_000, PAGE = 30
const fresh = () => ({ stars: new Map(), solved: new Map(), tried: new Map(), runs: [] })
class No extends Error { constructor(status, code, message, more) { super(message); Object.assign(this, { status, code, more }) } }

export async function standIn(port, { problems } = {}) {
  const known = new Map((problems ?? await allProblems()).map((p) => [p.slug, { level: LEVELS.find((l) => l.id === p.level).path, sections: sectionsOf(p) }]))
  const people = new Map(), others = { stars: {}, solved: {} }
  const state = { people, others, say: { slow: 0 }, heard: [] }
  const of = (id) => { if (!people.has(id)) people.set(id, fresh()); return people.get(id) }
  const counts = (kind) => { const n = { ...others[kind] }; for (const p of people.values()) for (const slug of p[kind].keys()) n[slug] = (n[slug] ?? 0) + 1; return n }
  const number = (slug) => counts('stars')[slug] ?? 0

  function personOf(req) {
    const key = req.headers['x-client-key'], player = /(?:^|; )player=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1]
    if (player && key && people.has(key)) { // what the guest has goes to the account
      const guest = people.get(key), account = of(player)
      for (const kind of ['stars', 'solved', 'tried']) for (const [slug, v] of guest[kind]) if (!account[kind].has(slug)) account[kind].set(slug, v)
      for (const slug of account.solved.keys()) account.tried.delete(slug)
      account.runs = [...account.runs, ...guest.runs].sort((a, b) => b.at - a.at)
      people.delete(key)
    }
    if (player) return of(player)
    if (!key) throw new No(400, 'CLIENT_KEY', 'This browser did not say who it is.')
    return of(key)
  }
  const question = (slug) => known.get(slug) ?? (() => { throw new No(404, 'NO_QUESTION', 'Our server does not have this question. If it is a new one, try again in a few minutes.') })()
  const mine = (me) => ({ stars: [...me.stars].map(([slug, at]) => ({ slug, at })), solved: [...me.solved].map(([slug, s]) => ({ slug, ...s })), tried: [...me.tried].map(([slug, t]) => ({ slug, ...t })) })
  const row = ({ code, error, ...run }) => ({ ...run, hasError: !!error, hasCode: !!code })
  const among = (wanted, value) => !wanted || wanted.split(',').includes(value)

  const ROUTES = [
    ['GET', /^\/counts$/, () => ({ stars: counts('stars'), solved: counts('solved') })],
    ['PUT', /^\/stars\/([\w-]+)$/, (me, [slug]) => { question(slug); if (!me().stars.has(slug)) me().stars.set(slug, Date.now()); return { starred: true, count: number(slug) } }],
    ['DELETE', /^\/stars\/([\w-]+)$/, (me, [slug]) => { question(slug); me().stars.delete(slug); return { starred: false, count: number(slug) } }],
    ['GET', /^\/mine$/, (me) => mine(me())],
    ['PUT', /^\/mine\/solved$/, (me, _, { solved }) => {
      for (const { slug, at } of solved) if (known.has(slug) && !me().solved.has(slug)) { me().solved.set(slug, { at, lang: null, langs: [], ms: null }); me().tried.delete(slug) }
      return mine(me())
    }],
    ['GET', /^\/mine\/days$/, (me, _, __, q) => {
      const days = new Map(), shift = Number(q.get('offset') ?? 0) * 60_000, from = Date.now() - Number(q.get('weeks') ?? 16) * 7 * 86_400_000
      for (const r of me().runs) if (r.at > from) { const day = new Date(r.at + shift).toISOString().slice(0, 10), d = days.get(day) ?? { day, runs: 0, accepted: 0 }; d.runs += 1; if (r.verdict === 'accepted' && r.kind === 'submit') d.accepted += 1; days.set(day, d) }
      return { days: [...days.values()].sort((a, b) => (a.day < b.day ? -1 : 1)) }
    }],
    ['POST', /^\/runs$/, (me, _, b) => {
      question(b.slug)
      if (!VERDICTS.includes(b.verdict) || !['run', 'submit'].includes(b.kind) || typeof b.code !== 'string') throw new No(400, 'VALIDATION', 'Something in this run is missing.')
      if (!(b.passed <= b.total) || (b.verdict === 'accepted' && b.passed < b.total)) throw new No(400, 'VALIDATION', 'So many tests can\'t have passed.')
      if (b.code.length > MOST_CODE) throw new No(413, 'TOO_LARGE', 'This code is too long to be kept.')
      const run = { id: randomUUID(), slug: b.slug, kind: b.kind, lang: langOf(b.lang), version: b.version ?? null, verdict: b.verdict, passed: b.passed, total: b.total, ms: whole(b.ms), memory: whole(b.memory), failed: b.failed ?? null, error: b.error ?? null, code: b.code, by: 'browser', at: b.at ?? Date.now() }, p = me()
      p.runs = [run, ...p.runs].sort((x, y) => y.at - x.at)
      const was = p.solved.get(b.slug)
      if (b.kind === 'submit' && b.verdict === 'accepted') { p.solved.set(b.slug, { at: was?.at ?? run.at, lang: run.lang, langs: [...new Set([...(was?.langs ?? []), run.lang])], ms: run.ms }); p.tried.delete(b.slug) }
      else if (!was) p.tried.set(b.slug, { at: run.at, runs: (p.tried.get(b.slug)?.runs ?? 0) + 1 })
      return { id: run.id }
    }],
    ['GET', /^\/runs$/, (me, _, __, q) => {
      const all = me().runs.filter((r) => among(q.get('slug'), r.slug) && among(q.get('verdict'), r.verdict) && among(q.get('lang') && langOf(q.get('lang')), r.lang) && among(q.get('level'), known.get(r.slug).level) && (!q.get('section') || known.get(r.slug).sections.some((s) => among(q.get('section'), s))))
      const from = q.get('after') ? all.findIndex((r) => r.id === q.get('after')) + 1 : 0, runs = all.slice(from, from + PAGE)
      return { runs: runs.map(row), next: from + PAGE < all.length ? runs.at(-1).id : null, total: all.length }
    }],
    ['GET', /^\/runs\/([\w-]+)$/, (me, [id]) => { const run = me().runs.find((r) => r.id === id); if (!run) throw new No(404, 'NOT_FOUND', 'This run is not there.'); return { run: { ...row(run), code: run.code, error: run.error } } }],
    ['DELETE', /^\/runs\/([\w-]+)$/, (me, [id]) => { const p = me(), n = p.runs.length; p.runs = p.runs.filter((r) => r.id !== id); if (p.runs.length === n) throw new No(404, 'NOT_FOUND', 'This run is not there.'); return { deleted: true } }],
    ['DELETE', /^\/mine$/, (me, _, { sure, what = ['runs', 'solved', 'stars'] }) => {
      if (sure !== true) throw new No(400, 'VALIDATION', 'Say that you are sure.')
      const p = me(), n = { runs: what.includes('runs') ? p.runs.length : 0, solved: what.includes('solved') ? p.solved.size : 0, stars: what.includes('stars') ? p.stars.size : 0 }
      if (what.includes('runs')) { p.runs = []; p.tried.clear() }
      if (what.includes('solved')) p.solved.clear()
      if (what.includes('stars')) p.stars.clear()
      return { deleted: n }
    }],
  ]

  const server = createServer(async (req, res) => {
    const { pathname, searchParams } = new URL(req.url, 'http://x')
    // A server without these routes says nothing about cookies, so the browser hides its 404 from a request that brings them
    const cookies = state.say.old ? {} : { 'Access-Control-Allow-Credentials': 'true' }
    const send = (status, body, more = {}) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': req.headers.origin ?? '*', ...cookies, 'Access-Control-Allow-Headers': 'Content-Type, X-Client-Key, X-Player, If-None-Match', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE', 'Access-Control-Expose-Headers': 'ETag, Retry-After', ...more }); res.end(status === 304 ? undefined : JSON.stringify(body)) }
    if (req.method === 'OPTIONS') return send(200, {})
    let text = ''
    for await (const piece of req) text += piece
    const body = text ? JSON.parse(text) : {}
    if (pathname === '/say') { if (req.method === 'POST') Object.assign(state.say, body); return send(200, { say: state.say, heard: state.heard }) }
    if (!pathname.startsWith('/api/algo')) return send(404, { status: false, message: 'Not found', error: 'Not found' })
    const path = pathname.slice('/api/algo'.length), { slow, down, old, refuse } = state.say
    state.heard.push({ method: req.method, path: path + (searchParams.size ? `?${searchParams}` : ''), key: !!req.headers['x-client-key'], body })
    if (slow) await new Promise((r) => setTimeout(r, slow))
    if (down) return req.socket.destroy()
    if (old) return send(404, { status: false, message: 'Not found', error: 'Not found' })
    if (refuse && req.method !== 'GET') return send(refuse.startsWith('RATE') ? 429 : 503, { status: false, code: refuse, message: refuse.startsWith('RATE') ? 'That was a lot at once. Try again in a minute.' : 'The server is busy. Try again in a moment.', retryAfterMs: 60_000 })
    try {
      for (const [method, look, answer] of ROUTES) {
        const fits = method === req.method && look.exec(path)
        if (!fits) continue
        const data = answer(() => personOf(req), fits.slice(1), body, searchParams)
        if (path !== '/counts') return send(200, { status: true, data }, { 'Cache-Control': 'no-store' })
        const tag = `"${createHash('sha1').update(JSON.stringify(data)).digest('hex').slice(0, 16)}"`
        return send(req.headers['if-none-match'] === tag ? 304 : 200, { status: true, data }, { ETag: tag, 'Cache-Control': 'no-cache' })
      }
      return send(404, { status: false, message: 'Not found', error: 'Not found' })
    } catch (e) {
      return send(e.status ?? 500, { status: false, code: e.code ?? 'BROKEN', message: e.message })
    }
  })
  await new Promise((done) => { server.listen(port, '127.0.0.1', done) })
  return { server, state, known }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 3276)
  await standIn(port)
  console.log(`stand-in on http://localhost:${port}`)
}
