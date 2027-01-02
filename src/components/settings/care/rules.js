// Looking after the server: what the page decides and how it says it. No browser and no
// React in here, so that node can test it (scripts/test-care.mjs).

/** In which row of the measured disk (sid-be/services/admin/diskGroups.js) a thing to clean stands. */
export const ROW_OF = {
  'pip-cache': 'caches', 'npm-cache': 'caches', 'apt-cache': 'caches', journal: 'system-logs', 'old-logs': 'system-logs',
  'site-logs': 'pm2-logs', 'join-uploads': 'combine-uploads', ollama: 'ollama', 'old-snaps': 'snap',
  'docker-unused': 'docker', 'old-node': 'node', 'old-packages': 'kernels', 'crash-dumps': 'system', 'old-models': 'models',
}

/** Short names that also fit into a sentence. Something the page doesn't know keeps the name the server gives it. */
const NAME = {
  'pip-cache': 'pip cache', 'npm-cache': 'npm cache', 'apt-cache': 'APT cache', journal: 'Journal of the system', 'old-logs': 'Old logs of the system',
  'site-logs': 'Logs of the site', 'join-uploads': 'Videos uploaded for joining', ollama: 'Ollama and its models', 'old-snaps': 'Old versions of snaps',
  'docker-unused': 'Unused Docker images', 'old-node': 'Old versions of Node', 'old-packages': 'Old packages and kernels', 'crash-dumps': 'Crash reports', 'old-models': 'Old downloaded models',
}
/** Where the site may only remove what is its own, less of a thing goes. */
const OWN = { ollama: { label: 'Models of Ollama', what: 'Every model it has loaded. The program itself stays.' } }
export const withNames = (care) => ({ ...care, items: (care.items ?? []).map((i) => ({ ...i, label: NAME[i.id] ?? i.label, ...(care.rights === 'own' && OWN[i.id]), ...(i.advice?.verdict === 'keep' && { can: false, why: i.advice.why ?? i.why }) })) }) // what is in use never gets a button

/** What goes, and what stays, for the question before it. */
export const WHAT = {
  'pip-cache': 'Downloaded Python packages. What is installed stays, and pip loads the rest again when it needs it.',
  'npm-cache': 'Downloaded Node packages. What is installed stays, and npm loads the rest again when it needs it.',
  'apt-cache': 'Downloaded Ubuntu packages. What is installed stays.',
  journal: 'Older entries in the journal of the system. The newest 200 MB stay.',
  'old-logs': 'Packed old logs of the system. Logs that are being written stay.',
  'site-logs': 'Everything the site has written to its logs so far. New lines follow as usual.',
  'join-uploads': 'Videos uploaded for joining more than a day ago. The joined videos stay.',
  ollama: 'The program, its service and every model it has loaded. To use it again, it has to be installed anew.',
  'old-snaps': 'Older versions of snap packages that are switched off. The ones in use stay.',
  'docker-unused': 'Images and build layers no container uses. Containers and their data stay.',
  'old-node': 'Versions of Node that nothing runs on. The ones in use stay.',
  'old-packages': 'Packages and kernels Ubuntu itself no longer needs. The kernel that runs and the newest one stay.',
  'crash-dumps': 'Reports of programs that crashed. Nothing reads them.',
  'old-models': 'Models the site doesn\'t name and nobody has read for a month. Whatever needs one after all has to load it again.',
}

/** Alone in its row, a thing doesn't repeat the title over it. */
export const ALONE = { ollama: 'All of it', 'join-uploads': 'What is older than a day', 'site-logs': 'All lines so far' }

export const DOES = {
  'sid-be': 'Answers the site, and runs the games people play together',
  'sid-be-consumer': 'Agent chat and other jobs from the queue',
  'sid-be-editor': 'Uploads and exports of the video editor',
  'face-service': 'Finds faces and objects in pictures',
  'sid-be-judge': 'Runs the programs that visitors write',
}
/** What a line of a job is about, when its step is a thing or a process. Its sentence doesn't say it. */
export const aboutOf = (step) => (Object.keys(NAME).includes(step) ? NAME[step] : Object.keys(DOES).includes(step) ? step : null)
const RESTARTS = {
  'sid-be': 'The site gets no answers from the server for a few seconds.',
  'sid-be-consumer': 'An answer in the agent chat that is being written begins again afterwards.',
  'sid-be-editor': 'An export or upload that is at work is taken up again afterwards.',
  'face-service': 'Faces and objects are not found until it is back.',
  'sid-be-judge': 'Programs of visitors that run now end first or begin again. What waits keeps its place.',
}

