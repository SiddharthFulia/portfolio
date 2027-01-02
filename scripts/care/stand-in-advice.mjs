// What the stand-in says about what nobody uses, in the words of the real server. Only with
// POST /__set { advice: true }; without it it is a server from before.
//
//   looks 8000       it has just been started and looks for the first time, that long. true: for ever     notSeen true   it couldn't look
//   rights 'own'     it may only remove what is its own     inUse 'ollama'   a program uses that
//   begins 'ollama'  a program begins to use it after it was recommended, and the job finds that out
//   touched 'pip-cache'   something used it just now (also a key of the home folder): an order that goes by an older look is refused
//   held 1           so many things in the trash are in use, and stay when it is emptied
//   rest 'old-packages'   90 MB of it are still there afterwards
//   odd true         what a server should never say: no reason, a dozen names, times from nowhere, an id nobody knows
const MB = 1024 ** 2, GB = 1024 ** 3, ago = (days) => new Date(Date.now() - days * 86_400_000).toISOString()
const RIGHTS = 'This needs administrator rights, and the server does not give them to the site.', LOOKING = 'This is being looked at right now.'

/** What more there is to clean on such a server: id -> [its place in the disk of the stand-in, its label]. */
export const MORE = {
  'docker-unused': ['docker', 'Docker images that no container uses'], 'old-node': ['node', 'Old versions of Node.js'], 'old-packages': ['packages', 'Packages and kernels Ubuntu no longer needs'],
  'crash-dumps': ['crash', 'Reports of crashed programs'], 'old-models': ['models', 'Downloaded models the site does not name'],
}
export const moreDisk = () => ({ docker: 1.2 * GB, node: 0, packages: 640 * MB, crash: 44 * MB, models: 890 * MB })

const WHY = {
  'pip-cache': ['fine', 'Only copies of packages that are installed already. pip loads them again when it needs them.', ago(3.6)], 'npm-cache': ['fine', 'Only copies of packages that are installed already. npm loads them again when it needs them.', ago(0.05)],
  'apt-cache': ['fine', 'Only copies of packages that are installed already.', null], journal: ['fine', 'Old messages of the system. The newest 200 MB stay, and new ones are always being written.', null],
  'old-logs': ['fine', 'Logs that were closed and put aside. New ones come with time.', null], 'site-logs': ['fine', 'What the programs of the site wrote down. They go on writing at once.', null],
  'join-uploads': ['fine', 'Uploads whose joining is over for more than a day. New ones come with the next joining.', ago(13)], ollama: ['remove', 'No program, service or timer on this server uses it.', ago(204)],
  'old-snaps': ['fine', 'Versions that are switched off. The system keeps the one before again with the next update.', null], 'docker-unused': ['look', 'No container uses them, but one was built on this server and could not be downloaded again.', null],
  'old-node': ['keep', 'Every version of Node here is used.', null, ['PM2', 'sid-be', 'sid-be-consumer', 'sid-be-editor']], 'old-packages': ['remove', 'Ubuntu itself no longer needs them, and neither does any program of the site. The kernel that runs stays, and the newest one too.', null],
  'crash-dumps': ['remove', 'Nothing reads them, and the last crash was on 3 September 2026.', ago(121)], 'old-models': ['look', 'No code of the site names them, and nobody read them since 2 October 2026.', ago(92)],
}
const SYSTEM = new Set(['apt-cache', 'journal', 'old-logs', 'old-snaps', 'docker-unused', 'old-packages', 'crash-dumps']), TEN_OLD = new Date(Date.now() - 5000).toISOString()
const say = ([verdict, why, lastUsedAt, usedBy = []], regrows = verdict === 'fine') => ({ verdict, why, usedBy, lastUsedAt, regrows })

