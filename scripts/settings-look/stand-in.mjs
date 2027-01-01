// A server that only pretends, for Settings → Overview, Storage, Visualize, Database and
// Cloudinary. It answers in the shape of sid-be (routes/admin, services/admin) and knows
// nothing real: its tables, files and numbers are made up.
//
//   node scripts/settings-look/stand-in.mjs 3301          the page needs any vault token
//   import { standIn } from './settings-look/stand-in.mjs'   for scripts/test-settings-look.mjs
//
// POST /__set { ... } changes how things are:
//   much: 'many' | 'one' | 'none'    how much there is of everything
//   fail: ['db/tables', …]           these answer with a 500; status: 503 for another number
//   silent: ['workers', …]           these never answer
//   slow: 800                        ms before every answer
//   workers: 1 to 6                  programs of the PC
//   key: 'next'                      only this vault token counts from now on; the password 'sesame' gives it
//   fresh: true                      everything as at the beginning
// GET /__asked    what was asked for, newest last
import http from 'node:http'
import { pathToFileURL } from 'node:url'

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR, MB = 1024 ** 2, GB = 1024 ** 3
const iso = (back = 0) => new Date(Date.now() - back).toISOString(), dayOf = (back) => iso(back * DAY).slice(0, 10)
/** The same numbers on every run. */
const dice = (seed) => { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 } }
const pick = (r, list) => list[Math.floor(r() * list.length)], hex = (r, n) => Array.from({ length: n }, () => Math.floor(r() * 16).toString(16)).join('')
const WORDS = ['a small lighthouse in heavy rain', 'a brass telescope on a wooden desk, soft light from the left', 'portrait of an old sailor with a grey beard, film grain, shallow depth of field, looking past the camera towards the harbour at dusk', 'a fox made of folded paper', 'city street at night with reflections', 'low poly mountain village', 'a chess knight carved from marble, turning slowly']

// name: [rows, columns]; * key, ? often empty
const T = {
  api_metrics: [1204331, 'id:INTEGER* endpoint:TEXT category:TEXT hour_bucket:INTEGER calls:INTEGER errors:INTEGER cache_hits:INTEGER latency_sum_ms:INTEGER latency_max_ms:INTEGER status_501:INTEGER'],
  chess_puzzles: [100000, 'puzzle_id:TEXT* fen:TEXT moves:TEXT rating:INTEGER popularity:INTEGER nb_plays:INTEGER themes:TEXT game_url:TEXT opening_tags:TEXT?'],
  swarm_events: [48210, 'id:INTEGER* runId:TEXT seq:INTEGER kind:TEXT data:TEXT createdAt:INTEGER'],
  chat_messages: [9120, 'messageId:TEXT* chatId:TEXT role:TEXT content:TEXT imageUrl:TEXT? docName:TEXT? model:TEXT provider:TEXT tokensIn:INTEGER tokensOut:INTEGER elapsedMs:INTEGER createdAt:TEXT'],
  play_matches: [2310, 'id:INTEGER* game:TEXT options:TEXT isOpen:INTEGER startedAt:TEXT seconds:INTEGER seats:INTEGER people:INTEGER winner:INTEGER? note:TEXT? createdAt:TEXT'],
  chess_games: [1843, 'id:INTEGER* name:TEXT pgn:TEXT fen:TEXT side:TEXT? mode:TEXT engineName:TEXT? engineStrength:INTEGER? timeControl:TEXT? result:TEXT moveCount:INTEGER createdAt:TEXT updatedAt:TEXT'],
  swarm_runs: [1502, 'runId:TEXT* chatId:TEXT status:TEXT attempt:INTEGER stopRequested:INTEGER input:TEXT error:TEXT? usage:TEXT createdAt:INTEGER startedAt:INTEGER finishedAt:INTEGER?'],
  videos: [412, 'videoId:TEXT* publicId:TEXT videoUrl:TEXT prompt:TEXT provider:TEXT model:TEXT duration:INTEGER aspectRatio:TEXT resolution:TEXT bytes:INTEGER createdAt:TEXT'],
  jobs: [127, 'videoId:TEXT* provider:TEXT originalProvider:TEXT status:TEXT prompt:TEXT model:TEXT duration:INTEGER resolution:TEXT attemptCount:INTEGER createdAt:TEXT startedAt:TEXT? completedAt:TEXT? error:TEXT? workerId:TEXT? logs:TEXT?'],
  mesh_jobs: [96, 'jobId:TEXT* status:TEXT prompt:TEXT model:TEXT steps:INTEGER bytes:INTEGER elapsedMs:INTEGER error:TEXT? glbBlob:BLOB createdAt:TEXT completedAt:TEXT?'],
  qr_saves: [38, 'id:TEXT* title:TEXT payload:TEXT payload_kind:TEXT style_config:TEXT public:INTEGER views:INTEGER created_at:INTEGER updated_at:INTEGER'],
  keep_alive_history: [0, 'id:INTEGER* firedAt:TEXT status:TEXT'],
}
for (const [name, rows] of Object.entries({ enhanced_images: 268, lipsync_jobs: 41, audio_jobs: 133, deepfake_jobs: 22, chess_matches: 315, chess_puzzle_users: 64, chess_puzzle_attempts: 5120, cinema_projects: 9, cinema_renders: 14, combined_videos: 31, editor_projects: 27, editor_media: 88, editor_renders: 40, game_counts: 148, game_days: 3911, game_likes: 702, games_players: 511, games_scores: 2077, lab_copies: 640, play_hours: 1290, play_players: 833, player_accounts: 129, player_days: 2214, player_results: 1877, player_saves: 3402, recordings: 12, room_jobs: 18, scoreboard_lines: 4466, scoreboard_players: 903, swarm_documents: 57, swarm_document_versions: 143, swarm_memories: 88, toolbox_jobs: 301, yt_jobs: 76 })) T[name] = [rows, 'id:INTEGER* name:TEXT status:TEXT createdAt:TEXT updatedAt:TEXT?']
const columnsOf = (name) => T[name][1].split(' ').map((c) => { const [, n, type, key] = /^(\w+):([A-Z]+)([*?]?)$/.exec(c); return { name: n, type, notnull: key !== '?', pk: key === '*' } })
const TABLES = Object.keys(T).sort()