const STATUS = { online: 'Running', launching: 'Starting', 'waiting restart': 'Starting again', stopping: 'Stopping', stopped: 'Stopped', errored: 'Crashed', 'one-launch-status': 'Starting' }
/** true: runs. 'now': on its way, as between two starts after a fall, where PM2 tries again by itself. false: it takes somebody to look. */
const ON_ITS_WAY = ['launching', 'waiting restart', 'stopping', 'one-launch-status']
export const wellOf = (s) => (s === 'online' ? true : ON_ITS_WAY.includes(s) ? 'now' : false)
export const statusOf = (s) => STATUS[s] ?? (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : 'Not known')

/* ── Numbers ── */
const MB = 1024 ** 2, GB = 1024 ** 3
export function size(bytes) {
  if (bytes == null) return 'size not known'
  if (bytes > 0 && bytes < MB) return 'under 1 MB'
  const [n, unit, digits] = bytes < 999.5 * MB ? [bytes / MB, 'MB', bytes < 9.95 * MB ? 1 : 0] : [bytes / GB, 'GB', 1]
  return `${n.toLocaleString('en-GB', { maximumFractionDigits: digits })} ${unit}`
}
export const count = (n, one, many) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`

/** 75 -> '1 min 15 s', as a clock that runs */
export function clock(seconds) {
  const s = Math.max(0, Math.floor(seconds)), min = Math.floor(s / 60)
  return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : min ? `${min} min ${s % 60} s` : `${s} s`
}
/** For how long a process has been up. */
export function upFor(since, now = Date.now()) {
  const s = (now - Date.parse(since)) / 1000
  if (!Number.isFinite(s)) return 'not known'
  return s < 60 ? 'under a minute' : s < 5400 ? count(Math.round(s / 60), 'minute', 'minutes') : s < 172800 ? count(Math.round(s / 3600), 'hour', 'hours') : count(Math.round(s / 86400), 'day', 'days')
}

/** One line while there is little room left, null: there is enough, or nobody knows. */
export function fullSays(disk) {
  const left = disk?.freeBytes
  if (left == null || left >= 2 * GB) return null
  const end = 'Clean something before it is full: on a full disk a restart may not come back.'
  return left <= 0 ? 'The disk is full. Clean something: on a full disk a restart may not come back.' : left < MB ? `Less than 1 MB is free. ${end}` : `Only ${size(left)} ${/^1 /.test(size(left)) ? 'is' : 'are'} free. ${end}`
}

/* ── What can be cleaned ── */
/** Worth a line: what is empty isn't, and a size nobody knows is. */
export const worth = (item) => item.sizeBytes !== 0
export const canGo = (items = []) => items.filter((i) => i.can && worth(i))
/** The things of a row, and for a row that isn't there (or a server that knows more than this page) the things left over. */
export const itemsOf = (row, items = []) => items.filter((i) => ROW_OF[i.id] === row && worth(i))
/** A row with something to clean is never folded away, however small, and neither is the home folder: what can be chosen, or
    why it can't go, has to be seen. */
export const keepsOpen = (row, items = []) => row === 'home' || itemsOf(row, items).length > 0
export const leftOver = (rows, items = []) => items.filter((i) => worth(i) && !rows.includes(ROW_OF[i.id]))

/** What the measurement can't see, when the server could look with administrator rights. Docker lies in one of the folders, so it
    only counts by itself when that one isn't there. null: nothing to say. */
export function hiddenSays(hidden) {
  const { folders = [], docker } = hidden ?? {}, held = hidden?.held ?? [], inside = docker && folders.find((f) => f.path.startsWith('/var/lib/docker'))
  const unused = docker && (docker.unusedBytes > 0 ? `Docker itself says that ${size(docker.unusedBytes)} of it is no longer used.` : docker.unusedBytes === 0 ? 'Docker says that all of it is in use.' : null)
  const lines = [
    ...folders.map((f) => ({ key: f.path, name: f.path, path: true, bytes: f.sizeBytes, note: f === inside ? unused : null })),
    ...(docker && !inside ? [{ key: 'docker', name: 'Docker', bytes: docker.sizeBytes, note: unused }] : []),
    ...held.map((h) => ({ key: `held ${h.program}`, name: `Deleted files that ${h.program} still has open`, bytes: h.sizeBytes, note: 'Their room comes back when that program is restarted.' })),
  ]
  if (!lines.length) return null
  const known = lines.filter((l) => l.bytes != null), sum = known.reduce((n, l) => n + l.bytes, 0)
  return { lines, title: `What the measurement can't see${sum ? `: ${size(sum)}${known.length < lines.length ? ' or more' : ''}` : ''}` }
}

