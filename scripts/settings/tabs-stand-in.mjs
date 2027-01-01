// A server that only pretends, for the tabs Agents, Keep-alive, Scoreboards, Rooms, Players, Games
// and APIs of Settings, and for the copied Lab code. It answers in the shape of the real one and with
// made-up numbers, which are the same on every start. test-settings-tabs.mjs tells it what to do:
//
//   POST /__set   { fresh: true, size: 'many' | 'one' | 'empty', bad: { rooms: 503, … }, … }
//                 bad: what part fails, and how. 0 cuts the line, 'text' answers with a web page
//   GET  /__asked every question so far
//
//   node scripts/settings/tabs-stand-in.mjs 3171     alone, for a look with npm run dev
import http from 'node:http'
import { pathToFileURL } from 'node:url'

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR, MB = 1024 ** 2, GB = 1024 ** 3
const ago = (ms) => new Date(Date.now() - ms).toISOString(), dayOf = (back) => ago(back * DAY).slice(0, 10)
/** Numbers that look thrown and are the same every time. */
const dice = (seed) => { let a = seed * 2654435761 >>> 0; return (to = 1) => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * to } }
const PEOPLE = ['Mira', 'Jonas the Patient', 'Aditi', 'Otto', 'Lena', 'Ravi', 'Noor', 'Theo', 'Ines', 'Karthik', 'Bea', 'Sam']

/* ── Rooms ── */
const GAMES = { 'glass-hockey': [2, { goals: 7 }], 'thin-floor': [4, { map: 'harbour', rounds: 3 }], 'ribbon-arena': [4, { minutes: 3 }], 'wet-paint': [4, { seconds: 120 }], chess: [2, { clock: '5+3' }], 'connect-four': [2, { clock: '2+3' }], 'marigold-mile': [4, {}] }
const IDS = Object.keys(GAMES)
function rooms(size) {
  const at = (i) => Date.now() - [4, 11, 26, 2, 48][i] * MIN
  const all = [
    { id: 'kzr4wd', game: 'glass-hockey', options: { goals: 7 }, status: 'playing', isOpen: true, seats: [{ name: 'Mira', bot: 0 }, { name: 'Jonas the Patient', bot: 0 }], people: 3, round: 1, startedAt: at(0), since: at(0) },
    { id: 'h7mpqx', game: 'thin-floor', options: { map: 'harbour', rounds: 3 }, status: 'result', isOpen: true, seats: [{ name: 'Aditi', bot: 0 }, { name: 'Computer 1', bot: 2 }, { name: 'Lena', bot: 0 }, null], people: 2, round: 2, startedAt: at(1), since: at(1) },
    { id: 'w3ntbj', game: 'chess', options: { clock: '5+3' }, status: 'gather', isOpen: false, seats: [{ name: 'Theo', bot: 0 }, null], people: 1, round: 0, startedAt: null, since: at(3) },
    { id: 'c9xvgf', game: 'ribbon-arena', options: { minutes: 3 }, status: 'countdown', isOpen: true, seats: [{ name: 'A very long name for one seat', bot: 0 }, { name: 'Noor', bot: 0 }, { name: 'Computer 2', bot: 1 }, { name: 'Ravi', bot: 0 }], people: 4, round: 1, startedAt: at(2), since: at(2) },
  ]
  return size === 'empty' ? [] : size === 'one' ? all.slice(0, 1) : all
}
function matches(n) {
  const r = dice(7)
  return Array.from({ length: n }, (_, i) => {
    const game = IDS[Math.floor(r(IDS.length))], [seats, options] = GAMES[game], startedAt = Date.now() - (i * 2.3 + r(2)) * HOUR, points = !['chess', 'connect-four'].includes(game)
    const names = [...PEOPLE].sort(() => r() - 0.5).slice(0, seats), draw = i % 11 === 5, old = i > 180
    const players = names.map((name, seat) => ({ seat, name: old ? 'Player' : seat && r() < 0.3 ? `Computer ${seat}` : name, bot: seat && r() < 0.3 ? 2 : 0, place: draw ? 1 : seat + 1, score: points ? Math.max(0, 9 - seat * 2) : 0 }))
    return { id: n - i, game, options, isOpen: r() < 0.7, startedAt, createdAt: new Date(startedAt + 4 * MIN).toISOString(), seconds: Math.round(40 + r(400)), seats, people: players.filter((p) => !p.bot).length, winner: draw ? null : 0, note: i % 9 === 4 ? 'The time ran out' : '', players }
  })
}
function roomDays(size, from, to) {
  const r = dice(3), days = [], hours = Array(24).fill(0), span = Math.round((Date.parse(to) - Date.parse(from)) / DAY) + 1
  if (size !== 'empty') for (let b = span - 1; b >= 0; b -= 1) for (const game of IDS) if (r() < (size === 'one' ? 0.02 : 0.5)) { const m = 1 + Math.floor(r(6)); days.push({ day: dayOf(b), game, matches: m, people: m * 2, seconds: m * 180 }); for (let i = 0; i < m; i += 1) hours[Math.floor(8 + r(8) + r(6)) % 24] += 1 }
  const hard = size === 'empty' ? [] : Array.from({ length: size === 'one' ? 1 : 26 }, (_, i) => ({ hour: `${ago(i * 19 * HOUR).slice(0, 13)}:00:00.000Z`, live: 1 + Math.floor(r(9)), people: 2 + Math.floor(r(24)), load: 0.03 + r(0.2), late99: 0.2 + r(4), longest: 4 + r(20), rate: 128, memory: (90 + r(60)) * MB }))
  return { days, hours, hard }
}