function valueOf(table, c, i, total, r) {
  const back = i * 37 * MIN + 4 * MIN, state = pick(r, ['completed', 'completed', 'completed', 'processing', 'queued', 'failed'])
  if (!c.notnull && r() < 0.45) return null
  if (c.pk) return c.type === 'INTEGER' ? total - i : `${table.slice(0, 3)}_${hex(r, 16)}`
  if (c.type === 'BLOB') return { kind: 'blob', bytes: Math.round(r() * 9 * MB) }
  if (/At$/.test(c.name)) return c.type === 'INTEGER' ? Date.now() - back : iso(back)
  if (/_at$/.test(c.name)) return Math.floor((Date.now() - back) / 1000) * 1000
  if (c.type === 'INTEGER') return { hour_bucket: Math.floor(Date.now() / HOUR) - i, bytes: Math.round(r() * 40 * MB), isOpen: Math.round(r()), public: 1, stopRequested: 0, attempt: 1, seats: 4, people: 2, steps: 64, duration: 5 }[c.name] ?? Math.round(r() * 9000)
  return {
    status: state, prompt: pick(r, WORDS), content: pick(r, WORDS).repeat(1 + Math.floor(r() * 6)), input: `${pick(r, WORDS)}?`, name: `${pick(r, ['Morning', 'Quiet', 'Long', 'Second', 'Last'])} ${pick(r, ['game', 'try', 'walk', 'round'])} ${total - i}`, role: pick(r, ['user', 'assistant']),
    endpoint: pick(r, ['/api/health', '/api/nasa/apod', '/api/swarm/chats/:chatId/messages', '/api/rooms/:code']), category: pick(r, ['core', 'nasa', 'chat', 'play']), error: 'CUDA out of memory. Tried to allocate 2.50 GiB', logs: 'loading\nstep 1 of 20\nstep 2 of 20\n'.repeat(12),
    options: JSON.stringify({ players: 2, speed: 'normal', walls: true }), data: JSON.stringify({ tool: 'search', took: 412, found: ['first', 'second'] }), usage: JSON.stringify({ calls: 4, tokens: 8123, agents: ['lead', 'writer'], ms: 9120 }), style_config: JSON.stringify({ dots: 'round', colour: '#111111', logo: null }),
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7', moves: 'e2e4 e7e5 g1f3', themes: 'fork middlegame short', game_url: 'https://example.com/abcd1234', videoUrl: `https://example.com/video/${hex(r, 12)}.mp4`, publicId: `ai-videos/${hex(r, 16)}`, model: pick(r, ['ltx-video', 'flux-dev', 'trellis-v2', 'hunyuan3d']), provider: pick(r, ['local', 'worker', 'zsky']), mode: pick(r, ['play', 'analyze']), result: pick(r, ['1-0', '0-1', '1/2-1/2']), game: pick(r, ['bomber', 'ludo', 'racing']), resolution: '1280x720', aspectRatio: '16:9', payload_kind: 'url', payload: 'https://example.com', title: 'Table at the window',
  }[c.name] ?? pick(r, ['one', 'two', 'three'])
}
const LARGE = 100_000
function rowsOf(name, { limit, offset, orderBy, order }, total) {
  const columns = columnsOf(name), large = total >= LARGE, can = { sortable: large ? ['id', 'puzzle_id', 'rating'].filter((c) => columns.some((x) => x.name === c)) : columns.map((c) => c.name), reach: large ? LARGE : total }
  if (orderBy && !can.sortable.includes(orderBy)) return { refuse: `This table is too long to be sorted by ${orderBy}.`, can }
  const up = orderBy && order === 'asc', rows = []
  for (let n = offset; n < Math.min(total, offset + limit); n++) { const i = up ? total - 1 - n : n, r = dice(i * 7919 + name.length); rows.push(Object.fromEntries(columns.map((c) => [c.name, valueOf(name, c, i, total, r)]))) }
  if (orderBy) { const way = up ? 1 : -1; rows.sort((a, b) => way * (a[orderBy] > b[orderBy] ? 1 : a[orderBy] < b[orderBy] ? -1 : 0)) }
  return { name, total, rows, columns, limit, offset, ...can }
}

