// A server that only pretends, for scripts/test-queues-browser.mjs: orders with their keys, the owner's queues,
// and the log of an order, as the contract of sid-be says (services/queues/README.md). Nothing real is behind it.
//
//   const s = standIn(port)   → s.set({ … }) what goes wrong next     s.seen   what was asked     s.close()
//
//   keeps     false: a server from before, which knows no keys
//   cut       'before' | 'after': the line of the next order breaks before the server has it, or after
//   away      ms: after that cut nobody answers for so long (502 of the web server in front)
//   slow      ms: an order takes so long before it is answered
//   pc        what the pages hear of the PC: { on, runs }. false: a server from before, which only says that it is on
//   press     'broken' | 'gone' | 'lost' (done, but the answer breaks off) | 'quiet' (done, but the broker said nothing): what the owner's next buttons meet     log   'none': there is no log
//   tell      ms: so long after the press the stream speaks of an emptied line (900)     late   ms: so long the answer to it takes (0)
//   programs  true: a line like that of the visitors' programs, with its messages apart from the others, for an hour
//   queues    'old' no such page, 'vault' the vault is closed, 'none' the table isn't there yet, 'silent' nobody answers
import { createServer } from 'node:http'

const MIN = 60_000, HOUR = 60 * MIN
const iso = (ago) => new Date(Date.now() - ago).toISOString()

const KIND = { video: 'video', image: 'picture', lipsync: 'lipsync', audio: 'sound', mesh: 'model3d', deepfake: 'face', room: 'room', download: 'download', live: 'live', learning: 'training' }