/* ── Scoreboards ── */
const BOARDS = [
  ['tetris', ['Easy', 'Medium', 'Hard'], [''], 'points', 48200], ['twenty48', ['Medium', 'Hard'], [''], 'points', 22140], ['subway-runner', ['Easy', 'Medium', 'Hard'], [''], 'points', 9120], ['temple-runner', ['Medium'], [''], 'points', 7410],
  ['golf', ['Medium', 'Hard'], [''], 'strokes', 31], ['sokoban', [''], ['1', '2', '3', '7', '12'], 'moves', 44], ['rush-hour', [''], ['1', '4', '18'], 'moves', 12], ['minesweeper', ['Easy', 'Medium', 'Hard'], [''], 'time', 41200],
  ['sudoku', ['Easy', 'Medium'], [''], 'time', 312000], ['reaction', [''], ['single', 'stroop'], 'time', 213], ['icy-tower', ['Hard'], [''], 'points', 311], ['galaga', ['Easy', 'Medium'], [''], 'points', 30450], ['rhythm-tap', ['Medium'], ['1'], 'points', 88120],
]
const FIGURES = ['marta', 'kwame', 'ines', 'lin', 'teo']
const idle = ['flappy', 'doodle-jump', 'space-invaders', 'asteroids', 'centipede', 'tempest', 'defender', 'missile-command', 'breakout', 'pinball', 'pacman', 'frogger', 'bullet-hell', 'tower-defense', 'whack', 'simon', 'rope-cutter', 'angry-slings', 'lights-out', 'slitherlink', 'nurikabe', 'masyu', 'hitori', 'nonogram', 'kakuro', 'bridges-hashi', 'mini-rts']
function scores(size) {
  const r = dice(11), lines = []
  if (size === 'empty') return lines
  for (const [game, difficulties, levels, kind, top] of BOARDS) for (const difficulty of difficulties) for (const level of levels) {
    const n = size === 'one' ? (game === 'tetris' && difficulty === 'Easy' ? 1 : 0) : game === 'tetris' && difficulty === 'Medium' ? 130 : 1 + Math.floor(r(14))
    for (let i = 0; i < n; i += 1) {
      const best = kind === 'points' ? Math.round(top * (1 - i * 0.006 - r(0.005))) : Math.round(top * (1 + i * 0.05 + r(0.04))), at = ago(r(40) * DAY)
      lines.push({ id: lines.length + 1, game, difficulty, level, kind, figure: FIGURES[Math.floor(r(FIGURES.length))], number: 100 + Math.floor(r(900)), best, bestSeconds: Math.round(60 + r(500)), bestAt: at, week: Date.now() - Date.parse(at) < 7 * DAY ? ago(0).slice(0, 10) : null, weekBest: null, updatedAt: at })
    }
  }
  return lines
}
const better = (a, b) => (a.kind === 'points' ? b.best - a.best : a.best - b.best)