/** 'Free 15.1 GB', or what can be said when a size is missing. */
export function free(items) {
  const known = items.filter((i) => i.sizeBytes != null), bytes = known.reduce((n, i) => n + i.sizeBytes, 0)
  if (!bytes) return items.length > 1 ? `Clean ${items.length} things` : 'Clean'
  return `Free ${size(bytes)}${known.length < items.length ? ' or more' : ''}`
}

const CLEANS = new Set(['clean', 'empty-trash'])
/** When the measurement on show began: what was cleaned after that is still in its numbers. */
export const begun = (result) => Date.parse(result.measuredAt) - (result.tookMs ?? 0)
/** The ids that are gone since the disk was measured. */
export const goneSince = (result, jobs = []) => new Set(!result ? [] : jobs.filter((j) => j.kind === 'clean' && j.end === 'done' && Date.parse(j.endedAt) > begun(result)).flatMap((j) => j.ids ?? []))
/** The job after which the disk has to be measured again, or null. `seen`: one that ended before the eyes of the owner. */
export function measureAfter(usage, jobs = [], seen = null) {
  if (!usage?.supported || usage.startedAt) return null
  const last = jobs.find((j) => CLEANS.has(j.kind) && j.end)
  if (!last) return null
  return usage.result ? (Date.parse(last.endedAt) > begun(usage.result) ? last.id : null) : last.id === seen ? last.id : null
}

/* ── Questions ──  { kind, ids, again, title, text, list: [{ key, name, note, value }], after, word, ok, look } */
const people = (n) => (!n ? null : n === 1 ? 'One person is playing with others right now. That match pauses and goes on afterwards.' : `${n.toLocaleString('en-GB')} people are playing with each other right now. Their matches pause and go on afterwards.`)
export const playingSays = (n) => (n == null ? null : people(n) ?? 'Nobody is playing with others right now.')

/** The server has looked who uses it, and can't see everything. */
const OLLAMA = 'The server found no service, timer, container or planned job that uses Ollama. A program of yours that uses it in another way isn\'t found. Its models can\'t be brought back.'
/** What goes. Where only the owner can tell, also why: the list that says it lies behind the question. */
const inList = (i) => { const why = (i.advice?.verdict === 'look' && i.advice.why) || null; return { key: i.id, name: i.label, note: i.what ? (why ? null : i.what) : WHAT[i.id], why, value: size(i.sizeBytes) } }
/** What the owner saw when they decided goes back to the server with the order, as it came: the time of the look, and of each
    thing what was said of it. Was something used since, or is it no longer so, it stays. An older server says no time. */
const asShown = (lookedAt, things) => (lookedAt ? { lookedAt, ...(things && { shown: Object.fromEntries(things.map((i) => [i.id ?? i.key, { verdict: i.advice?.verdict ?? null, lastUsedAt: i.advice?.lastUsedAt ?? null }])) }) } : {})
/** `care`, `home`: the answer on show when the question is opened. */
export const cleanOrder = (items, care) => ({
  kind: 'clean', ids: items.map((i) => i.id), ...asShown(care?.advice?.lookedAt ?? care?.at, items), look: 'danger', ok: free(items),
  title: items.length === 1 ? `Clean ${inText(items[0].label)}?` : `Clean these ${items.length} things?`,
  list: items.map(inList),
  after: !items.some((i) => i.id === 'ollama') ? 'This can\'t be undone.' : items.length === 1 ? OLLAMA : `This can't be undone. ${OLLAMA}`,
  word: items.some((i) => i.id === 'ollama') ? 'ollama' : null,
})
/** 'Logs of the site' -> 'logs of the site', but 'npm cache' and 'APT cache' stay. */
const inText = (label) => (/^[A-Z][a-z]/.test(label) && !/^(Ollama|Python|Node|Ubuntu|YouTube)/.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label)

