// The third part of the stand-in (stand-in.mjs): the logs of the programs on the PC, by the
// same interface as services/pc in sid-be. The made-up programs write a line now and then,
// each keeps its last 400, and lines only leave the "PC" while somebody looks.
//
// POST /__logs { ... } changes how things are:
//   write 20000, over 60000   so many lines within that time     say: [{ program, level, text }]   these lines now
//   pc: false | true          the PC loses its connection, and has it again     quiet   it writes nothing by itself
//   cut                       every open stream breaks              full   too many pages look already
//   can: false                the script on the PC is older         listens: 'script' | 'starter' | null
// GET /__logs → { open, most, opened, sent, asked: [program and after of each stream] }
const KEEPS = 400, MOST = 400 // lines a program keeps, and how many go out in one piece
const wait = (ms) => new Promise((go) => setTimeout(go, ms)), iso = (at = Date.now()) => new Date(at).toISOString()

const USUAL = [
  ['pictures', 'info', '[video] step 12 of 30, 2.14 s each'], ['comfyui', 'info', 'got prompt'], ['comfyui', 'info', 'Requested to load WanVAE'], ['comfyui', 'info', 'loaded completely 9.5367431640625e+25 242.03 True'],
  ['downloads', 'info', '[download]  72.4% of  118.20MiB at    6.31MiB/s ETA 00:05'], ['learning', 'info', 'step 4000 of 9000, loss 0.212, 41 steps a second'], ['pictures', 'info', '[broker] one message taken from "videos", 2 wait'],
  ['comfyui', 'info', 'Prompt executed in 41.72 seconds'], ['pictures', 'warn', '[broker] connection lost, trying again in 2 s'], ['pictures', 'info', '[broker] back after 2 s'], ['learning', 'info', 'kept on the disk: step 4200'],
  ['pictures', 'info', '[upload] 14.2 MB in 3 s'], ['script', 'info', 'the card has 71 degrees, 2.4 of 4 GB are in use'],
]
const PAST = [
  ['script', 'info', 'The script has begun'], ['script', 'info', 'comfyui started'], ['comfyui', 'info', 'Total VRAM 4096 MB, total RAM 32607 MB'], ['comfyui', 'info', 'Set vram state to: LOW_VRAM'], ['script', 'info', 'pictures started'],
  ['pictures', 'info', '[broker] connected, listening to 11 queues'], ['comfyui', 'warn', 'UserWarning: TypedStorage is deprecated. It will be removed in the future and UntypedStorage will be the only storage class.'],
  ['learning', 'info', 'reading E:\\(name)\\local-gpu-worker\\data\\runs\\2027-01-02\\a-long-name-for-a-run-that-nobody-would-type-by-hand\\checkpoint.safetensors'],
  ['comfyui', 'error', 'torch.OutOfMemoryError: CUDA out of memory. Tried to allocate 512.00 MiB. GPU 0 has a total capacity of 4.00 GiB of which 118.44 MiB is free.'], ['script', 'error', 'comfyui stopped (code 1), it starts again in 5 s'], ['script', 'info', 'comfyui started'],
]