/* ── Players and games ── */
const players = (size) => { const r = dice(5); return Array.from({ length: { empty: 0, one: 1 }[size] ?? 130 }, (_, i) => ({ no: 1000 - i, id: `${PEOPLE[i % 12].toLowerCase().replace(/\W+/g, '-')}-${i + 1}`, name: PEOPLE[i % 12], figure: i % 3 ? FIGURES[i % 5] : '', createdAt: ago((i * 0.6 + r()) * DAY), seenAt: ago(r(i * 0.5 + 0.2) * DAY), games: Math.floor(r(14)), results: Math.floor(r(40)), bytes: Math.round(r(90_000)), seconds: i % 7 === 3 ? 0 : Math.round(r(90_000)) })) }
const COUNTED = ['tetris', 'chess', 'subway-runner', 'flappy', 'play-glass-hockey', 'twenty48', 'runner', 'sudoku', 'play-chess', 'pacman', 'galaga', 'golf']
function playCounts(size, span) {
  const r = dice(span), many = size === 'many' ? COUNTED : size === 'one' ? COUNTED.slice(0, 1) : []
  const games = many.map((game, i) => ({ game, likes: Math.round(r(60)), plays: Math.round(900 / (i + 1)), seconds: Math.round(200_000 / (i + 1)), playsWindow: Math.round((span * 9) / (i + 1)), secondsWindow: Math.round((span * 2400) / (i + 1)), likesWindow: Math.round(r(span / 4)) }))
  const days = Array.from({ length: span }, (_, i) => ({ day: dayOf(span - 1 - i), plays: many.length ? Math.round(6 + r(26)) : 0, seconds: many.length ? Math.round(2000 + r(9000)) : 0, likes: many.length ? Math.round(r(3)) : 0 }))
  const all = (key) => games.reduce((n, g) => n + g[key], 0)
  return { games, days, totals: Object.fromEntries(['likes', 'plays', 'seconds', 'playsWindow', 'secondsWindow', 'likesWindow'].map((k) => [k, all(k)])) }
}

/* ── Copied Lab code ── */
const DEMOS = ['CardPile', 'GooeyText', 'SpringPanel', 'MagneticButton', 'DiscoBall', 'PaperPlane', 'InkTrail'], FRAMEWORKS = ['react', 'next', 'vue', 'svelte', 'html', 'angular']
function copies(size, weeks) {
  const r = dice(21), monday = new Date(); monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7))
  const list = Array.from({ length: weeks }, (_, i) => new Date(monday - (weeks - 1 - i) * 7 * DAY).toISOString().slice(0, 10)), rows = []
  if (size === 'one') rows.push({ week: list.at(-1), demo: 'CardPile', framework: 'react', count: 1 })
  if (size === 'many') for (const week of list) for (const demo of DEMOS) for (const framework of FRAMEWORKS) if (r() < 0.24) rows.push({ week, demo, framework, count: 1 + Math.floor(r(5)) })
  return { weeks: list, rows }
}

/* ── Signs of life, and the maps of the cities ── */
const STATES = { 'Andhra Pradesh': 'Anantapur Guntur Kakinada Kurnool Nellore Rajahmundry Tirupati Vijayawada Visakhapatnam', Assam: 'Dibrugarh Guwahati Jorhat Silchar Tezpur', Bihar: 'Bhagalpur Darbhanga Gaya Muzaffarpur Patna', Gujarat: 'Ahmedabad Bhavnagar Jamnagar Rajkot Surat Vadodara', Karnataka: 'Ballari Belagavi Bengaluru Davanagere Hubballi Mangaluru Mysuru', Kerala: 'Kannur Kochi Kollam Kozhikode Thiruvananthapuram Thrissur', 'Madhya Pradesh': 'Bhopal Gwalior Indore Jabalpur Ujjain', Maharashtra: 'Aurangabad Kolhapur Mumbai Nagpur Nashik Pune Solapur', Odisha: 'Bhubaneswar Cuttack Rourkela', Punjab: 'Amritsar Jalandhar Ludhiana Patiala', Rajasthan: 'Ajmer Bikaner Jaipur Jodhpur Kota Udaipur', 'Tamil Nadu': 'Chennai Coimbatore Madurai Salem Tiruchirappalli Vellore', Telangana: 'Hyderabad Karimnagar Nizamabad Warangal', 'Uttar Pradesh': 'Agra Aligarh Bareilly Ghaziabad Gorakhpur Kanpur Lucknow Meerut Noida Prayagraj Varanasi', 'West Bengal': 'Asansol Durgapur Howrah Kolkata Siliguri' }
function cities(size) {
  const r = dice(9), all = Object.entries(STATES).flatMap(([state, names]) => names.split(' ').map((name) => ({ name, state })))
  return (size === 'one' ? all.slice(0, 1) : size === 'empty' ? [] : all).map(({ name, state }, i) => {
    const there = i % 13 !== 6, nodes = there ? Math.round(2000 + r(60_000)) : null
    return { slug: name.toLowerCase(), name, state, bbox: '12.8,77.4,13.1,77.8', center: { lat: 12.9, lng: 77.6 }, node_count: nodes, edge_count: there ? Math.round(nodes * 2.3) : null, fetched_at: there ? Date.now() - (i % 9 === 2 ? 41 : 2) * DAY - r(DAY) : null, kb: there ? Math.round(nodes / 14) : 0, cached: there }
  })
}
const probes = (ok) => [{ path: '/api/health', status: 200, ok: true, durationMs: 6 }, ok ? { path: '/api/stats', status: 200, ok: true, durationMs: 21 } : { path: '/api/stats', status: 0, ok: false, durationMs: 8000, error: 'The operation was aborted due to timeout' }]
const aliveRun = (i, reason = 'cron', back = i * DAY + 3 * HOUR) => ({ requestId: `ka-${(1e8 - i * 7919).toString(36)}`, reason, triggeredAt: ago(back + 300), startedAt: ago(back + 180), finishedAt: ago(back), probes: probes(i !== 4), ok: i !== 4 })

