// The code runner of the server that only pretends (stand-in.mjs): its tools, how it stands and
// its jobs, in the shape of scripts/judge-setup.sh and scripts/care.sh in sid-be. Nothing is installed.
//
// POST /__set { room }   none, half, half-renewed, wall, small, before (the small set of earlier, without Rust), all, soon, old, behind, back, failed, empty, unknown (the script said nothing),
//                        never (a version of the site without it), null: an older server that doesn't know the question
//            { fail }    'judge:WALL', 'judge:MISSING', 'judge:NO_ROOM', 'judge:NOT_READY' or 'judge:NOT_DONE': how its next jobs end
const MB = 1024 ** 2, DAY = 86_400_000
export const TOOLS = `base|small|the system inside the room (Ubuntu 26.04)|105|30
gvisor|small|gVisor, the first wall|75|79
gcc15|small|C and C++: GCC 15.2|640|66
gcc13|all|C and C++: GCC 13.4|150|45
gcc11|all|C and C++: GCC 11.5|134|43
jdk21|small|Java 21.0.13|220|206
jdk25|all|Java 25.0.5|220|140
jdk17|all|Java 17.0.21|200|192
jdk11|all|Java 11.0.33|200|193
jdk8|all|Java 8u514|150|103
py314|small|Python 3.14.11|90|28
py315|all|Python 3.15.3|90|30
py313|all|Python 3.13.18|90|27
py312|all|Python 3.12.16|90|27
py311|all|Python 3.11.18|90|29
py310|all|Python 3.10.22|85|30
pypy312|all|PyPy 8.1.1 for Python 3.12|180|37
node24|small|Node.js 24.24.0|120|31
node26|all|Node.js 26.15.1|125|34
node22|all|Node.js 22.24.0|115|30
node20|all|Node.js 20.20.2|95|25
ts71|small|TypeScript 7.1.2|30|10
ts59|all|TypeScript 5.9.3|12|5
tstypes|small|what TypeScript has to know of Node.js|3|1
rust|small|Rust 1.101.0|420|102
go127|all|Go 1.27.5|330|67
go126|all|Go 1.26.12|320|64
dotnet10|all|C# 14 on .NET 10.0.16|150|235
kotlin|all|Kotlin 2.5.0|130|92`.split('\n').map((l) => l.split('|')).map(([id, set, label, mb, load]) => ({ id, label, sets: set === 'small' ? ['small', 'all'] : ['all'], bytes: mb * MB, loadBytes: load * MB }))

const SMALL = 'c/gcc15-23 c/gcc15-17 c/gcc15-11 cpp/gcc15-23 cpp/gcc15-20 cpp/gcc15-17 cpp/gcc15-14 cpp/gcc15-11 java/21 python/3.14 js/24 ts/7.1 rust/2024 rust/2021'.split(' '), BEFORE = SMALL.filter((w) => !w.startsWith('rust'))
const ALL = 'c/gcc15-23 c/gcc15-17 c/gcc15-11 c/gcc13-23 c/gcc13-17 c/gcc13-11 c/gcc11-17 c/gcc11-11 cpp/gcc15-23 cpp/gcc15-20 cpp/gcc15-17 cpp/gcc15-14 cpp/gcc15-11 cpp/gcc13-23 cpp/gcc13-20 cpp/gcc13-17 cpp/gcc13-14 cpp/gcc13-11 cpp/gcc11-20 cpp/gcc11-17 cpp/gcc11-14 cpp/gcc11-11 java/25 java/21 java/17 java/11 java/8 python/3.15 python/3.14 python/3.13 python/3.12 python/3.11 python/3.10 python/pypy3.12 js/26 js/24 js/22 js/20 ts/7.1 ts/5.9 rust/2024 rust/2021 go/1.27 go/1.26 csharp/14 csharp/13 csharp/12 kotlin/2.5'.split(' ')
const short = (ms) => `${new Date(ms).toISOString().slice(0, 19)}Z`, compact = (ms) => new Date(ms).toISOString().slice(0, 10).replaceAll('-', '')
const not = (why) => ({ version: 1, ready: false, why })

/** What `judge-setup.sh state` prints for it. */
export function judgeState(kind, now = Date.now()) {
  if (kind === 'none') return { ready: false, why: 'The room is not set up yet.' }
  const days = { old: 104, soon: 34 }[kind] ?? 12, made = now - days * DAY
  const beside = { gvisorDays: days, looked: short(made), lookedDays: days, daily: false, behind: kind === 'behind', renewals: [] }
  if (kind === 'half') return { ...not('The compilers are being put in place. That takes some minutes.'), ...beside, gvisorDays: null, looked: null, lookedDays: null }
  if (kind === 'half-renewed') return { ...not('The room is being renewed. That takes a minute. If it takes longer, the setup has to run once more.'), ...beside }
  const at = new Date(now - 2 * DAY).toISOString(), gvisor = compact(made)
  if (kind === 'wall') return { version: 1, ready: false, why: 'The room could not be locked on this server, so no program runs.', mode: 'system', gvisor, at, ...beside }
  const works = kind === 'all' ? ALL : kind === 'empty' ? [] : kind === 'before' ? BEFORE : SMALL, each = (value) => Object.fromEntries(works.map((w) => [w, value]))
  if (['back', 'failed'].includes(kind)) beside.renewals = [{ at: short(now - 5 * DAY), from: compact(made - 9 * DAY), to: gvisor, end: 'renewed' }, { at: short(now - DAY), from: gvisor, to: kind === 'back' ? compact(now - DAY) : '', end: kind }]
  return {
    version: 1, ready: true, speed: { outside: 9, compute: 61, calls: 88, lines: 240 }, mode: 'system', socket: '/run/sid-judge/door', gvisor, at, walls: { kernel: true, network: true, readonly: true, apart: true, locked: true, held: true, service: true, limits: true },
    works, startMs: each(40), compileMs: each(900), base: each({ held: 60 * MB, level: 8 * MB, rss: 20 * MB }), ...beside,
  }
}