/** The script as a whole, as GET /admin/care/pc tells of it. how: as freshPc() of stand-in-work.mjs */
export const freshScript = (how) => (how === 'on' || how === 'manual' ? { state: 'running', since: iso(Date.now() - 7_300_000), starter: how === 'on', job: null } : how === 'starter' ? { state: 'stopped', since: iso(Date.now() - 5_400_000), starter: true, job: null } : { state: null, since: null, starter: null, job: null })
/** Ends the whole script on the PC, opens it again, or both. */
export async function scriptWork({ job, pc, tell, slow, alive, logs }) {
  const item = (id, state, say) => tell({ step: 'item', id, state, say }), over = () => !alive() || job.over, up = pc.programs.filter((p) => p.state !== 'stopped' && p.state !== 'off'), { script } = pc
  script.job = job.id
  tell({ step: 'affected', items: up.map((p) => ({ id: p.name, label: p.label, work: p.work })) })
  await wait(slow(500)); if (over()) return null
  tell({ step: 'taken', say: 'The PC has the order.' })
  if (job.do !== 'start') {
    const force = job.mode === 'force'
    if (!script.starter && job.noStarter) return { end: 'failed', code: 'NO_STARTER', say: 'The small starter could not be started on the PC. Without it nobody could start the script again from here, so it goes on running.' }
    script.state = 'stopping'; item('script', force ? 'cut' : 'asked', force ? 'The script: ended in the middle of its work. The work comes again from its queue.' : 'The script: the PC has begun.')
    for (const p of up) {
      const busy = p.work.length > 0
      if (!force && busy) { item(p.name, 'finishing', `${p.label}: no new work begins. What is at work has up to two minutes to finish.`); const end = Date.now() + slow(9000); while (Date.now() < end && !over()) await wait(50) } else if (force && busy) item(p.name, 'gave-back', `${p.label}: what could not finish went back to its queue and comes again later.`)
      if (over()) return null
      await wait(slow(force ? 60 : 500)); Object.assign(p, { state: 'stopped', work: [], since: null, memory: null, waitsFor: null }); item(p.name, 'stopped', `${p.label}: stopped.`)
    }
    item('script', 'closing', 'The programs have ended. The window on the PC closes now.'); logs.say('script', 'all closed'); logs.say('script', job.do === 'stop' ? 'The script has ended' : 'The script has ended, a new one begins')
    await wait(slow(500)); if (over()) return null
    Object.assign(script, { state: 'stopped', since: iso(), starter: true }); pc.watcher = false; logs.change({ listens: 'starter' })
    if (job.do === 'stop') { item('script', 'done', 'The script: done.'); return { end: 'done', code: null, say: '' } }
  }
  item('script', 'opening', 'The old window is gone. A new one is being opened now.')
  await wait(slow(2500)); if (over()) return null
  Object.assign(script, { state: 'running', since: iso() }); pc.watcher = true; logs.change({ begins: true })
  for (const p of job.do === 'start' ? pc.programs.filter((x) => x.state !== 'off') : up) { p.state = 'starting'; await wait(slow(500)); if (over()) return null; Object.assign(p, { state: 'running', since: iso(), memory: 700 * 1024 ** 2 }); item(p.name, 'started', `${p.label}: started.`) }
  item('script', 'done', 'The script: done.'); return { end: 'done', code: null, say: '' } // the real one says no more than that either
}