/** The answer of GET /admin/care with what nobody uses. `looked`: when the look was over, null: it isn't. */
export function advised(answer, { set, disk, looked, touchedAt }) {
  const own = set.rights === 'own'
  let items = [...answer.items, ...Object.entries(MORE).map(([id, [at, label]]) => ({ id, label, sizeBytes: disk[at], can: disk[at] > 0, why: disk[at] > 0 ? null : 'There is nothing to clean.', command: null }))]
  if (!looked) {
    items = items.map((i) => ({ ...i, advice: null, ...(Object.hasOwn(MORE, i.id) && { sizeBytes: null, can: false, why: set.notSeen ? 'This could not be looked at just now.' : LOOKING }) }))
    return { ...answer, rights: own ? 'own' : 'all', items, advice: { ids: [], bytes: 0, locked: { ids: [], bytes: 0 }, lookedAt: null, looking: !set.notSeen } }
  }
  items = items.map((i) => {
    if (i.id === 'old-node' && set.advice) return { ...i, can: false, why: WHY[i.id][1], advice: say(WHY[i.id]) }
    if (i.sizeBytes === 0) return { ...i, can: false, why: i.why ?? 'There is nothing to clean.', advice: null }
    if (set.inUse === i.id) return { ...i, can: false, why: 'open-webui uses it.', advice: say(['keep', 'open-webui uses it.', TEN_OLD, ['open-webui']]) }
    if (own && i.id === 'ollama') return { ...i, sizeBytes: 4.1 * GB, can: true, why: null, command: null, advice: say(['look', 'Its models can go. The program itself stays, because removing it needs administrator rights. Nothing of this user uses it, and programs of other users could not be seen.', null]) }
    if (own && SYSTEM.has(i.id)) return { ...i, can: false, why: RIGHTS, command: 'sudo something', ...(i.id === 'docker-unused' && { sizeBytes: null }), advice: WHY[i.id][0] === 'fine' ? say(WHY[i.id]) : say(['look', 'Nothing of this user uses it. Programs of other users could not be looked at without administrator rights.', null]) }
    return { ...i, advice: { ...say(WHY[i.id]), ...(set.touched === i.id && Date.parse(looked) > touchedAt && { lastUsedAt: new Date(touchedAt).toISOString() }) } }
  })
  const good = items.filter((i) => ['remove', 'fine'].includes(i.advice?.verdict) && i.sizeBytes > MB), sum = (list) => ({ ids: list.map((i) => i.id), bytes: list.reduce((n, i) => n + i.sizeBytes, 0) })
  const whole = { ...sum(good.filter((i) => i.can)), locked: sum(own ? good.filter((i) => !i.can) : []), lookedAt: looked, looking: !!set.again }
  if (set.odd) {
    const names = ['"><b>x</b>', 'a\nb', ...Array.from({ length: 10 }, (_, n) => `a-program-with-a-very-long-name-number-${n}`)], of = (id, change) => { const i = items.find((x) => x.id === id); i.advice = { ...i.advice, ...change } }
    of('pip-cache', { why: null, lastUsedAt: '1970-01-01T00:00:00Z' }); of('npm-cache', { lastUsedAt: new Date(Date.now() + 9e9).toISOString(), why: 'wordwithoutanyspace'.repeat(16) }); of('ollama', { verdict: 'keep', usedBy: names }); of('journal', { verdict: 'toString' })
    whole.ids.push('nobody-knows-this', 'pip-cache', 'old-models')
  }
  return { ...answer, rights: own ? 'own' : 'all', items, advice: whole }
}
/** The trash, where the server says what of it is in use. */
export const heldTrash = (trash, held) => (held === undefined ? trash : trash.map((f, i) => ({ ...f, why: i < held ? 'node uses it right now.' : null })))
/** How emptying it goes then, in the words of scripts/care.sh. `s`: the state of the stand-in. */
export function emptying(s, said) {
  const stay = s.trash.slice(0, s.set.held), goes = s.trash.slice(s.set.held), bytes = goes.reduce((n, f) => n + f.sizeBytes, 0), end = stay.length === 1 ? 'One thing stays, because it is in use.' : `${stay.length} things stay, because they are in use.`
  return { lines: [[300, { step: 'trash', say: 'It is being emptied.' }], ...stay.map(() => [200, { step: 'trash', say: 'One thing stays: node uses it right now.', ok: false }]), [500, () => { s.trash = stay; return { step: 'trash', say: 'What nobody uses is gone.', bytes } }]], end: { code: goes.length ? 'NOT_ALL' : 'NOT_DONE', say: `${end} ${goes.length ? `${said(bytes)} got free.` : 'Nothing was deleted.'}` } }
}
export const USED_SINCE = 'It was used after this page has shown it, so it stays. Look at it again, then you can press again.'
const on = (i) => `${i.id ?? i.key} ${JSON.stringify([i.advice?.verdict ?? null, i.advice?.lastUsedAt ?? null])}`
/** Writes down what an answer has said, with its time. An order has to bring back just that. */
export function noted(answer, said) {
  const at = answer.advice ? answer.advice.lookedAt ?? answer.at : answer.lookedAt
  if (at) { said.add(at); for (const i of answer.items) said.add(`${at} ${on(i)}`) }
  return answer
}
/** → [code, message] when an order doesn't say what the page has shown, or says something that was never in an answer. */
export function oddOrder({ kind, ids = [], lookedAt, shown }, said) {
  if (!['clean', 'trash', 'empty-trash'].includes(kind)) return lookedAt || shown ? ['REFUSED', `${kind} says what was shown`] : null
  if (!lookedAt) return ['OLD_LOOK', 'This page does not say what it has shown. Load it again, then press again.']
  if (kind === 'empty-trash' ? shown : Object.keys(shown ?? {}).sort().join() !== [...ids].sort().join()) return ['REFUSED', `not one of each: ${Object.keys(shown ?? {})}`]
  const wrong = [!said.has(lookedAt) && lookedAt, ...Object.entries(shown ?? {}).map(([id, { verdict, lastUsedAt }]) => !said.has(`${lookedAt} ${id} ${JSON.stringify([verdict, lastUsedAt])}`) && id)].filter(Boolean)
  return wrong.length ? ['REFUSED', `never said: ${wrong}`] : null
}
/** The list of the home folder with the same. */
export function advisedHome(items) {
  const of = { h1: ['look', 'Nothing on the server uses it. Only you know if you still need it.', null], h2: ['look', 'Nothing on the server uses it, and nobody opened it for a long time.', ago(260)], h3: ['keep', 'python3 uses it right now.', TEN_OLD, ['python3']], h4: ['look', 'Nothing on the server uses it. Only you know if you still need it.', ago(400)] }
  return items.map((i) => ({ ...i, ...(of[i.key]?.[0] === 'keep' && { why: of[i.key][1] }), advice: of[i.key] ? say(of[i.key]) : null }))
}