const SAYS = { plan: 'The setup of the room for programs is only looked at.', install: 'The room for programs is put in place. This can take half an hour.', check: 'The room for programs is checked.', look: 'A room is opened once.', renew: 'The room for programs is renewed.', 'switch-on': 'The daily renewal is switched on.', 'switch-off': 'The daily renewal is switched off.', undo: 'The room for programs is removed.' }
const DONE = { plan: 'That is what would come. Nothing was changed.', install: 'The room is ready.', check: 'Every wall holds, and every language works.', look: 'A room opened and closed again.', renew: 'The room is up to date.', 'switch-on': 'The room is renewed once a day from now on.', 'switch-off': 'The room is no longer renewed by itself.', undo: 'The room and its compilers are gone.' }
const BAD = { WALL: 'Not every wall holds, so no program of a visitor runs.', MISSING: 'Something is missing here, nothing was changed.', NO_ROOM: 'That leaves only 640 MB free on the disk, 2000 MB have to stay free. Nothing was changed.', NOT_READY: 'The setup is running already.', NOT_DONE: 'The list is not signed by the makers of gVisor.' }
const failOf = (set) => /^judge:(.+)/.exec(set.fail ?? '')?.[1]

/** An order the real server takes: sets and tools stand only behind plan and install. */
export const isOrder = ([what, ...more]) => Object.hasOwn(SAYS, what) && more.every((w) => ['plan', 'install'].includes(what) && (['small', 'all'].includes(w) || TOOLS.some((t) => t.id === w)))

/** The steps of a job: [ms, line, what it changes]. `room.state` is how it stands. */
export function roomSteps({ ids: [what, set] }, room, conf) {
  const fail = failOf(conf), line = (ms, say, act) => [ms, { step: 'judge', say }, act], first = [0, { step: 'start', say: SAYS[what] }], rights = conf.noRoot && ['plan', 'install'].includes(what) ? [line(100, 'The site has no administrator rights here. So the room gets no user of its own, it runs under the one of the site.')] : []
  const put = (state) => { room.state = state }, keep = () => ({ daily: room.state?.daily ?? false, renewals: room.state?.renewals ?? [] }), mode = conf.noRoot ? 'user' : 'system'
  if (fail && !['WALL', 'NOT_DONE'].includes(fail)) return [first, ...rights, line(600, 'It is looked whether everything needed is there')]
  const tried = (works) => works.slice(0, 12).map((w) => line(150, `${w}: works, a start 40 ms, compiled in 900 ms with 80 MB`))
  switch (what) {
    case 'install': {
      const all = set === 'all' || room.state?.works?.length > SMALL.length, tools = TOOLS.filter((t) => t.sets.includes(all ? 'all' : 'small')), there = room.state?.ready || room.state?.at, was = room.state?.works ?? []
      return [first, ...rights, line(300, `Together ${tools.reduce((n, t) => n + t.bytes / MB, 0)} MB more, free are 55000 MB.`, () => { if (!there) put(judgeState('half')) }),
        ...tools.map((t, i) => line(450, `[${i + 1}/${tools.length}] ${t.label}: ${there && t.sets[0] === 'small' && (t.id !== 'rust' || was.includes('rust/2024')) ? 'there already' : `${t.loadBytes / MB} MB to load`}`)),
        line(600, 'Every wall and every language is tried'), ...tried(all ? ALL : SMALL), line(400, 'Every wall stands (kernel, network, readonly, apart, locked, held, service, limits).', () => put(fail === 'WALL' ? { ...judgeState('wall'), ...keep() } : { ...judgeState(all ? 'all' : 'small'), ...keep(), mode, at: new Date().toISOString() }))]
    }
    case 'renew': return [first, line(900, 'The list of gVisor is signed by its makers.'), line(1600, 'gVisor 20270101 is in use.', () => fail || put({ ...room.state, ready: true, gvisor: '20270101', gvisorDays: 1, looked: short(Date.now()), lookedDays: 0, renewals: [...keep().renewals, { at: short(Date.now()), from: room.state.gvisor, to: '20270101', end: 'renewed' }] }))]
    case 'check': return [first, line(500, 'Every wall and every language is tried'), ...tried(room.state.works?.length ? room.state.works : SMALL), line(300, 'Every wall stands.', () => fail || put({ ...judgeState(room.state.works?.length > SMALL.length ? 'all' : 'small'), ...keep(), at: new Date().toISOString() }))]
    case 'switch-on': return [first, line(300, 'The clock may renew gVisor from now on.', () => fail || put({ ...room.state, daily: true }))]
    case 'switch-off': return [first, line(300, 'The clock no longer renews. Without a renewal for 90 days no program runs any more.', () => fail || put({ ...room.state, daily: false }))]
    case 'undo': return [first, line(1400, 'The room and its compilers are gone. Nothing else was touched.', () => fail || put(judgeState('none')))]
    default: return [first, line(500, 'Nothing was changed.')]
  }
}
export const roomEnd = ({ ids: [what] }, set) => { const code = failOf(set); return code ? { end: 'failed', code, say: BAD[code] } : { end: 'done', code: null, say: DONE[what] } }
/** The answer to GET /admin/care/judge. */
export const roomAnswer = (room, set, disk, busy) => (room.kind === 'never' ? { supported: false, why: 'This version of the site has no room for programs yet.', root: false, state: null, tools: [], disk, busy }
  : { supported: true, why: null, root: !set.noRoot, state: room.kind === 'unknown' ? null : room.state, tools: TOOLS, disk, busy })