function world() {
  const line = (queue, label, at, where, more = {}) => ({ queue, label, at: [at].flat(), where, kind: KIND[queue] ?? null, own: false, waiting: 0, working: 0, places: null, finishedToday: 0, failedToday: 0, typicalMs: null, oldestAt: null, lastError: null, broker: null, ...more })
  const lines = [
    line('image', 'Pictures', 'image_enhance_queue', 'PC', { waiting: 3, working: 1, finishedToday: 24, failedToday: 1, typicalMs: 48_000, oldestAt: iso(3 * MIN), broker: { ready: 3, unacked: 1, total: 4, consumers: 1 } }),
    line('video', 'Videos', ['video_fast_queue', 'video_quality_queue'], 'PC', { waiting: 1, working: 1, finishedToday: 6, typicalMs: 7 * MIN, oldestAt: iso(4 * MIN), broker: { ready: 1, unacked: 1, total: 2, consumers: 1 } }),
    line('agents', 'Chat', 'agent_runs', 'server', { own: true, working: 2, places: 3, finishedToday: 118, failedToday: 2, typicalMs: 9400 }),
    line('download', 'Downloads', 'yt_queue', 'PC', { finishedToday: 9, typicalMs: 65_000 }),
    line('export', 'Exports of the editor', [], 'server', { own: true, places: 1, finishedToday: 3, typicalMs: 140_000 }),
    line('lipsync', 'Lip sync', 'lipsync_queue', 'PC'), line('audio', 'Sound', 'audio_queue', 'PC', { typicalMs: 21_000 }), line('mesh', '3D models', 'mesh_queue', 'PC'), line('deepfake', 'Faces', 'deepfake_queue', 'PC'),
    line('room', 'Furnished rooms', 'room_queue', 'PC'), line('live', 'Live and watched videos', 'live.process', 'PC'), line('keepalive', 'Checks of the queue', 'keep_alive', 'server', { places: 2 }),
    line('tool', 'Jobs of the tools', [], 'server', { own: true, places: 2 }), line('media', 'Uploads of the editor', [], 'server', { own: true, places: 1 }), line('learning', 'Trainings', [], 'PC', { own: true }),
  ].map((l) => ({ ...l, can: !l.own || l.queue === 'agents' ? ['empty'] : [] }))
  const WORDS = { image: ['A lighthouse in a storm, oil on canvas', 'Portrait of an old fisherman, soft window light', 'A red bicycle leaning on a yellow wall', 'Isometric tiny bakery at dusk'], video: ['A paper boat sails down a rainy street', 'Slow flight over a foggy pine forest'], agents: ['Compare three ways to cache an API', 'Write me a plan for a week in Lisbon'], download: ['Lecture 4, 1080p'], export: ['Holiday in the mountains'] }
  const MODEL = { image: 'flux-schnell', video: 'wan-2.2', agents: 'gpt-oss-120b', download: null, export: null }
  let id = 900
  const messages = []
  const add = (queue, state, ago, more = {}) => {
    const l = lines.find((x) => x.queue === queue), typical = l.typicalMs ?? 30_000, texts = WORDS[queue] ?? [null], n = id -= 1
    const started = state === 'queued' ? null : ago - 20_000, ended = ['finished', 'failed', 'stopped'].includes(state) ? Math.max(0, started - typical) : null
    messages.push({
      id: queue === 'agents' ? `agents-run_${n}` : String(n), own: l.own, queue, label: l.label, job: String(41_000 + n), state, attempt: state === 'queued' ? 0 : 1, worker: state === 'queued' ? null : l.where === 'PC' ? 'pc-main' : 'sid-be', queuedAt: iso(ago), startedAt: started == null ? null : iso(started), finishedAt: ended == null ? null : iso(ended), tookMs: ended == null ? null : typical,
      error: null, can: state === 'queued' || state === 'processing' ? ['out'] : state === 'finished' ? [] : ['again'], order: { text: texts[n % texts.length] }, ...more,
    })
  }
  add('image', 'queued', 40_000); add('image', 'queued', 2 * MIN); add('image', 'queued', 3 * MIN); add('agents', 'processing', 30_000); add('image', 'processing', 70_000); add('agents', 'processing', 80_000); add('video', 'queued', 4 * MIN); add('video', 'processing', 6 * MIN)
  add('image', 'failed', 14 * MIN, { attempt: 3, error: 'The picture that was sent along could not be opened. It may be damaged.' }); add('agents', 'finished', 16 * MIN); add('download', 'finished', 21 * MIN); add('image', 'stopped', 25 * MIN, { error: 'Taken out by the owner.', startedAt: null, tookMs: null })
  for (let i = 0; i < 110; i += 1) add(['image', 'agents', 'download', 'video', 'export'][i % 5], i % 17 === 9 ? 'failed' : 'finished', (30 + i * 11) * MIN, i % 17 === 9 ? { error: 'The model did not answer in time.' } : {})
  messages.sort((a, b) => Date.parse(b.queuedAt) - Date.parse(a.queuedAt))
  return { lines, messages, pc: { on: true, lastSeenAt: iso(4000), runs: { video: true, picture: true, sound: true, lipsync: true, model3d: true, face: true, room: true, download: true, live: true, training: true } } }
}
/** Short and many: the runs of the code that visitors write (services/judge/ownerLine.js in sid-be). */
function programs({ lines, messages }) {
  lines.push({ queue: 'program', label: 'Programs of visitors', at: ['code_runs'], where: 'server', kind: null, own: true, can: [], waiting: 1, working: 1, places: 2, finishedToday: 412, failedToday: 1, typicalMs: 1800, oldestAt: iso(4000), lastError: null, broker: null, keptMs: HOUR, apart: true })
  const add = (n, state, ago, order, more = {}) => messages.push({ id: `program-run_${n}`, own: true, queue: 'program', label: 'Programs of visitors', job: `run_${n}c41e7`, state, attempt: state === 'queued' ? 0 : 1, worker: null, queuedAt: iso(ago), startedAt: state === 'queued' ? null : iso(ago - 300), finishedAt: ['queued', 'processing'].includes(state) ? null : iso(ago - 2100), tookMs: state === 'finished' ? 1800 : null, error: null, can: [], order, ...more })
  add(5, 'queued', 4000, { text: 'Missing number from zero to n', language: 'C++23, GCC 15' }); add(4, 'processing', 5000, { text: 'Two numbers that add up', language: 'Java 25' }); add(3, 'finished', 2 * MIN, { text: 'Missing number from zero to n', language: 'C++23, GCC 15' })
  add(2, 'finished', 9 * MIN, { text: null, language: 'Python 3.14' }); add(1, 'failed', 31 * MIN, { text: 'Shortest way out of a maze', language: 'JavaScript, Node 24' }, { error: 'The server could not run this program.' })
}
/** What the broker says itself, the only thing a server from before can show. */
const broker = () => [['image_enhance_queue', 3, 1], ['video_quality_queue', 1, 0], ...['agent_runs', 'audio_queue', 'deepfake_queue', 'keep_alive', 'lipsync_queue', 'mesh_queue', 'yt_queue'].map((name) => [name, 0, 1])].map(([name, messageCount, consumerCount]) => ({ name, messageCount, consumerCount }))
const ALL = ['video', 'picture', 'sound', 'lipsync', 'model3d', 'face', 'room', 'download', 'live', 'training']
const content = (m) => {
  const WIDE = { image: '1024 x 1024', video: '832 x 480' }
  return { ...m, order: { ...m.order, kind: { image: 'Picture from text', video: 'Video from text', agents: 'Message', download: 'Video', export: 'MP4', program: m.order.text ? 'Submit' : 'Own program' }[m.queue] ?? null, model: { image: 'flux-schnell', video: 'wan-2.2', agents: 'gpt-oss-120b' }[m.queue] ?? null, size: WIDE[m.queue] ?? null, seconds: m.queue === 'video' ? 5 : null }, body: m.queue === 'agents' ? { runId: m.job } : { [m.queue === 'video' ? 'videoId' : 'jobId']: m.job, type: 'generate', engine: 'local', presetId: null } }
}
const logOf = (m) => {
  const lines = [], say = (at, step, text, more) => at && lines.push({ n: lines.length + 1, at, step, say: text, ...more })
  say(m.queuedAt, 'received', 'Your order was received.'); say(m.queuedAt, 'line', m.state === 'queued' ? 'In line, 2 before it.' : 'In line.', { before: m.state === 'queued' ? 2 : 0 })
  say(m.startedAt, 'taken', m.worker === 'pc-main' ? 'The PC has taken it.' : 'The server has taken it.'); if (m.state === 'processing') say(iso(3000), 'work', 'The picture takes shape.', { part: 0.42 })
  if (m.finishedAt) say(m.finishedAt, m.state, m.state === 'finished' ? 'Done.' : m.state === 'failed' ? m.error : 'Taken out by the owner.')
  return { lines, state: m.state, end: !['queued', 'processing'].includes(m.state) }
}