const named = (v) => ({ name: v.title || 'No title', note: [v.id?.slice(0, 7), day(v.at)].filter(Boolean).join(', ') })
export function deployOrder(version, playing, again = false, atWork = 0) {
  const newest = version?.newest, list = version ? [{ key: 'now', value: 'Runs now', ...named(version) }] : []
  if (!again && newest) list.push({ key: 'new', value: newest.behind ? `${count(newest.behind, 'change', 'changes')} newer` : 'Newest', ...named(newest) })
  return {
    kind: 'deploy', ids: [], ...(again && { again: true }), look: 'primary', word: 'deploy', list,
    title: again ? 'Install and restart this version again?' : 'Deploy the newest version?',
    after: ['The server gets no requests for a few seconds while it restarts.', atWork > 0 && `${count(atWork, 'thing is', 'things are')} at work right now. What can\'t finish within 2 minutes is taken up again afterwards.`, people(playing), `If the ${again ? 'server' : 'new version'} doesn't answer afterwards, it goes back to ${again ? 'how it was' : 'the one that runs now'}.`].filter(Boolean).join(' '),
    ok: again ? 'Install and restart' : 'Deploy',
  }
}
export function restartOrder(names, processes, playing) {
  const all = names[0] === 'all', those = all ? processes.map((p) => p.name) : names
  return {
    kind: 'restart', ids: names, look: 'primary', word: null,
    title: all ? (those.length === 1 ? `Restart ${those[0]}?` : `Restart all ${those.length} processes?`) : `Restart ${those[0]}?`,
    list: those.map((n) => ({ key: n, name: n, note: RESTARTS[n] ?? 'It is away for a few seconds.' })),
    after: [those.includes('sid-be') ? people(playing) : null, 'Nothing is deleted.'].filter(Boolean).join(' '),
    ok: 'Restart',
  }
}
export const trashOrder = (f, home) => ({
  kind: 'trash', ids: [f.key], ...asShown(home?.lookedAt, [f]), look: 'danger', word: null, title: 'Move this to the trash?', list: [{ key: f.key, name: f.name, note: f.folder ? 'A folder with everything in it' : 'A file', value: size(f.sizeBytes) }],
  after: 'It can be put back until the trash is emptied. Only emptying the trash gives the room back.', ok: 'Move to the trash',
})
export const untrashOrder = (f) => ({ kind: 'untrash', ids: [f.key], look: 'primary', word: null, title: 'Put this back?', list: [{ key: f.key, name: f.name, note: 'It goes back into the home folder.', value: size(f.sizeBytes) }], after: null, ok: 'Put it back' })
/** What something still uses stays in the trash: the server says so with a `why`. */
export const goesOf = (trash) => trash.filter((f) => !f.why)
const staySays = (n) => (!n ? null : n === 1 ? 'One thing stays, because it is in use.' : `${n} things stay, because they are in use.`)
export const emptyOrder = (trash, home, goes = goesOf(trash)) => ({
  kind: 'empty-trash', ids: [], ...asShown(home?.lookedAt), look: 'danger', word: 'empty', title: 'Empty the trash?', list: goes.map((f) => ({ key: f.key, name: f.name, value: size(f.sizeBytes) })),
  after: [`${goes.length === 1 ? 'It is' : 'They are'} deleted for good. This can't be undone.`, staySays(trash.length - goes.length)].filter(Boolean).join(' '), ok: free(goes),
})