/* ── What the System Oracle knows ── */
const TABLES = 'play_matches player_accounts player_results player_saves api_metrics chess_matches city_graphs swarm_chats swarm_messages ml_runs ml_models toolbox_jobs editor_projects yt_jobs keep_alive_runs lab_copies play_counts scoreboard_lines sentinel_events vault_logins'.split(' ')
const QUEUES = ['ai_video', 'image_enhance', 'keep_alive', 'ml_train', 'toolbox_video', 'yt_download', 'editor_export', 'ai_video.dead']
const CRONS = [['chess_matches_sweeper', '0 0 * * *'], ['city_graphs_monthly', '15 3 1 * *'], ['database_copy', '5 4 * * *'], ['editor_sweeper', '40 * * * *'], ['keep_alive', '0 0 * * *'], ['launches_refresh', '*/5 * * * *'], ['ml_sweeper', '35 * * * *'], ['old_jobs_sweeper', '20 * * * *'], ['sentinel_sweeper', '15 * * * *'], ['toolbox_sweeper', '50 * * * *'], ['yt_jobs_sweeper', '30 4 * * *']]
function context(size) {
  const r = dice(2), few = (list) => (size === 'empty' ? [] : size === 'one' ? list.slice(0, 1) : list), all = (key, list, more) => ({ [key]: few(list), count: few(list).length, ...more })
  const c = {
    assembledAt: ago(0), process: { pid: 4121, uptimeSeconds: 187_431, nodeVersion: 'v20.19.0', memRssBytes: 214 * MB, memHeapUsedBytes: 96 * MB },
    hostSystem: { platform: 'linux', arch: 'arm64', cpuCount: 2, loadAvg: [0.34, 0.41, 0.38], totalMemBytes: 11.66 * GB, freeMemBytes: 7.9 * GB, osUptimeSec: 2_431_000 },
    tables: all('tables', TABLES.map((name, i) => ({ name, rowCount: Math.round(r(i % 4 ? 9000 : 240_000)), columnCount: 4 + Math.floor(r(14)), lastActivity: i % 6 === 5 ? null : ago(r(9) * DAY) })), { error: null }),
    queues: all('queues', QUEUES.map((name, i) => ({ name, messageCount: [0, 3, 0, 0, 1, 0, 0, 14][i], consumerCount: i === 7 ? 0 : 1 + (i % 2), state: 'running' })), { configured: true, error: null }),
    pm2Processes: all('processes', ['sid-be', 'sid-be-consumer', 'sid-be-editor', 'face-service'].map((name, i) => ({ name, pid: 4121 + i * 37, status: i === 3 ? 'stopped' : 'online', restartCount: [41, 38, 12, 3][i], uptimeMs: i === 3 ? 0 : 187_431_000 + i * HOUR, memBytes: [214, 131, 88, 0][i] * MB, cpuPercent: [2, 0.5, 0, 0][i] })), { error: null }),
    crons: all('jobs', CRONS.map(([name, schedule]) => ({ name, schedule, timezone: 'Asia/Kolkata', file: `${name}.js` }))),
    groqModels: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'], assembleMs: 38,
  }
  return { context: c, contextSize: JSON.stringify(c).length }
}
const ANSWER = `The server is **well**. Three of four processes run, and the memory is two thirds free.

| Process | Status | Memory | Restarts |
|---|---|---:|---:|
| \`sid-be\` | online | 214 MB | 41 |
| \`sid-be-consumer\` | online | 131 MB | 38 |
| \`sid-be-editor\` | online | 88 MB | 12 |
| \`face-service\` | stopped | 0 MB | 3 |

What I would look at:

1. \`face-service\` has been stopped since this morning.
2. The queue \`ai_video.dead\` holds **14 messages** that nobody reads.

\`\`\`sql
SELECT name, COUNT(*) AS messages
FROM queue_log
WHERE queue = 'ai_video.dead'
GROUP BY name;
\`\`\`

> The numbers are from the moment you asked.`

