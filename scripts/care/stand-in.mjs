// A server that only pretends, for Settings → Storage and Settings → Server. It answers by
// the same interface as the real one and touches nothing: its disk, its processes and its
// home folder are made up. Its jobs are slow, can fail, and a deploy or a restart really
// takes it off the net for a while.
//
//   node scripts/care/stand-in.mjs 3171             the password is "test"
//   import { standIn } from './care/stand-in.mjs'   for scripts/test-care-browser.mjs
//
// POST /__set { ... } changes how things are, for what a test wants to see:
//   speed 20         jobs run that many times faster       away 20000   ms off the net
//   old, notLinux, noRoot, measured, behind, playing, fail: 'clean' | 'deploy' | 'restart',
//   dies (the job ends without an end), lose (the answer to a new job never arrives), deaf 9 (that many orders get no answer
//   and begin nothing), lateNo 4000 (a closed vault is said only after so long), nameless (its version isn't known), hidden (it has looked at what the measurement can't see), github (a deploy of GitHub is at work), full (too many are listening), left 1900000000 (so many bytes are free), cut (the next look at the home folder ends as a 504), fails (it ends as a failure with status 200), slowly 20000 (so long it looks before it says how things are or what lies in the home folder),
//   stopped 'sid-be-editor' (its owner has stopped it, so a restart of everything leaves it alone),
//   live (it also knows what is at work and two kinds of restart), calm (nothing is at work), hold 4000 (so long the last thing takes to finish),
//   pc: 'on' | 'manual' | 'starter' | 'off' | 'never' (stand-in-work.mjs), and with POST /__logs { ... } what its logs do (stand-in-logs.mjs),
//   logs, whole: a server that can show them, and can end and start the script as a whole. Without these two it is an older one
//   room: 'small' | 'none' | 'half' | … | null      how the code runner stands (stand-in-room.mjs), null: an older server that doesn't know it
//   script: { state, since, starter }   how the script stands there, null: an older one     windows: its starter is set up     keyOver: the second key is no longer good
//   advice and what belongs to it: stand-in-advice.mjs
import http from 'node:http'
import { pathToFileURL } from 'node:url'
import { advised, advisedHome, emptying, heldTrash, MORE, moreDisk, noted, oddOrder, USED_SINCE } from './stand-in-advice.mjs'
import { freshScript, scriptWork, standInLogs } from './stand-in-logs.mjs'
import { isOrder, judgeState, roomAnswer, roomEnd, roomSteps } from './stand-in-room.mjs'
import { freshPc, freshWork, pcTitle, pcWork, restartWork } from './stand-in-work.mjs'

const MB = 1024 ** 2, GB = 1024 ** 3, said = (n) => (n < 1000 * MB ? `${Math.round(n / MB)} MB` : `${(n / GB).toFixed(1)} GB`), ago = (min) => new Date(Date.now() - min * 60_000).toISOString(), iso = () => new Date().toISOString()
/** Is it this job that lets no other one begin? From its line 'after' on it only listens. */
const holds = (j) => !j.end && j.kind !== 'pc' && !j.lines?.some((l) => l.step === 'after')
const GITHUB = { id: null, kind: 'deploy', ids: [], startedAt: null, endedAt: null, end: null, freedBytes: null, code: null, say: 'GitHub is bringing a new version to the server right now.' }
const HIDDEN = { folders: [{ path: '/var/lib/docker', sizeBytes: 3.1 * GB }, { path: '/root', sizeBytes: null }], held: [{ program: 'node', sizeBytes: 320 * MB }], docker: { sizeBytes: 3 * GB, unusedBytes: 1.2 * GB } }
const TIGHT = 'The disk is full, and PM2 may stop when its logs are emptied on a full disk. Clean something else first, then these can go.'
const COMMIT = { now: { id: 'f10f20513c9a77b2e6d4411a0c1e5b7d9f3a2c84', title: 'Machine learning: a run says whether its time or its memory ended it early', at: ago(300) }, next: { id: '5a91cd07be24f8813d6f0e92ab47c35d10e8f6b9', title: 'Settings: the server can be cleaned, deployed and restarted from there', at: ago(12) } }