/* ── Jobs ── */
/** The orders for the code runner (room.js): while it is at work, how it ended, when it didn't, and in the list. */
const RUNNER = {
  plan: ['Looking what the code runner needs', 'Nothing was changed', 'That couldn\'t be found out', 'Look what the code runner needs'],
  install: ['Setting up the code runner', 'The code runner is ready', 'The setup didn\'t finish', 'Set up the code runner'],
  check: ['Checking the code runner', 'The check is done', 'The check didn\'t finish', 'Check the code runner'],
  look: ['Trying the code runner', 'The code runner answers', 'The code runner didn\'t answer', 'Try the code runner'],
  renew: ['Renewing the code runner', 'The code runner is up to date', 'The code runner wasn\'t renewed', 'Renew the code runner'],
  'switch-on': ['Switching on the daily renewal', 'It renews itself once a day now', 'The daily renewal wasn\'t switched on', 'Switch on the daily renewal'],
  'switch-off': ['Switching off the daily renewal', 'It no longer renews itself', 'The daily renewal wasn\'t switched off', 'Switch off the daily renewal'],
  undo: ['Removing the code runner', 'The code runner is removed', 'The code runner wasn\'t removed', 'Remove the code runner'],
}
RUNNER.clock = [...RUNNER.renew.slice(0, 3), 'Renew the code runner, by itself']
const runner = (job) => (Object.hasOwn(RUNNER, job.ids?.[0] ?? '') ? RUNNER[job.ids[0]] : ['Working on the code runner', 'Done', 'That didn\'t work', 'Code runner'])
const RUNNER_CODE = { WALL: 'A wall doesn\'t hold, so no program runs', MISSING: 'Something is missing on the server', NO_ROOM: 'Nothing was changed, the disk is too full', NOT_READY: 'Nothing was changed, its setup is already at work' }
const nameOf = (id, items) => NAME[id] ?? items?.find((i) => i.id === id)?.label
/** Does this job do just what was asked for? */
const modeOf = (x) => x.mode ?? 'normal'
/** An answer that was asked for long ago may still call a job at work that has ended meanwhile. `ended`: the ids of those whose
    end was seen here, `jobs`: the list of the server. */