const ROLES = [['local', 'pc-pictures'], ['ml', 'pc-learning'], ['audio', 'pc-sound'], ['ytdl', 'pc-downloads'], ['sentinel', 'pc-live-video'], ['worker', 'cloud-gpu-7f3a91']]
const ACTIVITY = { jobs: 2, videos: 9, enhanced_images: 14, lipsync_jobs: 1, audio_jobs: 5, mesh_jobs: 3, deepfake_jobs: 0, chess_games: 21, chess_matches: 11, games_scores: 46, play_matches: 33, scoreboard_lines: 58, chat_messages: 120 }
const FOLDERS = { video: 74, image: 41, raw: 7 }

export async function standIn(port = 3301) {
  const fresh = () => ({ much: 'many', fail: [], status: 500, silent: [], slow: 0, workers: 4, gone: new Set(), purged: new Set(), asked: [], on: Date.now() - 31 * HOUR })
  let s = fresh()
  const few = (list) => (s.much === 'none' ? [] : s.much === 'one' ? list.slice(0, 1) : list), rowsIn = (name) => (s.much === 'many' ? T[name][0] : s.much === 'one' ? 1 : 0)
  const files = (type) => { const r = dice(type.length * 31); return few(Array.from({ length: FOLDERS[type] }, (_, i) => ({
    publicId: `ai-videos/${type === 'raw' ? 'subtitles/' : ''}${hex(r, 20)}${i % 9 ? '' : '_a_much_longer_name_than_all_the_others_in_here'}`, format: { video: 'mp4', image: 'jpg' }[type] ?? null, type, bytes: Math.round((0.1 + r()) * (type === 'video' ? 24 : 2) * MB), width: type === 'raw' ? undefined : 1280, height: type === 'raw' ? undefined : i % 5 ? 720 : 1280, duration: type === 'video' ? 3 + r() * 9 : null, createdAt: iso(i * 7 * HOUR + 20 * MIN), url: type === 'image' ? `http://localhost:${port}/picture/${i}.svg` : type === 'video' ? `http://localhost:${port}/clip/${i}.mp4` : `http://localhost:${port}/raw/${i}`,
  }))).filter((f) => !s.gone.has(f.publicId)) }

  const GET = {
    'server-stats': () => { const r = Math.random, free = Math.round(7300 + r() * 160); return { uptime: (Date.now() - s.on) / 1000, loadAvg: [0.38 + r() / 10, 0.42, 0.36], cpuCount: 2, memTotalMB: 11959, memFreeMB: free, memUsedPercent: Math.round((1 - free / 11959) * 1000) / 10, platform: 'linux', arch: 'arm64', hostname: 'made-up-host' } },
    'db-stats': () => ({ sizeBytes: s.much === 'none' ? 0 : 0.92 * GB, tables: few(TABLES).map((name) => ({ name, rows: rowsIn(name) })), copies: { copies: 3, lastCopyAt: iso(5 * HOUR), lastCopyMb: 942.1, lastCopyChecked: true } }),
    'disk-stats': () => ({
      disk: s.noDisk ? null : { totalBytes: 96.7 * GB, usedBytes: 61.3 * GB, freeBytes: 35.4 * GB },
      buckets: [['sqlite', 'SQLite database', 'data/sid.db', 0.94 * GB, 3], ['combined', 'Combined videos', 'data/combined-videos', 2.1 * GB, 31], ['ytdl', 'YouTube downloads', 'data/yt-downloads', 4.7 * GB, 76], ['copies', 'Copies of the database', 'data/copies', 2.8 * GB, 3], ['other', 'Everything else in the data folder', 'data/', 212 * MB, 1204], ['mesh_blobs', 'Mesh GLB BLOBs', 'mesh_jobs.glbBlob', 318 * MB, 88]].map(([id, label, path, sizeBytes, fileCount]) => ({ id, label, path, sizeBytes: s.much === 'none' ? 0 : sizeBytes, fileCount: s.much === 'none' ? 0 : fileCount })),
      trackedBytes: s.much === 'none' ? 0 : 10.75 * GB,
      domains: few([['chess_games', 'Chess games (PGN)'], ['chess_matches', 'Live chess matches'], ['videos', 'Generated videos'], ['enhanced_images', 'Enhanced images'], ['mesh_jobs', 'Mesh jobs'], ['lipsync_jobs', 'Lipsync jobs'], ['audio_jobs', 'Audio jobs'], ['cinema_projects', 'Cinema projects'], ['deepfake_jobs', 'Deepfake jobs'], ['chat_messages', 'Chat messages']].map(([id, label]) => ({ id, label, table: id, rows: rowsIn(id) }))),
      usage: { supported: true, startedAt: null, error: null, result: null },
    }),
    queues: (q) => {
      const all = few([['video_fast_queue', 3, 1], ['image_enhance_queue', 0, 1], ['mesh_queue', 1, 0], ['audio_queue', 0, 1], ['ml_queue', 0, 2], ['yt_queue', 12, 1], ['keep_alive', 0, 1], ['agent_runs', 0, 1], ['video_failed_queue', 2, 0], ['image_failed_queue', 0, 0]].map(([name, messageCount, consumerCount]) => ({ name, messageCount: s.purged.has(name) ? 0 : messageCount, consumerCount }))).filter((x) => x.name.includes(q.get('q') ?? '')).sort((a, b) => b.messageCount - a.messageCount), size = +q.get('pageSize') || 20, page = +q.get('page') || 1
      return { configured: true, total: all.length, page, pageSize: size, queues: all.slice((page - 1) * size, page * size), error: null }
    },
    workers: () => ({ workers: (s.much === 'none' ? [] : ROLES.slice(0, s.much === 'one' ? 1 : s.workers)).map(([role, id], i) => { const back = [3000, 9000, 4 * HOUR, 12 * DAY, 26_000, 210 * DAY][i], on = back < 30_000; return { id, role, lastSeenAt: i === 5 ? null : iso(back), status: on ? 'online' : 'stale', ...(i % 2 && { on }) } }) }),
    activity: (q) => { const days = +q.get('days') || 14; return { days, series: Object.entries(s.much === 'one' ? { jobs: 1 } : ACTIVITY).map(([table, most]) => { const r = dice(table.length * 97 + most); return { table, points: s.much === 'none' ? [] : Array.from({ length: days + 1 }, (_, i) => ({ day: dayOf(days - i), n: Math.round(r() * r() * most * 1.6) })).filter((p) => p.n) } }) } },
    'mesh-stats': () => {
      const r = dice(5), none = s.much === 'none', recent = few(Array.from({ length: 10 }, (_, i) => { const status = ['queued', 'processing', 'completed', 'completed', 'failed', 'completed', 'completed', 'completed', 'failed', 'completed'][i], done = status === 'completed'; return { jobId: `mesh_${hex(r, 16)}`, model: pick(r, ['trellis-v2', 'hunyuan3d', 'shap-e']), status, prompt: WORDS[i % WORDS.length], bytes: done ? Math.round((1 + r() * 8) * MB) : null, meshQuality: done ? 'high' : null, textureQuality: done ? 'medium' : null, polygonTarget: done ? 40000 : null, createdAt: iso(i * 5 * HOUR + 3 * MIN), completedAt: done ? iso(i * 5 * HOUR) : null } }))
      return none ? { byStatus: {}, byModel: {}, blob: { count: 0, totalBytes: 0, avgBytes: 0, maxBytes: 0 }, recent } : { byStatus: { completed: 81, failed: 12, processing: 1, queued: 2 }, byModel: { 'trellis-v2': 51, hunyuan3d: 24, trellis: 13, 'shap-e': 8 }, blob: { count: 88, totalBytes: 318 * MB, avgBytes: 3.6 * MB, maxBytes: 11.2 * MB }, recent }
    },
    'lab-copies': (q) => { const n = +q.get('weeks') || 12, monday = (b) => { const d = new Date(Date.now() - b * 7 * DAY); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10) }, weeks = Array.from({ length: n }, (_, i) => monday(n - 1 - i)), r = dice(n); return { weeks, rows: s.much === 'none' ? [] : weeks.flatMap((week) => ['marquee', 'magnetic-button', 'scroll-reveal'].flatMap((demo) => ['react', 'vue', 'html'].map((framework) => ({ week, demo, framework, count: Math.floor(r() * 9) })))).filter((x) => x.count) } },
    'cloudinary/usage': () => ({ plan: 'Free', lastUpdated: dayOf(0), objects: FOLDERS.video + FOLDERS.image + FOLDERS.raw - s.gone.size, bandwidth: { used: 3.1 * GB, limit: null }, storage: { used: 1.84 * GB, limit: null }, requests: 1204, resources: 122, derived: 61, transformations: 210, credits: { used: s.much === 'none' ? 0 : 5.21, limit: 25 }, ...(s.limits && { bandwidth: { used: 23.1 * GB, limit: 25 * GB }, storage: { used: 1.84 * GB, limit: 25 * GB } }), cached: true, cacheAgeSec: 32 }),
    'cloudinary/resources': (q) => { const all = files(q.get('type')).filter((f) => f.publicId.startsWith(q.get('prefix') || 'ai-videos')), from = +(q.get('next') || 0), max = +q.get('max') || 30; return { items: all.slice(from, from + max), nextCursor: from + max < all.length ? String(from + max) : null, prefix: q.get('prefix'), resourceType: q.get('type') } },
    'db/tables': () => ({ tables: few(TABLES).map((name) => ({ name, rowCount: rowsIn(name), columns: columnsOf(name) })) }),
  }
  const refuse = (message, status = 400, data = null) => ({ refuse: message, status, data })
  const answerSql = (sql) => {
    if (!/^\s*(select|with)\b/i.test(sql)) return refuse('Only SELECT (or WITH … SELECT) queries are allowed.', 400, { sql })
    if (/wrong/i.test(sql)) return refuse('SQL prepare failed: no such column: wrong')
    const rows = s.much === 'none' || /nothing/i.test(sql) ? [] : /group by/i.test(sql) ? [['local', 210, 4.1], ['worker', 122, 6.3], ['zsky', 80, 2.2]].map(([provider, n, seconds]) => ({ provider, n, seconds })) : rowsOf(/from (\w+)/i.exec(sql)?.[1] in T ? /from (\w+)/i.exec(sql)[1] : 'videos', { limit: 100, offset: 0 }, 412).rows
    return { rows, columns: rows[0] ? Object.keys(rows[0]) : ['provider', 'n'], rowCount: rows.length, durationMs: 12, sql }
  }
  const POST = {
    'disk-stats/measure': () => ({ supported: true, startedAt: null, result: null }),
    'queues/purge': ({ queue }) => { s.purged.add(queue); return { purged: 3, queue } },
    'cloudinary/delete': ({ publicIds }) => { publicIds.forEach((id) => s.gone.add(id)); return { deleted: Object.fromEntries(publicIds.map((id) => [id, 'deleted'])), notFound: [], partial: false } },
    'db/query': ({ sql }) => answerSql(sql),
    'db/ask': ({ question, table }) => {
      if (/weather/i.test(question)) return refuse(`No query for that in ${table}.`, 400, { generatedSql: '', explanation: 'This table knows nothing about the weather.' })
      if (/delete/i.test(question)) return refuse('Generated SQL was rejected: Disallowed keyword in SQL: DELETE.', 400, { generatedSql: `DELETE FROM ${table}`, explanation: 'This would remove rows, which can\'t be done here.', model: 'made-up' })
      const list = /list/i.test(question), sql = list ? `SELECT * FROM ${table} LIMIT 100` : `SELECT provider, COUNT(*) AS n, AVG(duration) AS seconds FROM ${table} GROUP BY provider`
      return { question, generatedSql: sql, explanation: list ? 'The newest rows.' : 'How many rows there are for each provider, and how long they are on average.', model: 'made-up', chart: list ? null : { type: /share/i.test(question) ? 'pie' : /line/i.test(question) ? 'line' : 'bar', xKey: 'provider', yKeys: /both/i.test(question) ? ['n', 'seconds'] : ['n'], title: 'Rows by provider' }, ...answerSql(sql) }
    },
  }
  const PICTURE = (i) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl(${(i * 47) % 360} 45% 32%)"/><stop offset="1" stop-color="hsl(${(i * 47 + 60) % 360} 55% 62%)"/></linearGradient></defs><path fill="url(#g)" d="M0 0h1280v720H0z"/><circle cx="${300 + ((i * 131) % 700)}" cy="260" r="110" fill="#fff" opacity=".5"/></svg>`

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x'), head = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Content-Type': 'application/json' }
    const say = (status, body) => res.writeHead(status, head).end(JSON.stringify(body)), good = (data) => say(200, { status: true, message: 'OK', data })
    if (req.method === 'OPTIONS') return res.writeHead(204, head).end()
    let text = ''; for await (const part of req) text += part
    const body = text ? JSON.parse(text) : {}
    if (url.pathname === '/__set') { if (body.fresh) { const was = s.asked; s = { ...fresh(), asked: body.keep ? was : [] } } Object.assign(s, body); return good({}) }
    if (url.pathname === '/__asked') return good(s.asked)
    if (url.pathname.startsWith('/picture/')) return res.writeHead(200, { ...head, 'Content-Type': 'image/svg+xml' }).end(PICTURE(parseInt(url.pathname.slice(9), 10)))
    if (url.pathname === '/api/auth/vault-login') return body.password === 'sesame' ? good({ token: s.key ?? 'stand-in' }) : say(401, { status: false, message: 'Wrong password' })
    if (s.key && url.pathname.startsWith('/api/') && url.pathname !== '/api/gpu-worker/status' && req.headers.authorization !== `Bearer ${s.key}`) { s.asked.push({ at: `refused ${req.method} ${url.pathname}`, body, time: Date.now() }); return say(401, { status: false, code: 'VAULT_REQUIRED', message: 'Vault auth required' }) }
    const what = url.pathname.replace('/api/admin/', '')
    if (!url.pathname.startsWith('/api/admin/')) return url.pathname.startsWith('/api/') ? good(url.pathname === '/api/gpu-worker/status' ? { online: false } : {}) : say(404, {})
    s.asked.push({ at: `${req.method} ${what}${url.search}`, body, time: Date.now() })
    if (s.silent.some((x) => what === x)) return undefined
    if (s.slow) await new Promise((r) => setTimeout(r, s.slow))
    if (s.fail.some((x) => what === x || x === '*' || (x.endsWith('*') && what.startsWith(x.slice(0, -1))))) return say(s.status, { status: false, message: s.says ?? 'database is locked' })
    const name = /^db\/tables\/(.+)$/.exec(what)?.[1], q = url.searchParams
    let out
    if (name) out = name in T ? rowsOf(name, { limit: +q.get('limit') || 50, offset: +q.get('offset') || 0, orderBy: q.get('orderBy'), order: q.get('order') }, rowsIn(name)) : refuse(`Unknown table: ${name}`, 404)
    else { const ask = (req.method === 'GET' ? GET[what] : POST[what]); out = ask ? ask(req.method === 'GET' ? q : body) : refuse('Nothing of this name', 404) }
    return out.refuse ? say(out.status ?? 400, { status: false, message: out.refuse, data: out.data ?? out.can ?? null }) : good(out)
  })
  await new Promise((r) => server.listen(port, r))
  return { stop: () => { server.closeAllConnections?.(); server.close() } }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const port = Number(process.argv[2] || 3301); await standIn(port); console.log(`http://localhost:${port} pretends to be the server`) }