function fresh() {
  return {
    set: { speed: 1, away: 20_000, old: false, notLinux: false, noRoot: false, measured: true, behind: 3, playing: 2, fail: null, dies: false, lose: false, deaf: 0, github: false, full: false, live: false, hold: 4000, pc: null },
    work: freshWork(), pc: null, room: { kind: 'small', state: judgeState('small') },
    disk: {
      pip: 3.7 * GB, npm: 0.46 * GB, apt: 0.21 * GB, journal: 3.8 * GB, oldLogs: 0.31 * GB, site: 0.14 * GB, uploads: 0.62 * GB, ollama: 7.4 * GB, snaps: 2.3 * GB, ...moreDisk(),
    },
    home: [
      { key: 'h1', name: 'sid-be-backup-before-the-big-move.tar.gz', sizeBytes: 1.6 * GB, changedAt: ago(60 * 24 * 190), folder: false, can: true, why: null },
      { key: 'h2', name: 'old-portfolio', sizeBytes: 0.74 * GB, changedAt: ago(60 * 24 * 260), folder: true, can: true, why: null },
      { key: 'h3', name: 'models', sizeBytes: 0.38 * GB, changedAt: ago(60 * 24 * 9), folder: true, can: false, why: 'A process is using it.' },
      { key: 'h4', name: 'notes und Bilder (2025).zip', sizeBytes: 96 * MB, changedAt: ago(60 * 24 * 400), folder: false, can: true, why: null },
    ],
    looked: new Date().toISOString(), trash: [], jobs: [], said: new Set(), sizes: null, measure: { startedAt: null, result: null }, began: Date.now() - 300 * 60_000, version: COMMIT.now, keys: new Map(), wrong: 0, n: 0, asked: [],
  }
}