/* ── The guide ── */
const SECTIONS = [['people', 'With other people', 'The games of /play, where several people are in one room.'], ['games', 'Chess, scoreboards and accounts', 'The chess page with its engine, the lists of best scores, and the accounts of players.'], ['chat', 'Agent chat', 'The chat with the lead agent and its specialists.'], ['world', 'Space and the world', 'What the Science and Explore pages show.'], ['site', 'The site itself', 'Signs of life and the login of the vault.'], ['owner', 'Settings', 'Everything behind Settings, only for the owner.']]
const ENTRIES = [
  ['people', 'GET', '/api/rooms/ticket', 'Gives a page the ticket it needs to connect to the rooms.', ['/play'], 'everyone', 240], ['people', 'SOCKET', '/ws/rooms', 'The open line of a player, which carries the lobby, the rooms and the whole match.', ['/play', '/play/:code'], 'player', 90],
  ['games', 'GET', '/api/scoreboards/:game', 'The best scores of one game.', ['/codex/:slug'], 'everyone', 610], ['games', 'POST', '/api/scoreboards/:game', 'Puts a score on the list.', ['/codex/:slug'], 'everyone', 122], ['games', 'POST', '/api/chess/move', 'The engine answers a move.', ['/chess'], 'everyone', 318], ['games', 'GET', '/api/player/me', 'The card of the player who is logged in.', ['/player'], 'player', 201],
  ['chat', 'POST', '/api/swarm/messages', 'Sends a message to the lead agent.', ['/ai/chat'], 'everyone', 44], ['chat', 'GET', '/api/swarm/runs/:id/events', 'What the agents do, as it happens.', ['/ai/chat'], 'everyone', 44],
  ['world', 'GET', '/api/nasa/apod', 'The picture of the day.', ['/science/apod'], 'everyone', 72], ['world', 'GET', '/api/proxy/launches', 'The next launches.', ['/explore/launches'], 'everyone', 65], ['world', 'GET', '/api/proxy/countries', 'All countries with their figures.', ['/explore/countries'], 'everyone', 0],
  ['site', 'GET', '/api/health', 'Says that the server lives.', [], 'everyone', 1440], ['site', 'POST', '/api/auth/vault-login', 'Opens the vault.', ['/settings'], 'everyone', 2],
  ['owner', 'GET', '/api/admin/rooms', 'The rooms that are open now.', ['/settings?tab=rooms'], 'vault', 312], ['owner', 'GET', '/api/admin/players', 'The list of the accounts.', ['/settings?tab=players'], 'vault', 12], ['owner', 'DELETE', '/api/admin/players/:no', 'Deletes an account with everything in it.', ['/settings?tab=players'], 'vault', 0],
]
const guide = () => ({ sections: SECTIONS.map(([id, title, about], i) => ({ id, title, about, order: i + 1 })), flow: [['ticket', 'A ticket', 60, 'seconds it is good for', 'Before a page connects, it asks the server for a ticket.'], ['line', 'An open line', 400, 'lines at once, at most', 'With the ticket the page opens one line to the server.'], ['input', 'What the player does', 64, 'times a second, at most', 'The page sends only what the player does.'], ['steps', 'The server plays the match', 128, 'steps a second', 'The server works out the match by itself.'], ['pictures', 'Pictures back to each player', 64, 'pictures a second, at most', 'Each player gets the state of the match and draws it.']].map(([id, title, n, unit, text]) => ({ id, title, number: n, unit, text })), entries: ENTRIES.map(([section, method, endpoint, what, page, who]) => ({ section, method, endpoint, what, page, who, limit: '60 a minute for one address', service: '', params: [] })) })
function live(size) {
  const r = dice(33), some = size === 'empty' ? [] : ENTRIES, now = Math.floor(Date.now() / MIN) * MIN, line = (n) => Array.from({ length: 60 }, () => Math.round(r((n / 1440) * 120)))
  const endpoints = some.filter((e) => e[6]).map(([, method, endpoint, , , , n]) => { const minutes = line(n); return { endpoint, method, calls1: minutes[59], calls5: minutes.slice(-5).reduce((a, b) => a + b, 0), calls60: minutes.reduce((a, b) => a + b, 0), errors60: n > 300 ? 3 : 0, avgMs: method === 'SOCKET' ? null : 12 + r(200), maxMs: method === 'SOCKET' ? null : 300 + r(900), minutes } }).sort((a, b) => b.calls60 - a.calls60)
  const minutes = Array.from({ length: 60 }, (_, i) => ({ at: now - (59 - i) * MIN, calls: endpoints.filter((e) => !e.endpoint.startsWith('/api/admin')).reduce((n, e) => n + e.minutes[i], 0), errors: i % 17 === 4 && endpoints.length ? 1 : 0 }))
  return { since: ago(2 * DAY), now: Date.now(), minutes, sections: SECTIONS.map(([id]) => ({ id, calls1: 1, calls5: 5, calls60: 60, errors60: 0 })), endpoints, rooms: { rooms: 4, players: 9, live: 2, connections: 11, rate: 128, load: 0.11, late99: 1.2, ticks: 128 } }
}
function usage(size, hours) {
  const r = dice(hours), some = size === 'empty' ? [] : ENTRIES, at = Array.from({ length: hours }, (_, i) => ago((hours - 1 - i) * HOUR))
  return { window_hours: hours, totals: {}, hours: at, buckets: [], endpoints: some.filter((e) => e[6]).map(([, , endpoint, , , , n]) => ({ endpoint, category: 'x', calls_24h: n * (hours / 24), errors_24h: n > 300 ? 9 : 0, avg_latency_ms: 20 + r(200), max_latency_ms: 400 + r(900), cache_hit_rate: endpoint.includes('proxy') ? 0.72 : 0, hourly: { calls: at.map(() => Math.round(r(n / 12))) } })) }
}