export function standInLogs({ programs = () => [] } = {}) {
  let n = Date.now() * 2, set = {}, pc = { on: true, since: null }, kept = {}, open = new Set(), count = { most: 0, opened: 0, sent: 0, asked: [] }, turn = 0, off = [], startedAt = iso(), next = 0
  const state = (who) => ({ online: pc.on, ...(!pc.on && { since: pc.since }), program: who.program, watching: pc.on && who.watching, can: !pc.on ? null : set.can !== false, listens: !pc.on ? null : set.listens === undefined ? 'script' : set.listens, startedAt: pc.on ? startedAt : null })
  const send = (who, event, data) => { if (!who.res.destroyed) { who.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); if (event === 'lines') count.sent += data.lines.length } }
  const about = (l, program) => program === 'all' || l.program === program || (l.program === 'script' && new RegExp(`\\b${program}\\b`, 'i').test(l.text))
  const last = () => Object.values(kept).flat().sort((a, b) => a.n - b.n)
  /** What this page hasn't got yet, in pieces. More than a piece at a time is left out, and that is said. */
  function bring(who) {
    if (!pc.on || !who.watching || set.can === false) return
    let lines = last().filter((l) => l.n > who.at && about(l, who.program)), skipped = who.missed
    who.missed = 0
    if (who.begun && lines.length > MOST) { skipped += lines.length - MOST; lines = lines.slice(-MOST) }
    who.begun = true
    if (!lines.length && !skipped) return
    who.at = lines.at(-1)?.n ?? who.at
    for (let i = 0; i < Math.max(1, lines.length); i += MOST) send(who, 'lines', { lines: lines.slice(i, i + MOST), skipped: i ? 0 : skipped })
  }
  function write([program, level, text], at = Date.now()) {
    n = Math.max(n + 1, at * 2)
    const mine = (kept[program] ??= [])
    mine.push({ n, at: iso(at), program, level, text })
    if (mine.length > KEEPS) { const [gone] = mine.splice(0, 1); off.push(gone); for (const who of open) if (who.at < gone.n && who.begun && about(gone, who.program)) who.missed += 1 }
  }
  const past = () => { kept = {}; off = []; PAST.forEach((l, i) => write(l, Date.now() - (PAST.length - i) * 7000)) }
  past()
  const tick = setInterval(() => open.forEach(bring), 250), usual = setInterval(() => { if (!set.quiet && open.size) { write(USUAL[next % USUAL.length]); next += 1 } }, 900)

  async function change(body) {
    if (body.fresh) { set = {}; pc = { on: true, since: null }; for (const who of open) who.res.destroy(); n = Math.max(n, Date.now() * 2); past(); count = { most: 0, opened: 0, sent: 0, asked: [] }; turn += 1; next = 0 }
    Object.assign(set, Object.fromEntries(['quiet', 'full', 'can', 'listens'].filter((k) => k in body).map((k) => [k, body[k]])))
    if ('can' in body || 'listens' in body) open.forEach((who) => send(who, 'state', state(who)))
    if (body.begins) { startedAt = iso(); set.listens = 'script'; write(['script', 'info', 'The script has begun']); open.forEach((who) => send(who, 'state', state(who))) }
    for (const l of body.say ?? []) write([l.program, l.level ?? 'info', l.text])
    if (body.cut) for (const who of open) who.res.destroy()
    if (body.pc === false && pc.on) { pc = { on: false, since: iso() }; open.forEach((who) => send(who, 'gone', { since: pc.since })) }
    if (body.pc === true && !pc.on) { pc = { on: true, since: null }; open.forEach((who) => send(who, 'state', state(who))) }
    if (body.write) (async () => {
      const mine = ++turn, over = body.over ?? 1000, began = Date.now()
      for (let i = 0; i < body.write && mine === turn;) {
        const due = Math.min(body.write, Math.ceil(((Date.now() - began) / over) * body.write))
        for (; i < due; i += 1) write([['comfyui', 'pictures', 'learning'][i % 3], i % 997 === 500 ? 'error' : i % 211 === 100 ? 'warn' : 'info', `flood ${i + 1} of ${body.write}${i % 7 ? '' : ', with a somewhat longer text that needs a second row on a small screen, and here and there a third one'}`])
        await wait(20)
      }
    })()
  }
  return {
    change, count: () => ({ ...count, open: open.size }),
    /** What a program writes when an order takes it down or brings it up (stand-in-work.mjs). */
    say: (program, text, level = 'info') => write([program, level, text]),
    answer({ url, res, head, key, bad }) {
      const program = url.searchParams.get('program') || 'all', after = Number(url.searchParams.get('after')) || 0
      if (!key) return bad(403, 'CARE_KEY', 'Please enter the password of the vault once more.')
      if (!['all', 'script', ...programs()].includes(program)) return bad(400, 'VALIDATION', 'No such program')
      if (set.full || open.size >= 3) return bad(429, 'TOO_MANY_OPEN', 'Three pages look at these logs already.', { retryAfterMs: 1000 })
      const who = { res, program, at: after, missed: after ? off.filter((l) => l.n > after && about(l, program)).length : 0, begun: after > 0, watching: false }
      open.add(who); count.opened += 1; count.most = Math.max(count.most, open.size); count.asked.push({ program, after })
      res.writeHead(200, { ...head, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' })
      res.write('retry: 2000\n\n'); send(who, 'state', state(who))
      const t = setTimeout(() => { who.watching = true; send(who, 'state', state(who)); bring(who) }, 200), beat = setInterval(() => res.write(': still here\n\n'), 15_000)
      res.on('close', () => { clearTimeout(t); clearInterval(beat); open.delete(who) })
    },
    stop() { clearInterval(tick); clearInterval(usual); turn += 1 },
  }
}