export function standIn(port) {
  const s = { seen: [], orders: [], logs: 0, how: {}, world: world(), broker: broker(), jobs: new Map() }, streams = new Set(), kept = new Map()
  let goneUntil = 0
  const head = (req) => ({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] ?? '*', 'Access-Control-Allow-Methods': '*', 'Access-Control-Max-Age': '600', 'Cache-Control': 'no-store' })
  const send = (req, res, status, body) => { if (!res.headersSent) { res.writeHead(status, { ...head(req), 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) } }
  const fits = (m, q) => (q.get('queue') ? m.queue === q.get('queue') : q.get('q') || !s.world.lines.find((l) => l.queue === m.queue)?.apart) && (!q.get('state') || m.state === q.get('state')) && (!q.get('q') || m.job.startsWith(q.get('q')))
  const page = (q) => { const all = s.world.messages.filter((m) => fits(m, q)), from = Number(q.get('before') ?? 0), items = all.slice(from, from + 50); return { items, next: from + 50 < all.length ? String(from + 50) : null } }
  const frame = (o, f) => o.res.write(`data: ${JSON.stringify(f)}\n\n`)
  /** One message becomes something else, and everybody who looks hears it. */
  s.change = (id, patch, lines = {}) => {
    const m = s.world.messages.find((x) => x.id === id)
    Object.assign(m, patch); m.can = ['queued', 'processing'].includes(m.state) ? ['out'] : m.state === 'finished' ? [] : ['again']
    const l = s.world.lines.find((x) => x.queue === m.queue); Object.assign(l, lines)
    for (const o of streams) frame(o, { lines: [l], items: fits(m, o.q) ? [m] : [], gone: fits(m, o.q) ? [] : [m.id] })
  }
  s.add = (m) => { s.world.messages.unshift(m); for (const o of streams) if (fits(m, o.q)) frame(o, { items: [m] }) }
  s.line = (queue, patch) => { const l = s.world.lines.find((x) => x.queue === queue); Object.assign(l, patch); for (const o of streams) frame(o, { lines: [l] }) }
  s.pc = (pc) => { s.world.pc = pc; for (const o of streams) frame(o, { pc }) }
  s.set = (how) => { s.how = { ...s.how, ...how }; if (how.programs) programs(s.world); if (how.queues) for (const o of [...streams]) o.res.destroy() }
  s.fresh = () => { s.how = {}; s.world = world(); s.broker = broker(); s.seen = []; s.orders = []; kept.clear(); s.jobs.clear(); goneUntil = 0; for (const o of [...streams]) o.res.destroy() }
  s.watching = () => streams.size

  /** An order as the server takes it: one key is one job. */
  async function order(req, res, path, text) {
    const key = req.headers['idempotency-key'], who = req.headers['x-client-key'] ?? req.headers['x-workspace-key'] ?? req.headers['x-toolbox-key'], id = `${who} ${key}`, { cut } = s.how
    s.orders.push({ path, key, who, text, cut })
    if (cut) { s.how.cut = null; if (s.how.away) goneUntil = Date.now() + s.how.away }
    if (cut === 'before') { req.socket.destroy(); return }
    if (s.how.slow) await new Promise((go) => setTimeout(go, s.how.slow))
    if (key && s.how.keeps !== false && kept.has(id)) { const was = kept.get(id); send(req, res, was.text === text ? 200 : 409, was.text === text ? was.answer : { status: false, code: 'ORDER_OTHER', message: 'This key belongs to another order.' }); return }
    const n = String(s.jobs.size + 1), job = { jobId: `job${n}`, imageId: `job${n}`, id: n, status: 'queued', engine: 'local', logs: [], createdAt: iso(0), prompt: 'x', kind: 'generate' }, answer = { status: true, data: path.includes('swarm') ? { chat: { chatId: 'c1', title: 'A chat', updatedAt: iso(0) }, message: { messageId: `m${n}`, role: 'user', content: JSON.parse(text).text, createdAt: iso(0) }, run: { runId: `r${n}`, status: 'queued', createdAt: iso(0) } } : job }
    s.jobs.set(n, { ...job, ...(path === '/api/yt-dl' && { ...JSON.parse(text), id: `job${n}`, progress: 0 }), path }); if (key) kept.set(id, { text, answer })
    if (cut === 'after') { req.socket.destroy(); return }
    send(req, res, 200, answer)
  }

  const http = createServer((req, res) => {
    const url = new URL(req.url, 'http://x'), path = url.pathname, q = url.searchParams, chunks = []
    // Each request has a line of its own. Chrome sends a request again by itself when a line that was used before breaks.
    res.shouldKeepAlive = false
    if (req.method === 'OPTIONS') { res.writeHead(204, head(req)); res.end(); return }
    req.on('data', (c) => chunks.push(c)); req.on('error', () => {})
    req.on('end', async () => {
      const text = Buffer.concat(chunks).toString('latin1')
      if (Date.now() < goneUntil) { res.writeHead(502, head(req)); res.end('<h1>502 Bad Gateway</h1>'); return }
      s.seen.push(`${req.method} ${path}${url.search}`)
      if (path === '/api/health') return send(req, res, 200, { status: true, data: s.how.keeps === false ? {} : { orderKeys: true } })
      if (path.startsWith('/api/admin/queues')) {
        const how = s.how.queues
        if (how === 'silent') return req.socket.destroy()
        if (how === 'old' && !/queues(\/purge)?$/.test(path)) return send(req, res, 404, { status: false, message: 'Not found', error: 'Not found' })
        if (how === 'vault' || req.headers.authorization !== 'Bearer stand-in') return send(req, res, 401, { status: false, code: 'VAULT_REQUIRED', message: 'Vault auth required' })
        if (path.endsWith('/queues')) return send(req, res, 200, { status: true, data: { configured: true, total: s.broker.length, page: 1, pageSize: 100, queues: s.broker, error: null } })
        if (path.endsWith('/purge')) {
          const q = s.broker.find((x) => x.name === JSON.parse(text).queue); if (s.how.press === 'broken' || !q) return send(req, res, 503, { status: false, message: 'RabbitMQ not configured' })
          const purged = q.messageCount; q.messageCount = 0; return send(req, res, 200, { status: true, data: { purged, queue: q.name } })
        }
        if (path.endsWith('/lines')) return send(req, res, 200, { status: true, data: { lines: s.world.lines, pc: s.world.pc, since: 0, messages: how !== 'none' } })
        if (path.endsWith('/messages')) return send(req, res, 200, { status: true, data: page(q) })
        const whole = /lines\/(\w+)\/empty$/.exec(path)
        if (whole) {
          const l = s.world.lines.find((x) => x.queue === whole[1]); if (!l || s.how.press === 'gone') return send(req, res, 404, { status: false, code: 'NO_LINE', message: 'There is no such line.' })
          if (!l.can?.includes('empty')) return send(req, res, 409, { status: false, code: 'NOT_NOW', message: 'This line can not be emptied from here.' })
          if (s.how.press === 'broken') return send(req, res, 500, { status: false, message: 'The server could not write that down.' })
          const over = s.world.messages.filter((m) => m.queue === l.queue && m.state === 'queued'); for (const m of over) Object.assign(m, { state: 'stopped', finishedAt: iso(0), error: 'The owner of this site took this out of the line.', can: l.own ? [] : ['again'] })
          Object.assign(l, { waiting: 0, oldestAt: null, ...(l.broker && { broker: { ...l.broker, ready: 0, total: l.broker.unacked } }) })
          // The stream tells it at most once a second, so the answer is there first.
          setTimeout(() => { for (const o of streams) frame(o, { lines: [l], items: over.filter((m) => fits(m, o.q)), gone: over.filter((m) => !fits(m, o.q)).map((m) => m.id) }) }, s.how.tell ?? 900)
          if (s.how.press === 'lost') return req.socket.destroy()
          await new Promise((r) => setTimeout(r, s.how.late ?? 0))
          return send(req, res, 200, { status: true, data: { out: over.length, left: 0, removed: l.own || s.how.press === 'quiet' ? null : over.length, line: l } })
        }
        if (path.endsWith('/live')) {
          res.writeHead(200, { ...head(req), 'Content-Type': 'text/event-stream' }); const o = { res, q }; streams.add(o); res.on('close', () => streams.delete(o))
          frame(o, { whole: true, lines: s.world.lines, pc: s.world.pc, messages: how !== 'none', ...(how === 'none' ? { items: [], next: null } : page(q)) }); return undefined
        }
        const [, id, verb] = /messages\/([\w-]+)(?:\/(again|out))?$/.exec(path) ?? [], m = s.world.messages.find((x) => x.id === id)
        if (!m || s.how.press === 'gone') return send(req, res, 404, { status: false, code: 'NO_MESSAGE', message: 'No such message.' })
        if (!verb) return send(req, res, 200, { status: true, data: { message: content(m) } })
        if (s.how.press === 'broken') return send(req, res, 500, { status: false, message: 'The server could not write that down.' })
        if (!m.can.includes(verb)) return send(req, res, 409, { status: false, code: 'NOT_NOW', message: 'Not now.' })
        s.change(m.id, verb === 'again' ? { state: 'queued', startedAt: null, finishedAt: null, tookMs: null, error: null, worker: null, queuedAt: iso(0) } : { state: 'stopped', finishedAt: iso(0), error: 'Taken out by the owner.' })
        return send(req, res, 200, { status: true, data: { message: m } })
      }
      const log = /^\/api\/orders\/(\w+)\/(.+)\/log$/.exec(path)
      if (log) {
        const m = s.world.messages.find((x) => x.job === log[2]), got = m ? logOf(m) : s.jobs.size ? { lines: [{ n: 1, at: iso(5000), step: 'received', say: 'Your order was received.' }, { n: 2, at: iso(4000), step: 'line', say: 'In line, 2 before it.', before: 2 }], state: 'queued', end: false } : null
        if (!got || s.how.log === 'none') return send(req, res, 404, { status: false, code: 'NO_ORDER', message: 'No such order.' })
        res.writeHead(200, { ...head(req), 'Content-Type': 'text/event-stream' }); res.write(`data: ${JSON.stringify({ ...got, lines: got.lines.filter((l) => l.n >= Number(q.get('since') ?? 0)) })}\n\n`); s.logs += 1; res.on('close', () => { s.logs -= 1 })
        s.tell = (f) => res.write(`data: ${JSON.stringify(f)}\n\n`); if (got.end) res.end(); return undefined
      }
      if (req.method === 'POST' && /^\/api\/(image-enhance|lipsync|audio|mesh\/generate|yt-dl|deepfake\/generate|combine|swarm\/messages|toolbox\/jobs|ai-video\/generate)$/.test(path)) return order(req, res, path, text)
      if (path === '/api/ai-video/providers') return send(req, res, 200, { status: true, data: { providers: [], workers: { local: { online: true }, worker: { online: false } }, zsky: { usable: false }, ...(s.how.pc !== false && { pc: s.how.pc ?? { on: true, runs: Object.fromEntries(ALL.map((k) => [k, true])) } }) } })
      if (path === '/api/yt-dl/list') { const items = [...s.jobs.values()].filter((j) => j.path === '/api/yt-dl').reverse(); return send(req, res, 200, { status: true, data: { items, total: items.length } }) }
      if (path === '/api/swarm/status') return send(req, res, 200, { status: true, data: { ok: true, models: [], limits: { remainingToday: 20, perDay: 40, perMinute: 6 } } })
      if (path === '/api/swarm/chats') return send(req, res, 200, { status: true, data: { items: [] } })
      const job = /^\/api\/(?:image-enhance|yt-dl|audio|lipsync|mesh)\/(?:status\/)?(?:job)?(\d+)$/.exec(path)
      if (job && s.jobs.has(job[1])) return send(req, res, 200, { status: true, data: s.jobs.get(job[1]) })
      return send(req, res, 200, { status: true, data: { items: [], total: 0, jobs: [], workers: [], online: true } })
    })
  })
  http.listen(port)
  s.close = () => { for (const o of streams) o.res.destroy(); http.close(); http.closeAllConnections() }
  return s
}
if (process.argv[1]?.endsWith('stand-in.mjs') && process.argv[2]) standIn(Number(process.argv[2]))