export const withoutEnded = (care, ended, jobs) => (care?.busy?.id && (ended.has(care.busy.id) || jobs?.find((j) => j.id === care.busy.id)?.end) ? { ...care, busy: null } : care)
export const sameOrder = (job, order) => !!job.id && job.kind === order.kind && modeOf(job) === modeOf(order) && [...(job.ids ?? [])].sort().join() === [...(order.ids ?? [])].sort().join()
export function jobTitle(job, items) {
  const ids = job.ids ?? [], names = ids.map((id) => nameOf(id, items) ?? id.replace(/-/g, ' '))
  switch (job.kind) {
    case 'clean': return names.length === 1 ? `Cleaning ${inText(names[0])}` : names.length ? `Cleaning ${names.length} things` : 'Cleaning the disk'
    case 'restart': return `${job.mode === 'force' ? 'Forcing a restart of' : 'Restarting'} ${ids[0] === 'all' || !ids.length ? 'everything' : ids.join(', ')}`
    case 'deploy': return 'Deploying the newest version'
    case 'trash': return 'Moving to the trash'
    case 'untrash': return 'Putting back'
    case 'empty-trash': return 'Emptying the trash'
    case 'judge': return runner(job)[0]
    default: return 'A job'
  }
}
/** What the codes at the end of scripts/care.sh mean. The rest is said by the kind of the job. */
const BY_CODE = {
  NOTHING_NEW: 'There was nothing newer to deploy', WENT_BACK: 'The deploy went back to the version from before',
  NOT_FETCHED: 'Nothing was deployed, GitHub didn\'t answer',
  NOT_ALL: 'Not all of it worked', NOT_UP: 'Not everything came up again', DOWN: 'The server doesn\'t answer as it should',
}
/** A deploy or a restart that changed nothing. */
const UNTOUCHED = { NOT_READY: '', NO_ROOM: ', the disk is too full' }
const byCode = ({ code, kind }) => (kind === 'judge' ? (Object.hasOwn(RUNNER_CODE, code ?? '') ? RUNNER_CODE[code] : null) : Object.hasOwn(UNTOUCHED, code) && ['deploy', 'restart'].includes(kind) ? `Nothing was ${kind}ed${UNTOUCHED[code]}` : Object.hasOwn(BY_CODE, code) ? BY_CODE[code] : null)
/** Did it end in the middle, and not by coming to an end that is bad? */
export const brokeOff = (job) => ['DIED', 'TOO_LONG', 'STOPPED'].includes(job.code) || (job.code === 'BROKE' && job.kind !== 'deploy') // there it means: the way back didn't work out whole
/** Something in use is no fault: it stays, and is never shown like one. `x`: a line, or a job with its last words. */
export const inUse = (x) => !!x.used || /^(One thing stays|\d+ things stay)\b/.test(x.say ?? '')
export const endOf = (job) => (job.end === 'failed' && inUse(job) ? 'used' : job.end || undefined)
/** The same in two or three words, for the list of the last jobs. */
export const shortEnd = (job) => (!job.end ? 'At work' : endOf(job) === 'failed' ? 'Didn\'t finish' : job.freedBytes > 0 ? `${size(job.freedBytes)} got free` : endOf(job) === 'used' ? 'In use, it stays' : 'Done')
const bare = (say) => say.replace(/\.$/, '')
/** The one sentence over a job that is over. */
export function jobEnd(job, items) {
  const got = job.freedBytes > 0 ? `${size(job.freedBytes)} got free` : null, one = job.ids?.length === 1 && job.ids[0] !== 'all'
  if (job.kind === 'empty-trash' && job.say && (endOf(job) === 'used' || job.code === 'REFUSED')) return bare(job.say)
  if (endOf(job) === 'used') return got ? `${got}, what may be in use stays` : job.kind === 'trash' ? 'It may be in use, so it stays where it is' : `${job.ids?.length > 1 ? 'Some of it' : 'It'} may be in use, so nothing was removed` // found out right before it would have gone: in use again, used since the page has shown it, or not certain any more
  const code = byCode(job)
  if (code) return got ? `${code}, ${got}` : code
  if (job.end === 'done') {
    switch (job.kind) {
      case 'clean': case 'empty-trash': return got ? `Done, ${got}` : 'Done, but no room got free'
      case 'restart': return one ? `${job.ids[0]} is running again` : 'The restart is done' // not "everything runs": what its owner has stopped stays that way
      case 'deploy': return 'The deploy is done'
      case 'trash': return 'It is in the trash'
      case 'untrash': return 'It is back in the home folder'
      case 'judge': return runner(job)[1]
      default: return 'Done'
    }
  }
  const sad = job.kind === 'judge' ? runner(job)[2] : { clean: 'The cleaning didn\'t finish', 'empty-trash': 'The trash isn\'t empty', restart: 'The restart didn\'t work', deploy: 'The deploy didn\'t work', trash: 'It wasn\'t moved', untrash: 'It wasn\'t put back' }[job.kind] ?? 'That didn\'t work'
  return got ? `${sad}, ${got}` : sad
}
const PC = { comfyui: 'ComfyUI', pictures: 'Pictures and videos', sound: 'Sound', downloads: 'Downloads', sentinel: 'Live video', learning: 'Machine learning', all: 'all programs' }
const PC_DID = { start: 'Start', stop: 'Stop', restart: 'Restart' }
const pcDid = ({ do: verb, ids = [], mode }) => { const what = PC[ids[0]] ?? 'a program'; return verb ? `${PC_DID[verb] ?? 'Change'} ${what} on the PC${mode === 'force' && verb !== 'start' ? ', at once' : ''}` : `Graphics PC: ${what}` }
/** What a job did, for the list of the last ones: 'Cleaned pip cache and npm cache'. */
export function jobDid(job, items) {
  const names = (job.ids ?? []).map((id) => inText(nameOf(id, items) ?? id.replace(/-/g, ' ')))
  switch (job.kind) {
    case 'clean': return `Clean ${inARow(names) || 'the disk'}`
    case 'restart': return `${job.mode === 'force' ? 'Force restart' : 'Restart'} ${job.ids?.[0] === 'all' || !job.ids?.length ? 'everything' : inARow(job.ids)}`
    case 'pc': return pcDid(job)
    case 'deploy': return 'Deploy'
    case 'trash': return 'Move to the trash'
    case 'untrash': return 'Put back from the trash'
    case 'empty-trash': return 'Empty the trash'
    case 'judge': return runner(job)[3]
    default: return 'A job'
  }
}
export const inARow = (names) => (names.length < 2 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
/** Can the API itself be gone while this job runs? */
export const takesApiAway = (job) => job?.kind === 'deploy' || (job?.kind === 'restart' && (!job.ids?.length || job.ids.some((id) => id === 'all' || id === 'sid-be')))

/** What can be said of a process while a job runs or the server is away. null: the last answer is still true. Until its
    own turn comes a process runs as before, and from its line "It runs again" on it does so again. One that was stopped on
    purpose is only started when somebody asks for just that one. */
export function unsure(name, job, away, lines = [], status = null) {
  const stays = status === 'stopped' && !job?.ids?.includes(name)
  if (job && !job.end && !stays && takesPart(name, job)) {
    const own = lines.findLast((l) => l.step === name)
    if (own ? own.ok == null : lines.some((l) => l.step === 'force' || l.step === 'programs')) return 'Restarting'
  }
  return away !== null ? 'Not known now' : null
}
const takesPart = (name, job) => (job.kind === 'restart' ? !job.ids?.length || job.ids.includes('all') || job.ids.includes(name) : job.kind === 'deploy' && name.startsWith('sid-be'))

/** From here on "it is restarting" would be a promise nobody can keep. */
export const LATE_MS = 120_000
export function awaySays(job, seconds) {
  const late = seconds * 1000 >= LATE_MS, restart = takesApiAway(job)
  if (!late) return restart
    ? { late, head: 'The server is restarting', text: 'It can\'t answer until it is back. This page waits and goes on by itself.' }
    : { late, head: 'No connection to the server', text: 'The job goes on without this page. It tries again by itself.' }
  return { late, head: `The server hasn't answered for ${clock(seconds)}`, text: restart
    ? 'That is longer than a restart should take. This page keeps trying. Meanwhile you can look yourself, over SSH:'
    : 'Check your own connection first. This page keeps trying. If it isn\'t that, look over SSH:' }
}
export const LOOK = ['pm2 status', 'pm2 logs sid-be --lines 50 --nostream', 'bash ~/sid-be/scripts/care.sh state']

/* ── Times ── */
const at = (options) => new Intl.DateTimeFormat('en-GB', options), DAY = at({ day: 'numeric', month: 'short', year: 'numeric' }), TIME = at({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const said = (format) => (iso) => { const d = new Date(iso ?? NaN); return Number.isNaN(d.getTime()) ? '' : format.format(d) }
export const day = said(DAY), moment = said(TIME)
export const took = (job) => (job.startedAt && job.endedAt ? (clock((Date.parse(job.endedAt) - Date.parse(job.startedAt)) / 1000)).replace(/^0 s$/, 'under a second') : '')

/* ── Refusals ── */
const wait = (ms) => (ms > 0 ? (ms < 90_000 ? 'in a minute' : `in ${Math.ceil(ms / 60_000)} minutes`) : 'later')
/** What went wrong, for people. `e` is a CareError of src/api/care.js. */
export function trouble(e) {
  switch (e?.code) {
    case 'WRONG_PASSWORD': return 'That isn\'t the vault password.'
    case 'TOO_MANY': return e.message || `That was a lot at once. Try again ${wait(e.retryAfterMs)}.`
    case 'TRIES': return `Too many wrong tries. Try again ${wait(e.retryAfterMs)}.`
    case 'CARE_KEY': return 'The 15 minutes are over. Please enter the password once more.'
    case 'BUSY': return 'Another job is at work. This can begin as soon as it is done.'
    case 'AWAY': return 'The server doesn\'t answer right now. Try again in a moment.'
    case 'UNSURE': return 'The answer of the server got lost, so it isn\'t clear yet if this has begun. If it has, it shows up on this page in a moment.'
    case 'OLD_LOOK': return 'The list has just been renewed, so look at it once more before you press again.'
    case 'OFFLINE': return 'This device is offline.'
    case 'VAULT': return 'The vault is closed. Open it again to go on.'
    case 'OLD': return 'This version of the server can\'t do that yet.'
    default: return e?.message || 'That didn\'t work. Try again in a moment.'
  }
}