export async function standIn(port = 3171) {
  let s = fresh()
  const logs = standInLogs({ programs: () => s.pc?.programs.map((p) => p.name) ?? [] })
  const sockets = new Set(), slow = (ms) => ms / s.set.speed
  const remember = () => { s.sizes = { ...s.disk } } // the real server knows sizes only from its last measurement
  const measure = (ms) => { if (s.measure.startedAt) return; s.measure.startedAt = iso(); const begun = Date.now(), mine = s; setTimeout(() => { if (mine !== s) return; s.measure = { startedAt: null, result: picture(Date.now() - begun) }; remember() }, ms) }

  const item = (id, label, bytes, needsRoot, command) => ({ id, label, sizeBytes: s.set.measured || s.measure.result ? bytes : null, can: !(needsRoot && s.set.noRoot), why: needsRoot && s.set.noRoot ? 'This needs administrator rights, and the site doesn\'t have them.' : null, command: needsRoot && s.set.noRoot ? command : null })
  const items = () => {
    const d = s.sizes
    return [
      item('pip-cache', 'Cache of pip', d.pip), item('npm-cache', 'Cache of npm', d.npm), item('apt-cache', 'Downloaded packages of Ubuntu', d.apt, true, 'sudo apt-get clean'),
      item('journal', 'Journal of the system, down to 200 MB', Math.max(0, d.journal - 200 * MB), true, 'sudo journalctl --rotate && sudo journalctl --vacuum-size=200M'),
      item('old-logs', 'Old logs of the system', d.oldLogs, true, 'sudo find /var/log -type f \\( -name "*.gz" -o -name "*.[0-9]" \\) -delete'),
      { ...item('site-logs', 'Logs of the site', d.site), ...(s.set.tight && { can: false, why: TIGHT }) },
      { ...item('join-uploads', 'Videos uploaded for joining, older than a day', d.uploads), ...(s.set.playing === 9 && { can: false, why: 'A joining is at work.' }) },
      item('ollama', 'Ollama and its models', d.ollama, true, 'bash ~/sid-be/scripts/care.sh clean ollama'), { ...item('old-snaps', 'Old versions of snap packages', d.snaps && null, true, 'bash ~/sid-be/scripts/care.sh clean old-snaps'), ...(d.snaps ? {} : { sizeBytes: 0 }) },
    ]
  }
  function picture(tookMs = 41_000) {
    const d = s.disk, home = [...s.home, ...s.trash].reduce((n, f) => n + f.sizeBytes, 0) + 22 * MB
    const g = (id, kind, label, note, paths, sizeBytes, parts = []) => ({ id, kind, label, note, paths, sizeBytes, canGo: kind === 'go', closed: [], measured: true, parts })
    const groups = [
      g('database', 'data', 'Database', 'Stays. Chats, games, jobs and 3D models are saved in it.', ['~/sid-be/data/sid.db'], 2.1 * GB),
      g('copies', 'data', 'Copies of the database', 'Stays. The server makes one every night, keeps three and removes the oldest itself.', ['~/sid-be/data/copies'], 5.9 * GB),
      g('combine-uploads', 'data', 'Videos uploaded for joining', 'Nothing removes them after the joining, so they need a look now and then.', ['~/sid-be/data/combine-uploads'], d.uploads),
      g('app', 'app', 'The app and its packages', 'Stays. The site runs from it.', ['~/sid-be/node_modules', '~/sid-be'], 0.9 * GB),
      g('python', 'app', 'Python and its packages', 'Stays. Face, object and text recognition run on it.', ['~/sid-be/python/venv', '~/.local/lib'], 3.3 * GB),
      g('models', 'app', 'Downloaded models', 'Stays. The picture analysis would have to load them again.', ['~/.cache/huggingface', '~/.insightface'], 1.2 * GB),
      g('temp', 'files', 'Temporary files', 'Stays while a job runs.', ['/tmp'], 12 * MB), g('ytdl', 'data', 'YouTube downloads', 'Stays.', ['data/yt-downloads'], 41 * MB),
      g('pm2-logs', 'go', 'Logs of the site', 'Can be deleted. Nothing shortens them by itself.', ['~/.pm2/logs'], d.site),
      g('system-logs', 'go', 'Logs of the system', 'Old ones can be deleted.', ['/var/log'], d.journal + d.oldLogs + 40 * MB, [{ path: '/var/log/journal', sizeBytes: d.journal }]),
      g('caches', 'go', 'Caches', 'Can be deleted. Programs fill them again when they need them.', ['~/.npm', '~/.cache/pip', '/var/cache/apt'], d.pip + d.npm + d.apt + 3 * MB, [{ path: '~/.cache/pip', sizeBytes: d.pip }, { path: '~/.npm', sizeBytes: d.npm }].filter((p) => p.sizeBytes > 50 * MB)),
      g('ollama', 'files', 'Ollama and its models', 'The site no longer uses it, so it can go if nothing else on the server does.', ['~/.ollama', '/usr/share/ollama', '/usr/local/lib/ollama'], d.ollama),
      g('home', 'files', 'Other files in the home folder', 'Look first. The site does not know what they are for.', ['~'], home, [{ path: null, count: s.home.length, sizeBytes: home - 22 * MB }]),
      g('snap', 'system', 'Snap packages', 'The system looks after them and keeps older versions too.', ['/var/lib/snapd', '~/snap'], 1.4 * GB + d.snaps),
      g('kernels', 'system', 'System kernels', 'Stays. The running one is needed.', ['/boot', '/usr/lib/modules'], 0.8 * GB),
      g('programs', 'system', 'System and programs', 'Stays. Ubuntu and everything installed on it.', ['/usr', '/opt'], 4.6 * GB),
      g('unassigned', 'rest', 'Not assigned', 'Stays as it is: folders the site may not read.', [], 0.3 * GB),
      ...(s.set.advice ? [g('docker', 'system', 'Docker', 'Stays. Programs in containers keep their data here.', ['/var/lib/docker', '/var/lib/containerd'], 2.2 * GB + d.docker), g('system', 'system', 'Other system folders', 'Stays. Settings and data of the system.', ['/'], 1.1 * GB), g('node', 'app', 'Node.js', 'Stays. The site runs on it.', ['~/.nvm'], 0.4 * GB)] : []),
    ].sort((a, b) => b.sizeBytes - a.sizeBytes)
    const usedBytes = groups.reduce((n, x) => n + x.sizeBytes, 0), totalBytes = 96.7 * GB
    return { measuredAt: iso(), tookMs, complete: true, totalBytes, usedBytes, freeBytes: totalBytes - usedBytes, canGoBytes: 0, groups, unreadable: [{ path: '/var/lib/docker', inside: 0 }], unreadableCount: 1 }
  }
  s.measure.result = picture(); s.measure.result.measuredAt = ago(26); remember()

  /* ── Jobs ── lines come by the clock, also while nobody can read them */
  const NAMES = ['sid-be', 'sid-be-consumer', 'sid-be-editor', 'face-service']
  const offNet = () => { server.close(); for (const c of sockets) c.destroy(); setTimeout(() => server.listen(port, '127.0.0.1'), s.set.away) }
  const usedSince = (job) => job.ids.includes(s.set.touched) && !(Date.parse(job.by) > s.touchedAt)
  function steps(job) {
    if (job.kind === 'judge') return roomSteps(job, s.room, s.set)
    const fail = s.set.fail === job.kind, away = [0, null, offNet], back = s.set.away
    const clean = { 'pip-cache': 'pip', 'npm-cache': 'npm', 'apt-cache': 'apt', 'old-logs': 'oldLogs', 'site-logs': 'site', 'join-uploads': 'uploads', ollama: 'ollama', 'old-snaps': 'snaps', ...Object.fromEntries(Object.entries(MORE).map(([id, [at]]) => [id, at])) }
    switch (job.kind) {
      // With one that was used after the page has shown it, nothing of the whole order goes.
      case 'clean': return [[300, { step: 'start', say: 'Cleaning begins.' }], ...(usedSince(job) ? [[700, { step: s.set.touched, say: USED_SINCE, ok: false, used: true }]] : job.ids).flatMap((id, i) => {
        if (Array.isArray(id)) return [id]
        if (fail && i === job.ids.length - 1) return [[900, { step: id, say: 'It is being cleaned.' }], [900, { step: id, say: 'A program began to use it, so it stays', ok: false }]]
        if (s.set.begins === id) return [[700, { step: id, say: 'It is looked at once more.' }], [700, () => { s.set.inUse = id; return { step: id, say: 'open-webui uses it since a moment, so it stays.', ok: false, used: true } }]]
        if (id === 'site-logs' && s.set.tight) return [[700, { step: id, say: TIGHT, ok: false }]]
        if (id === 'journal') return [[700, { step: id, say: 'It is being cleaned.' }], [1400, () => { const bytes = s.disk.journal - 200 * MB; s.disk.journal = 200 * MB; return { step: id, say: `Done: ${said(bytes)}.`, bytes, ok: true } }]]
        const what = clean[id]
        return [[700, { step: id, say: 'It is being cleaned.' }], [1400, () => { const rest = s.set.rest === id ? 90 * MB : 0, bytes = s.disk[what] - rest; s.disk[what] = rest; return { step: id, say: `Done: ${said(bytes)}.`, bytes, ok: true } }]]
      })]
      case 'restart': {
        const names = job.ids[0] === 'all' ? NAMES : job.ids
        return [[300, { step: 'start', say: job.ids[0] === 'all' ? 'The server is restarted.' : `${names[0]} is restarted.` }], ...names.flatMap((name) => name === s.set.stopped && job.ids[0] === 'all' ? [[300, { step: name, say: 'It was stopped on purpose, so it stays that way.' }]] : [[300, { step: name, say: 'It is being restarted.' }], ...(name === 'sid-be'
          ? [[500, null, away[2]], [back, { step: name, say: `It answers again, after ${Math.round(back / 1000)} seconds.`, ok: true }, null, true]] : [[900, fail ? { step: name, say: 'It does not stay up.', ok: false } : { step: name, say: 'It runs again.', ok: true }]])])]
      }
      case 'deploy': return [
        [600, { step: 'start', say: 'Looking for the newest version.' }], [900, { step: 'version', say: `It is this one: ${s.set.behind ? COMMIT.next.title : s.version.title}` }],
        [500, { step: 'keep', say: 'The version that runs now is put aside.' }], [900, { step: 'files', say: 'The new files come.' }], [500, { step: 'packages', say: 'The packages are installed. This can take some minutes.' }], [3200, { step: 'copy', say: 'Copy of the database: done, 2.1 GB' }],
        [1500, { step: 'programs', say: 'The programs are restarted.' }], [600, null, away[2]],
        ...(fail ? [[back, { step: 'back', say: 'The new version does not answer. The version before is put back.', ok: false }, null, true], [1800, { step: 'sid-be', say: 'It answers, after 4 seconds.', ok: true }]]
          : [[back, () => { s.version = COMMIT.next; s.began = Date.now(); s.set.behind = 0; return { step: 'sid-be', say: `It answers, after ${Math.round(back / 1000)} seconds.`, ok: true } }, null, true], [700, { step: 'sid-be-consumer', say: 'It runs.', ok: true }], [700, { step: 'sid-be-editor', say: 'It runs.', ok: true }]]),
      ]
      case 'trash': if (usedSince(job)) return [[500, { step: 'trash', say: USED_SINCE, ok: false, used: true }]]; return [[500, () => { const f = s.home.find((x) => x.key === job.ids[0]); s.home = s.home.filter((x) => x !== f); s.trash.unshift({ ...f, key: `t-${f.key}`, at: iso() }); return { step: 'trash', say: 'Moved into the trash', ok: true } }]]
      case 'untrash': return [[500, () => { const f = s.trash.find((x) => x.key === job.ids[0]); s.trash = s.trash.filter((x) => x !== f); s.home.push({ ...f, key: f.key.slice(2) }); return { step: 'untrash', say: 'Put back into the home folder', ok: true } }]]
      default: if (s.set.held) return emptying(s, said).lines; return [[800, { step: 'empty', say: 'Deleting what lies in the trash' }], [1500, () => { const bytes = s.trash.reduce((n, f) => n + f.sizeBytes, 0); s.trash = []; return { step: 'empty', say: `Done: ${said(bytes)}.`, bytes, ok: true } }]]
    }
  }
  const onPc = ({ tell, ...x }) => (x.job.ids[0] === 'script' ? scriptWork : pcWork)({ ...x, logs, tell: (l) => { tell(l); if (l.step === 'item') logs.say(l.id, l.say) } }), LONG = { restart: restartWork, deploy: restartWork, pc: onPc }
  function start(kind, ids, more = {}) {
    const job = { id: `${Date.now().toString(36)}${(s.n += 1)}-${kind}`, kind, ids, ...more, startedAt: iso(), endedAt: null, end: null, freedBytes: null, say: '' }, lines = [], mine = s, long = kind === 'pc' || (['restart', 'deploy'].includes(kind) && s.set.live && s.set.fail !== kind)
    const words = kind === 'empty-trash' && s.set.held ? emptying(s, said).end : null
    // A deploy goes by its list until its programs are restarted.
    const all = !long ? steps(job) : kind === 'deploy' ? steps(job).slice(0, steps(job).findIndex(([, l]) => l?.step === 'programs')) : []
    Object.defineProperty(job, 'lines', { value: lines }); Object.defineProperty(job, 'ears', { value: new Set() })
    const tell = (l) => { const line = { n: lines.length + 1, at: iso(), ...l }; lines.push(line); job.say = l.say ?? job.say; job.ears.forEach((f) => f(line)) }
    let goOn = null
    const next = (i) => {
      if (mine !== s) return
      if (i === all.length && long) return goOn()
      if (i === all.length || (s.set.dies && i === 2)) {
        const died = i < all.length, own = kind === 'judge' && !died ? roomEnd(job, s.set) : null, bad = own ? own.end === 'failed' : died || s.set.fail === kind || lines.some((l) => l.ok === false)
        job.end = bad ? 'failed' : 'done'; job.endedAt = iso(); job.freedBytes = ['clean', 'empty-trash'].includes(kind) ? lines.reduce((n, l) => n + (l.bytes ?? 0), 0) : null
        const used = bad && !own && !died && lines.every((l) => l.ok !== false || l.used); if (s.set.advice) s.looked = new Date(Date.now() + 1).toISOString() // the next look begins after the last line
        tell({ ...(used && { used }), end: job.end, freedBytes: job.freedBytes, code: own ? own.code : died ? 'DIED' : bad ? { deploy: 'WENT_BACK', restart: 'NOT_UP' }[kind] ?? (ids.length > 1 ? 'NOT_ALL' : 'NOT_DONE') : null, say: own ? own.say : died ? 'It broke off without a word about how. What stands above was done.' : bad ? 'Not everything worked.' : 'Done.', ...words }); return
      }
      const [ms, line, act, real] = all[i]
      setTimeout(() => { if (mine !== s) return; act?.(); if (line) tell(typeof line === 'function' ? line() : line); next(i + 1) }, real ? ms : slow(ms))
    }
    s.jobs.unshift(job); s.jobs.length = Math.min(50, s.jobs.length)
    if (long) {
      // These don't go by a list: what they write depends on what is at work and on what is pressed meanwhile.
      const finish = ({ end, code, say }) => { if (job.end || mine !== s) return; Object.assign(job, { end, code, endedAt: iso(), over: true }); for (const p of [...(s.pc?.programs ?? []), s.pc?.script]) if (p?.job === job.id) p.job = null; tell({ end, freedBytes: null, code, say }) }
      for (const key of ['forced', 'over', 'finish', 'sad', 'noStarter']) Object.defineProperty(job, key, { value: key === 'finish' ? finish : key === 'sad' ? s.set.sad : key === 'noStarter' ? s.set.noStarter : false, writable: true })
      if (kind !== 'deploy') tell({ step: 'start', say: kind === 'pc' ? pcTitle({ ...job, program: ids[0] }) : `${ids[0] === 'all' ? 'The server' : ids[0]} is restarted${job.mode === 'force' ? ' by force' : ''}.` })
      goOn = () => LONG[kind]({ job, work: s.work, pc: s.pc, tell: (l) => mine === s && !job.end && tell(l), slow, offNet, away: s.set.away, hold: s.set.hold, stopped: s.set.stopped, alive: () => mine === s })
        .then((said) => { if (job.over) return; if (kind === 'deploy') { s.version = COMMIT.next; s.began = Date.now(); s.set.behind = 0 } finish(said ?? { end: 'done', code: null, say: kind === 'deploy' ? `The newest version runs: ${COMMIT.next.title}` : ids[0] === 'all' ? `Everything runs again.${s.set.stopped ? ` Still stopped, as before: ${s.set.stopped}.` : ''}` : `${ids[0]} runs again.` }) })
    }
    next(0)
    return job
  }

  /* ── Answers ── */
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x'), path = url.pathname, at = `${req.method} ${path}`
    const open = { 'Access-Control-Allow-Origin': req.headers.origin ?? '*', Vary: 'Origin' }
    const say = (status, body) => { res.writeHead(status, { ...open, 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) }
    const good = (data, status = 200) => say(status, { status: true, message: 'OK', data }), bad = (status, code, message, more = {}) => say(status, { status: false, message, code, data: null, ...more })
    if (req.method === 'OPTIONS') { res.writeHead(204, { ...open, 'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] ?? '' }); return res.end() }
    let text = ''; for await (const part of req) text += part
    const body = text ? JSON.parse(text) : {}
    if (at === 'POST /__set') { if (body.fresh) { s = fresh(); s.measure.result = picture(); s.measure.result.measuredAt = ago(26); remember() } Object.assign(s.set, body); if (body.advice) { s.measure.result = picture(); s.measure.result.measuredAt = ago(26) } if (body.touched) s.touchedAt = Date.now(); if (body.looks || body.notSeen) { s.looked = null; if (body.looks > 0 && body.looks !== true) { const mine = s; setTimeout(() => { mine.looked = iso() }, body.looks) } } if ('room' in body) s.room = { kind: body.room, state: body.room && !['never', 'unknown'].includes(body.room) ? judgeState(body.room) : null }; if (body.pc) { s.pc = freshPc(body.pc); s.pc.script = freshScript(body.pc) } if ('watcher' in body && s.pc) s.pc.watcher = body.watcher; if ('script' in body && s.pc) s.pc.script = body.script && { ...s.pc.script, ...body.script }; if ('windows' in body) s.pc.startsWithWindows = body.windows; if (body.keyOver) s.keys.clear(); if ('pcOn' in body) s.pc.on = body.pcOn; if (body.calm) s.work.items = [], s.work.waiting = [], s.work.requests = { open: 0, slowest: [] }; if (body.measured === false) s.measure.result = null; if (body.empty) { for (const k of Object.keys(s.disk)) s.disk[k] = 0; s.measure.result = picture(); remember() } if (body.run) start(...body.run); if (body.offNet) setTimeout(offNet, 60); if (body.dropKeys) s.keys.clear(); return good(s.set) }
    if (at === 'POST /__logs') { logs.change(body); return good(null) }
    if (at === 'GET /__logs') return good(logs.count())
    if (at === 'GET /__asked') return good(s.asked)
    s.asked.push({ at, body: text && !/password/.test(text) ? body : undefined })
    if (at === 'POST /api/auth/vault-login') return body.password === 'test' ? good({ token: 'stand-in' }) : bad(401, 'WRONG', 'Wrong password')
    if (!path.startsWith('/api/admin') && path !== '/api/auth/vault-status') return bad(404, undefined, 'Not found')
    if (req.headers.authorization !== 'Bearer stand-in') { s.asked.at(-1).refused = true; await new Promise((go) => setTimeout(go, s.set.lateNo ?? 0)); return bad(401, 'VAULT_REQUIRED', 'Vault login required') }
    if (path === '/api/auth/vault-status') return good({ ok: true })
    if (at === 'GET /api/admin/disk-stats') {
      const p = picture(), usage = s.set.notLinux ? { supported: false, startedAt: null, error: null, result: null } : { supported: true, error: null, ...s.measure }
      return good({ disk: { totalBytes: p.totalBytes, usedBytes: p.usedBytes, freeBytes: p.freeBytes }, buckets: [{ id: 'sqlite', label: 'Database', path: 'data/sid.db', sizeBytes: 2.1 * GB, fileCount: 3 }], trackedBytes: 2.1 * GB, domains: [], usage })
    }
    if (at === 'POST /api/admin/disk-stats/measure') { measure(slow(6000)); return good({ supported: true, error: null, ...s.measure }) }
    if (path === '/api/admin/pc/logs' && s.set.pc && !s.set.old && s.set.logs) return logs.answer({ url, res, head: open, bad, key: s.keys.get(req.headers['x-care-key']) > Date.now() })
    const care = path.startsWith('/api/admin/care') && path.slice('/api/admin/care'.length)
    if (care === false || s.set.old) return say(404, { status: false, message: 'Not found' })
    // Something on the way cuts the first long answer off, or the server fails after it has begun to send.
    if (care === '/home' && s.set.cut) { s.set.cut = false; await new Promise((go) => setTimeout(go, 3000)); res.writeHead(504, open); return res.end() }
    if (care === '/home' && s.set.fails) { s.set.fails = false; res.writeHead(200, { ...open, 'Content-Type': 'application/json' }); res.write(' '); await new Promise((go) => setTimeout(go, 1500)); return res.end(' {"error":"The server could not be asked just now. Try again in a minute.","code":"FAILED"}') }
    if (s.set.slowly && req.method === 'GET' && (care === '' || care === '/home')) await new Promise((go) => setTimeout(go, s.set.slowly))
    const until = s.keys.get(req.headers['x-care-key']), key = until > Date.now() ? until : null
    if (at.startsWith('GET') && care === '') {
      if (s.set.notLinux) return good({ supported: false, disk: null, why: 'This server runs on Windows. Cleaning, deploying and restarting work on the Linux server only.', root: false, busy: null, version: null, processes: [], playing: 0, bootsByItself: null, items: [], open: null })
      const up = new Date(s.began).toISOString()
      const whole = {
        supported: true, disk: s.set.left == null ? { freeBytes: picture().freeBytes, sizeBytes: 96.7 * GB } : { freeBytes: s.set.left, sizeBytes: 96.7 * GB }, root: !s.set.noRoot, busy: s.jobs.find(holds) ?? (s.set.github ? GITHUB : null), version: s.set.nameless ? null : { ...s.version, newest: s.set.behind == null ? null : { ...(s.set.behind ? COMMIT.next : s.version), behind: s.set.behind } },
        processes: NAMES.map((name, i) => ({ name, status: s.set.stopped === name ? 'stopped' : s.set.down === name ? 'errored' : 'online', since: i === 3 ? ago(60 * 24 * 21) : up, restarts: [41, 38, 12, 3][i], memory: s.set.down === name ? 0 : [286, 143, 97, 412][i] * MB, cpu: [3.2, 0.4, 0, 0.1][i] })),
        playing: s.set.playing, bootsByItself: true, hidden: s.set.hidden ? HIDDEN : null, items: items(), open: key ? new Date(key).toISOString() : null,
      }
      return good(s.set.advice ? noted({ ...advised(whole, { set: s.set, disk: s.sizes, looked: s.looked, touchedAt: s.touchedAt }), at: iso() }, s.said) : whole)
    }
    if (care === '/open') {
      if (s.wrong >= 5) return bad(429, 'TOO_MANY', 'Too many tries', { retryAfterMs: 11 * 60_000 })
      if (body.password !== 'test') { s.wrong += 1; return bad(403, 'WRONG_PASSWORD', 'Wrong password') }
      const k = Math.random().toString(36).slice(2), good15 = Date.now() + 15 * 60_000
      s.keys.set(k, good15); s.wrong = 0
      return good({ key: k, until: new Date(good15).toISOString() })
    }
    if (care === '/judge') return s.room.kind === null ? bad(404, undefined, 'Not found') : good(roomAnswer(s.room, s.set, s.set.left == null ? { freeBytes: picture().freeBytes, sizeBytes: 96.7 * GB } : { freeBytes: s.set.left, sizeBytes: 96.7 * GB }, s.jobs.find(holds) ?? null))
    if (care === '/home') return key ? good(noted({ items: s.set.advice ? advisedHome(s.home) : s.home, trash: heldTrash(s.trash, s.set.held), ...(s.set.advice && { lookedAt: iso() }) }, s.said)) : bad(403, 'CARE_KEY', 'The password is needed once more')
    if (care === '/jobs' && req.method === 'GET') return good({ jobs: s.jobs })
    if (care === '/jobs') {
      if (!key) return bad(403, 'CARE_KEY', 'The password is needed once more')
      if (s.set.deaf > 0) { s.set.deaf -= 1; return req.socket.destroy() }
      const running = s.jobs.find(holds) ?? (s.set.github && GITHUB)
      if (running) return bad(409, 'BUSY', 'Another job is at work', { data: { job: running } })
      if (body.mode && !s.set.live) return bad(400, 'REFUSED', 'This server can only restart the normal way so far.')
      if (body.kind === 'judge' && !isOrder(body.ids ?? [])) return bad(400, 'REFUSED', 'The server does not know this order.')
      const odd = s.set.advice && oddOrder(body, s.said); if (odd) return bad(400, ...odd)
      const job = start(body.kind, body.ids ?? [], { ...(body.mode && { mode: body.mode }), ...(body.lookedAt && { by: body.lookedAt }) })
      if (s.set.lose) { s.set.lose = false; return req.socket.destroy() }
      return good({ job }, 202)
    }
    /* What is at work, and the PC */
    if (care.startsWith('/work') && !s.set.live) return bad(404, undefined, 'Not found')
    if (care === '/work') return good(s.work)
    if (care === '/work/live') {
      res.writeHead(200, { ...open, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' })
      const mine = s, send = (d) => res.write(`data: ${JSON.stringify(d)}\n\n`), seen = () => JSON.parse(JSON.stringify(mine.work))
      let was = seen(); send({ whole: true, ...was })
      const t = setInterval(() => {
        for (const i of mine.work.items) if (i.progress != null && i.progress < 0.97) i.progress = Math.round((i.progress + 0.01) * 100) / 100
        const is = seen(), old = new Map(was.items.map((i) => [i.id, JSON.stringify(i)])), more = {}
        for (const key of ['waiting', 'requests', 'streams', 'ending']) if (JSON.stringify(was[key]) !== JSON.stringify(is[key])) more[key] = is[key]
        send({ items: is.items.filter((i) => old.get(i.id) !== JSON.stringify(i)), gone: was.items.filter((i) => !is.items.some((x) => x.id === i.id)).map((i) => i.id), ...more }); was = is
      }, Math.max(200, slow(1000)))
      return res.on('close', () => clearInterval(t))
    }
    const forced = /^\/jobs\/([^/]+)\/force$/.exec(care)?.[1]
    if (forced) {
      const job = s.jobs.find((j) => j.id === decodeURIComponent(forced))
      if (!key) return bad(403, 'CARE_KEY', 'The password is needed once more')
      if (!job) return bad(404, 'NO_JOB', 'No such job')
      if (!s.work.ending || job.end) return bad(409, 'TOO_LATE', 'This one does not wait any more, so there is nothing to force.')
      job.forced = true; job.mode = 'force'
      return good({ job }, 202)
    }
    if (care === '/pc') {
      if (!s.set.pc) return bad(404, undefined, 'Not found')
      if (req.method === 'GET') { const { script, ...rest } = s.pc; return good({ ...rest, ...(s.set.logs && { logs: true }), ...(s.set.whole && { script }) }) }
      if (!key) return bad(403, 'CARE_KEY', 'The password is needed once more')
      if (!s.pc.on) return bad(409, 'PC_OFF', 'The PC is off or not connected, so nothing can be done there right now.')
      const names = body.program === 'all' ? s.pc.programs.map((p) => p.name) : [body.program], others = s.jobs.filter((j) => j.kind === 'pc' && !j.end && (j.ids[0] === 'all' || names.includes(j.ids[0])))
      if (others.length && (body.mode !== 'force' || others.some((j) => j.mode === 'force'))) return bad(409, 'BUSY', 'The PC is still carrying out another order for this.', { data: { job: others[0] } })
      others.forEach((j) => j.finish({ end: 'failed', code: 'FORCED', say: 'Replaced by an order to do it at once.' }))
      return good({ job: start('pc', [body.program], { mode: body.mode, do: body.do }) }, 202)
    }
    const id = /^\/jobs\/([^/]+)\/events$/.exec(care)?.[1], job = id && s.jobs.find((j) => j.id === decodeURIComponent(id))
    if (!job) return bad(404, 'NO_JOB', 'No such job')
    if (s.set.full) return bad(429, 'TOO_MANY_OPEN', 'Too many open tabs are listening. Close one and try again.', { retryAfterMs: 1000 })
    res.writeHead(200, { ...open, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' })
    const send = (l) => { res.write(`id: ${l.n}\ndata: ${JSON.stringify(l)}\n\n`); if (l.end) res.end() }
    res.write(': hello\n\n'); job.lines.filter((l) => l.n > Number(url.searchParams.get('after'))).forEach(send)
    if (job.end) return res.end()
    const beat = setInterval(() => res.write(': still here\n\n'), 15_000)
    job.ears.add(send); res.on('close', () => { clearInterval(beat); job.ears.delete(send) })
  })
  server.on('connection', (c) => { sockets.add(c); c.on('close', () => sockets.delete(c)) })
  await new Promise((go, no) => { server.once('error', no); server.listen(port, '127.0.0.1', go) })
  return { stop: () => { logs.stop(); for (const c of sockets) c.destroy(); server.close() } }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const port = Number(process.argv[2] || 3171); await standIn(port); console.log(`The stand-in answers on http://localhost:${port}, the password is "test"`) }