/* ── The server ── */
export async function standIn(port) {
  let s
  const fresh = () => ({ size: 'many', bad: {}, slow: 0, speed: 1, answer: 'sse', alive: null, sweep: null, rooms: null, matches: null, scores: null, players: null, asked: [] })
  const setUp = (more = {}) => {
    s = { ...fresh(), ...more }
    s.rooms = rooms(s.size); s.matches = matches({ empty: 0, one: 1 }[s.size] ?? 190); s.scores = scores(s.size); s.players = players(s.size); s.cities = cities(s.size)
    s.alive = Array.from({ length: { empty: 0, one: 1 }[s.size] ?? 20 }, (_, i) => aliveRun(i, i % 5 === 2 ? 'manual' : 'cron')); s.consumer = more.consumer ?? true
    s.sweep = { running: false, total: s.cities.length }
  }
  setUp()
  const sockets = new Set()

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x'), path = url.pathname, at = `${req.method} ${path}`, ask = Object.fromEntries(url.searchParams)
    const open = { 'Access-Control-Allow-Origin': req.headers.origin ?? '*', Vary: 'Origin' }
    const say = (status, body) => { res.writeHead(status, { ...open, 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) }
    const good = (data, status = 200) => say(status, { status: true, message: 'OK', data }), bad = (status, message, code) => say(status, { status: false, message, code, data: null })
    if (req.method === 'OPTIONS') { res.writeHead(204, { ...open, 'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] ?? '' }); return res.end() }
    let text = ''; for await (const part of req) text += part
    const body = text ? JSON.parse(text) : {}
    if (at === 'POST /__set') { if (body.fresh) setUp(body); else Object.assign(s, body); return good(true) }
    if (at === 'GET /__asked') return good(s.asked)
    s.asked.push({ at, ask, body: text ? body : undefined })
    if (at === 'GET /api/city-graphs') { if (part('cities')) return; return good({ items: s.cities, total: s.cities.length, state: null }) }
    if (!path.startsWith('/api/admin') && !path.startsWith('/api/agents/system') && path !== '/api/auth/vault-status') return bad(404, 'Not found')
    if (req.headers.authorization !== 'Bearer stand-in') return bad(401, 'Vault login required', 'VAULT_REQUIRED')
    if (path === '/api/auth/vault-status') return good({ ok: true })
    if (s.slow) await new Promise((go) => setTimeout(go, s.slow))

    /** This part is told to fail: it has answered already. */
    function part(name) {
      const how = s.bad[name]
      if (how === undefined) return false
      if (how === 0) req.socket.destroy(); else if (how === 'text') { res.writeHead(200, { ...open, 'Content-Type': 'text/html' }); res.end('<!doctype html><title>A page</title>') } else bad(how, how === 503 ? 'This part is switched off.' : 'database is locked')
      return true
    }
    const tail = (of) => (path.startsWith(of) ? path.slice(of.length) : null)
    let rest

    /* Agents */
    if (path === '/api/agents/system/context') { if (part('context')) return; return say(200, context(s.size)) }
    if (path === '/api/agents/system/stream') {
      if (part('stream')) return
      if (s.answer === 'json') return say(200, { reply: 'One answer in one piece.', summary: { model: body.model, tokensUsed: 12, tables: 20, queues: 8, crons: 11 } })
      if (s.answer === 'off') return say(503, { error: 'Groq API key not configured' })
      res.writeHead(200, { ...open, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform' })
      const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`), pause = (ms) => new Promise((go) => setTimeout(go, ms / s.speed))
      let gone = false; res.on('close', () => { gone = true })
      send('meta', { requestId: 'r1', model: body.model, contextSize: 18_000, assembledAt: ago(0) })
      await pause(s.answer === 'wait' ? 4000 : 500)
      for (const word of (s.text ?? ANSWER).match(/[\s\S]{1,14}/g)) { if (gone) return; send('token', { text: word }); await pause(18); if (s.answer === 'breaks' && word.includes('two')) { send('error', { message: 'The model is busy. Try again in a minute.' }); return res.end() } }
      send('context-summary', { tables: 20, routes: 140, queues: 8, crons: 11, tokensUsed: 2431, assembledAt: ago(0), contextSize: 18_000, model: body.model })
      send('done', {}); return res.end()
    }

    /* Signs of life, and the sweep of the cities */
    if (path === '/api/admin/keep-alive/status') { if (part('alive')) return; return say(200, { consumerStarted: s.consumer, subscriberCount: s.consumer ? 1 : 0, lastError: s.consumer ? null : 'connect ECONNREFUSED 127.0.0.1:5672', historyCount: s.alive.length, history: s.alive }) }
    if (path === '/api/admin/keep-alive/trigger') {
      if (part('fire')) return
      if (!s.consumer) return say(503, { published: false, error: 'RabbitMQ is not connected' })
      const run = aliveRun(s.asked.length + 50, 'manual', 0); run.ok = true; run.probes = probes(true); setTimeout(() => { Object.assign(run, { triggeredAt: ago(300), startedAt: ago(180), finishedAt: ago(0) }); s.alive = [run, ...s.alive].slice(0, 20) }, 700)
      return say(202, { requestId: run.requestId, published: true, hint: 'the consumer picks it up' })
    }
    if (path === '/api/admin/city-graphs/cron/status') { if (part('sweep')) return; return say(200, s.sweep) }
    if (path === '/api/admin/city-graphs/cron/trigger') {
      if (s.sweep.running) return say(409, { ...s.sweep, error: 'already running' })
      const run = { running: true, total: s.cities.length, trigger: 'manual', startedAt: Date.now(), ok: [], failed: [] }, mine = (s.sweep = run)
      const step = () => { if (s.sweep !== mine) return; const c = s.cities[run.ok.length + run.failed.length]; if (!c) { run.running = false; run.finishedAt = Date.now(); return } if (c.slug === 'gaya') run.failed.push({ slug: c.slug, error: 'Overpass: 504 Gateway Timeout' }); else { run.ok.push(c.slug); Object.assign(c, { fetched_at: Date.now(), cached: true, node_count: c.node_count ?? 9100, edge_count: c.edge_count ?? 20_400, kb: c.kb || 640 }) } setTimeout(step, 400 / s.speed) }
      setTimeout(step, 400 / s.speed)
      return say(202, run)
    }

    /* Rooms */
    if ((rest = tail('/api/admin/rooms')) !== null) {
      if (rest === '' && req.method === 'GET') { if (part('rooms')) return; return good({ on: !s.off, connections: s.rooms.reduce((n, r) => n + r.people, 0) + 2, addresses: !s.unknown, memory: 118 * MB, tick: { late50: 0.1, late99: s.size === 'empty' ? null : 1.4, longest: 9, load: 0.07, rate: 128 }, limits: { live: 16, people: 100 }, rooms: s.rooms }) }
      if (rest === '/days') { if (part('days')) return; return good(roomDays(s.size, ask.from, ask.to)) }
      if (rest === '/matches' || rest === '/matches/search') {
        if (part('matches')) return
        const w = { ...ask, ...body }, q = w.q?.toLowerCase(), list = s.matches.filter((m) => (!w.game || m.game === w.game) && (!w.day || m.createdAt.startsWith(w.day)) && (!q || m.players.some((p) => !p.bot && p.name.toLowerCase().startsWith(q)))), from = Number(w.offset) || 0
        return good({ matches: list.slice(from, from + 50), more: list.length > from + 50 })
      }
      if (rest === '/names') { if (part('names')) return; let removed = 0; for (const m of s.matches) for (const p of m.players) if (p.name.toLowerCase() === body.name.toLowerCase()) { p.name = 'Player'; removed += 1 } return good({ removed }) }
      if (req.method === 'DELETE') { if (part('end')) return; const id = rest.slice(1), there = s.rooms.some((r) => r.id === id); s.rooms = s.rooms.filter((r) => r.id !== id); return there ? good({ id }) : bad(404, 'This room is not there any more.') }
    }

    /* Scoreboards */
    if ((rest = tail('/api/admin/scoreboards')) !== null) {
      if (rest === '') {
        if (part('boards')) return
        const lists = new Map()
        for (const l of s.scores) { const key = [l.game, l.difficulty, l.level].join('|'), was = lists.get(key) ?? { game: l.game, difficulty: l.difficulty, level: l.level, kind: l.kind, lines: 0, thisWeek: 0, best: l }; was.lines += 1; if (l.week) was.thisWeek += 1; if (better(l, was.best) < 0) was.best = l; lists.set(key, was) }
        return good({ week: dayOf(3), games: [...BOARDS.map(([g]) => g), ...idle], lists: [...lists.values()] })
      }
      if (rest === '/lines') {
        if (part('lines')) return
        const one = ask.difficulty !== undefined || ask.level !== undefined, list = s.scores.filter((l) => (!ask.game || l.game === ask.game) && (!one || (l.difficulty === (ask.difficulty ?? '') && l.level === (ask.level ?? '')))).sort(one ? better : (a, b) => b.updatedAt.localeCompare(a.updatedAt)), from = Number(ask.offset) || 0
        return good({ more: list.length > from + 50, lines: list.slice(from, from + 50) })
      }
      if (req.method === 'DELETE') { if (part('line')) return; const id = Number(rest.split('/').at(-1)), there = s.scores.some((l) => l.id === id); s.scores = s.scores.filter((l) => l.id !== id); return there ? good({ id }) : bad(404, 'This line is not there any more.') }
    }

    /* Players, games, copied code */
    if ((rest = tail('/api/admin/players')) !== null) {
      if (rest === '/summary') { if (part('players')) return; const r = dice(6), days = Array.from({ length: 90 }, (_, i) => ({ day: dayOf(89 - i), joined: s.size === 'many' ? Math.floor(r(4)) : s.size === 'one' && i === 80 ? 1 : 0 })); return good({ accounts: s.players.length, new7: days.slice(-7).reduce((n, d) => n + d.joined, 0), seen7: Math.min(s.players.length, 31), saves: { bytes: s.players.reduce((n, p) => n + p.bytes, 0), ceiling: 50 * MB }, days }) }
      if (rest === '' || rest === '/search') {
        const w = { sort: 'new', ...ask, ...body }, q = w.q?.toLowerCase(), by = { new: 'no', seen: 'seenAt', time: 'seconds' }[w.sort], list = s.players.filter((p) => !q || p.id.startsWith(q) || p.name.toLowerCase().startsWith(q)).sort((a, b) => (b[by] > a[by] ? 1 : -1)), from = Number(w.after) || 0
        return good({ players: list.slice(from, from + 50), next: list.length > from + 50 ? String(from + 50) : null, total: list.length })
      }
      const no = Number(rest.slice(1)), p = s.players.find((x) => x.no === no)
      if (!p) return bad(404, 'There is no such account.')
      if (req.method === 'DELETE') { s.players = s.players.filter((x) => x !== p); return good({ no }) }
      const results = s.scores.filter((l) => l.id % 9 === no % 9).slice(0, 24).map((l) => ({ game: l.game, difficulty: l.difficulty, level: l.level, kind: l.kind, best: l.best, seconds: l.bestSeconds, plays: 1 + (l.id % 20), bestAt: l.bestAt }))
      return good({ player: { ...p, sessions: no % 3 }, results, saves: ['codex.tetris.best', 'codex.sokoban.level', 'algorithms.solved', 'chess.games'].map((key, i) => ({ key, bytes: 900 * (i + 1), updatedAt: ago(i * 3 * DAY) })) })
    }
    if ((rest = tail('/api/admin/play-counts')) !== null) {
      if (part('games')) return
      const span = Number(ask.days) || 30, all = playCounts(s.size, span)
      if (!rest) return good(all)
      return good({ game: decodeURIComponent(rest.slice(1)), days: all.days.map((d) => ({ ...d, plays: Math.round(d.plays / 4), seconds: Math.round(d.seconds / 4) })) })
    }
    if (path === '/api/admin/lab-copies') { if (part('copies')) return; return good(copies(s.size, Number(ask.weeks) || 12)) }

    /* The guide */
    if (path === '/api/admin/api-guide') { if (part('guide')) return; return good(guide()) }
    if (path === '/api/admin/api-live') { if (part('live')) return; return good(live(s.size)) }
    if (path === '/api/admin/api-usage') { if (part('usage')) return; return good(usage(s.size, Number(ask.hours) || 24)) }
    return bad(404, 'Not found')
  })
  server.on('connection', (c) => { sockets.add(c); c.on('close', () => sockets.delete(c)) })
  await new Promise((go, no) => { server.once('error', no); server.listen(port, '127.0.0.1', go) })
  return { stop: () => { for (const c of sockets) c.destroy(); server.close() } }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const port = Number(process.argv[2] || 3171); await standIn(port); console.log(`The stand-in answers on http://localhost:${port}`) }
