// Is every model of the machine learning section right?
//
//   node scripts/test-ml.mjs                       all models
//   node scripts/test-ml.mjs k-means lasso         some of them
//   … --only=page,ref                              some checks: page stream frames grads ref seed ends save stop strange cost large code core
//   … --only=costs                                 not by default, takes minutes a model: does the promise of cost() hold with every other setting?
//   … --show                                       every frame's sentence of the run that the page shows first
//   LANES=8 …                                      more models at the same time (4, so that others can work on this machine too)
//
// It runs at low priority, and every limit of time counts the processor's time and how slow the machine is just now, not the clock.
// Reference values: scripts/ml/ref/<slug>.json, made by <slug>.py beside it. PYTHON=<path> names another Python.
import { fork, spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), at = (p) => `${root}/${p}`, load = (p) => import(pathToFileURL(at(p)).href);
const PYTHON = process.env.PYTHON ?? 'E:/Siddharth/local-gpu-worker/venv/Scripts/python.exe';
const args = process.argv.slice(2), names = args.filter((a) => !a.startsWith('--')), option = (n) => args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const PARTS = ['page', 'stream', 'frames', 'grads', 'ref', 'seed', 'ends', 'save', 'stop', 'strange', 'cost', 'large', 'code'];
try { os.setPriority(os.constants.priority.PRIORITY_LOW); } catch { /* not allowed here: then at the usual priority */ }

if (process.send && process.env.ML_TEST_SLUG) await one(process.env.ML_TEST_SLUG, process.env.ML_TEST_ONLY.split(','), process.env.ML_TEST_SHOW === '1');
else await all();

/* ── All models, a few at a time ── */
async function all() {
  const began = Date.now(), there = readdirSync(at('src/ml/models')).filter((s) => !s.startsWith('_') && existsSync(at(`src/ml/models/${s}/model.js`)));
  const only = option('only')?.split(',') ?? [...PARTS, 'core'], asked = names.length ? names : there;
  let red = 0;
  if (only.includes('core') && (!names.length || option('only'))) { const wrong = await core(); red += wrong.length ? 1 : 0; print({ slug: 'core', wrong, notes: [], facts: wrong.length ? [] : ['chance, linear algebra, data, scores, optimisers, runs'], ms: Date.now() - began }); }
  const queue = only.join() === 'core' ? [] : [...asked], lanes = Math.max(1, Number(process.env.LANES) || 4);
  await Promise.all(Array.from({ length: Math.min(lanes, queue.length) }, async () => {
    while (queue.length) {
      const slug = queue.shift(), r = there.includes(slug) ? await child(slug, only) : { slug, wrong: ['there is no such model'], notes: [], facts: [], ms: 0 };
      if (r.wrong.length) red++;
      print(r);
    }
  }));
  console.log(`\n${red ? `${red} red` : 'All green'}, ${((Date.now() - began) / 1000).toFixed(1)} s`);
  process.exit(red ? 1 : 0);
}
function print({ slug, wrong, notes, facts, ms, shown }) {
  console.log(`${wrong.length ? 'RED ' : 'ok  '} ${slug.padEnd(28)} ${(ms / 1000).toFixed(1).padStart(5)} s  ${facts.join(' | ')}`);
  for (const s of shown ?? []) console.log(`       ${s}`);
  for (const w of wrong.slice(0, 40)) console.log(`      - ${w}`);
  if (wrong.length > 40) console.log(`      … and ${wrong.length - 40} more`);
  for (const n of notes) console.log(`      (note) ${n}`);
}
function child(slug, only) {
  return new Promise((done) => {
    const began = Date.now(), env = { ...process.env, ML_TEST_SLUG: slug, ML_TEST_ONLY: only.join(','), ML_TEST_SHOW: args.includes('--show') ? '1' : '' };
    const kid = fork(fileURLToPath(import.meta.url), [], { env, execArgv: ['--expose-gc', '--max-old-space-size=1500'], stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
    let answer = null, heard = '', last = 'the start';
    kid.stderr.on('data', (d) => { heard = (heard + d).slice(-1500); });
    kid.on('message', (m) => { if (m.alert) console.log(`  !  ${slug}: ${m.alert}`); else if (m.now) { last = m.now; wait(Math.max(15, m.seconds)); } else answer = m; });    // 15 minutes for each part, more for a model that takes long
    let guard = null; const wait = (minutes) => { clearTimeout(guard); guard = setTimeout(() => kid.kill(), minutes * 60000); };
    wait(15);
    kid.on('exit', (code) => { clearTimeout(guard); done({ notes: [], facts: [], ...(answer ?? { wrong: [`the test ended with code ${code} during “${last}”. ${heard.trim()}`] }), slug, ms: Date.now() - began }); });
  });
}

/* ── One model, in a process of its own ── */
async function one(slug, only, showAll) {
  const wrong = [], notes = [], facts = [], shown = [], no = (w) => wrong.push(w), want = (p) => only.includes(p);
  const part = async (name, work) => { if (!want(name)) return; process.send({ now: name, seconds: name === 'costs' ? 240 : model?.seconds ?? 0 }); try { await work(); } catch (e) { no(`${name}: ${e.stack?.split('\n').slice(0, 4).join(' ') ?? e}`); } };
  const [check, { runModel, aimOf, inputOf, problemWith, cleanParams }, { makeRng }, { adjustedRand, SCORES }] = await Promise.all(['check', 'run', 'rng', 'metrics'].map((f) => load(`src/ml/core/${f}.js`)));
  const { sets, loadSet } = await load('src/ml/data/index.js'), { FAMILIES } = await load('src/ml/families.js');
  let model, page;
  try { model = (await load(`src/ml/models/${slug}/model.js`)).default; } catch (e) { no(`model.js does not load: ${e.message}`); }
  if (existsSync(at(`src/ml/models/${slug}/page.js`))) { try { page = (await load(`src/ml/models/${slug}/page.js`)).default; } catch (e) { no(`page.js does not load: ${e.message}`); } } else no('page.js is missing');
  if (!model) return finish();

  /* time that does not depend on how busy the machine is: processor time, divided by how much slower a fixed piece of work is than on a free machine */
  const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; }, A = new Float64Array(2048).map((_, i) => i % 7), B = new Float64Array(2048);
  const bench = () => { const t = performance.now(); for (let r = 0; r < 4000; r++) for (let i = 0; i < 2048; i++) B[i] = B[i] * 0.5 + A[i] * 1.5; return performance.now() - t; };
  for (let i = 0; i < 4; i++) bench();
  const slow = () => Math.max(1, Math.min(bench(), bench(), bench()) / 4.2);

  const ways = model.ways?.map((w) => w.id) ?? [null], first = page?.stage?.way ?? ways[0], stageParams = page?.stage?.params ?? {};
  const worldSet = (w) => ({ id: w.id, title: w.title, X: new Float64Array(0), y: null, n: 0, d: 0, columns: [], classes: null, world: w });
  const open = async (id) => (model.worlds ? worldSet(model.worlds.find((w) => w.id === id) ?? model.worlds[0]) : model.needs === null ? null : loadSet(id));
  const home = page?.stage?.set ?? page?.stage?.sets?.[0], main = model.needs === null && !model.worlds ? null : home ? await open(home).catch((e) => { no(`data set ${home}: ${e.message}`); return null; }) : null;
  const some = (data, n, from = 0) => { if (!data || !data.n || data.n <= n) return data; const rows = Int32Array.from({ length: n }, (_, i) => Math.floor((i * data.n) / n) + from), i = inputOf(data, rows); return { ...data, X: i.X, y: i.y, n }; };
  /** A run to its end or to a limit of processor time. */
  const blank = new Set();                                  // ways that gave no number: judge() leaves such scores out, so it is said here
  const go = async (data, options = {}, limit = Infinity, hear = null) => {
    const run = runModel(model, { data, look: false, seed: 1, way: first, scoreTrain: false, ...options }), t = cpu();
    let frames = 0, last = t, gap = 0;
    for await (const f of run) { const now = cpu(); frames++; gap = Math.max(gap, now - last); last = now; hear?.(f, run, frames); if (now - t > limit) run.stop('time'); }
    const walk = last - t, result = await run.result;
    for (const rows of ['held', 'seen']) for (const what of ['predictions', 'proba']) {
      const list = result[rows]?.[what], bad = list ? list.findIndex((v) => !Number.isFinite(v)) : -1, key = `${result.way} ${what}`;
      if (bad >= 0 && !blank.has(key)) { blank.add(key); no(`${result.way}: ${what === 'proba' ? 'proba' : 'predict'} gives ${list[bad]} for row ${Math.floor(bad / (list.length / result[rows].rows)) + 1} of ${result[rows].rows}${result.stopped ? `, stopped after ${frames} ${frames === 1 ? 'frame' : 'frames'}` : ''}`); }
    }
    return { ...result, cpu: walk, gap, frames };
  };
  const room = Math.max(4, model.seconds ?? 0), long = (ms) => Math.max(ms, room * 1500 * slow());
  if (model.seconds) notes.push(`model.js allows itself ${model.seconds} s for a watched run (usual are 4)`);
  const flat = (v, out = []) => { if (v === null || typeof v === 'number') out.push(v === null ? NaN : v); else if (typeof v === 'boolean') out.push(+v); else if (Array.isArray(v) || ArrayBuffer.isView(v)) for (const w of v) flat(w, out); else if (v && typeof v === 'object') for (const k of Object.keys(v)) flat(v[k], out); return out; };
  const finite = (v, where) => { const bad = flat(v).findIndex((x) => !Number.isFinite(x)); if (bad >= 0) no(`${where} has a value that is not a finite number (place ${bad})`); return bad < 0; };
  const usable = main && model.needs ? problemWith(model, main) : null;
  if (usable) no(`the data set ${home} of page.stage does not fit the model: ${usable}`);
  const ready = (main && !usable) || model.needs === null, left = ready ? [] : ['frames', 'grads', 'seed', 'ends', 'save', 'stop', 'strange', 'cost', 'large'].filter(want);
  if (left.length) no(`not run, because there is no data set to train on (page.js names it in stage.set): ${left.join(', ')}`);

  await part('page', async () => {
    for (const w of check.checkModel(model, slug)) no(w);
    const source = readFileSync(at(`src/ml/models/${slug}/model.js`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/([^:])\/\/ .*$/gm, '$1');
    const { outside } = await load('scripts/ml/source.mjs'), read = new Set();
    (function see(file) {                                  // model.js and what it takes from _folders and from files beside it
      if (read.has(file) || !existsSync(file)) return; read.add(file);
      const text = readFileSync(file, 'utf8'), name = file.slice(at('src/ml/models/').length).replace(`${slug}/`, '');
      for (const w of outside(text, name)) no(w);
      for (const [, from] of text.matchAll(/(?:from|import)\s*\(?['"](\.{1,2}\/(?!\.\.\/)[^'"]+)['"]/g)) see(fileURLToPath(new URL(from, pathToFileURL(file))).replaceAll('\\', '/'));
    })(at(`src/ml/models/${slug}/model.js`).replaceAll('\\', '/'));
    for (const [, from] of source.matchAll(/(?:from|import)\s*\(?['"]([^'"]+)['"]/g)) if (!/^\.\.\/\.\.\/core\/[\w/-]+\.js$|^\.\.\/_[\w-]+\/[\w/-]+\.js$|^\.\/[\w-]+\.js$/.test(from)) no(`model.js imports ${from}: allowed is only ../../core/….js (with .js at the end)`);
    if (!page) return;
    const katex = createRequire(at('package.json'))('katex'), planned = FAMILIES.flatMap((f) => f.models);
    for (const w of check.checkPage(page, { model, katex, slugs: planned, sets: sets.map((s) => s.id) })) no(w);
    facts.push(`${page.math.length + page.derive.length} formulas`);
  });

  await part('stream', async () => {
    if (!model.stream) return;
    const { checkStream } = await load('src/ml/core/stream.js');
    for (const w of await checkStream(model, { page })) no(w);
    facts.push('learns in pieces');
  });

  await part('frames', async () => {
    if (!ready) return;
    let runs = 0, most = 0;
    const begun = new Set();                             // views in the first frames of any set
    const { strange } = await load('scripts/ml/signs.mjs'), puts = new Map(); // every sign of `put`: does it stand in the formula at work, or in its signs?
    const list = [...new Set([home, ...(page?.stage?.sets ?? [])])];
    for (const id of list.length ? list : [undefined]) {
      let data = id === home ? main : await open(id);
      const problem = data && model.needs ? problemWith(model, data) : null;
      if (problem) { no(`data set ${id} of page.stage.sets does not fit: ${problem}`); continue; }
      for (const way of id === home ? ways : [first]) {
        const frames = [], context = { before: {}, phases: page?.phases?.map((p) => p.id), math: page?.math?.map((m) => m.id), step: null }, said = [];
        const r = await go(data, { look: true, way, params: stageParams, show: page?.stage?.show }, long(60000), (f) => {
          frames.push(f);
          const { wrong: w, views } = check.checkFrame(f, context);
          context.before = views; context.step = f.step; said.push(...w);
          const formula = f.put && page?.math?.find((m) => m.id === f.eq);
          if (formula) for (const sign in f.put) { const key = `${sign} in “${f.eq}”`; if (!puts.has(key)) puts.set(key, !strange(sign, formula)); }
          if (showAll && id === home && way === first) shown.push(`${String(f.step).padStart(5)} ${f.phase.padEnd(10)} ${f.say}`);
        });
        runs++; const time = r.cpu / slow(); most = Math.max(most, time);
        const here = `${id ?? 'run'}, ${way}`, seen = new Map();
        for (const s of said) { const key = s.replace(/\d+(\.\d+)?/g, '#'); seen.set(key, { text: seen.get(key)?.text ?? s, n: (seen.get(key)?.n ?? 0) + 1 }); }
        for (const { text, n } of seen.values()) no(`${here}: ${text}${n > 1 ? ` (and ${n - 1} times more)` : ''}`);
        const needed = (page?.phases ?? []).filter((p) => !p.ways || p.ways.includes(way)).map((p) => p.id), used = new Set(frames.map((f) => f.phase));
        if (way === first) for (const v in frames[0]?.views ?? {}) begun.add(v);
        for (const w of check.checkFrames(frames, { phases: id === home ? needed : [] })) no(`${here}: ${w}`);
        for (const p of page?.phases ?? []) if (p.ways && !p.ways.includes(way) && used.has(p.id)) no(`${here}: the phase “${p.id}” occurs, page.js says it belongs only to ${p.ways.join(', ')}`);
        if (r.stopped) no(`${here}: the watched run did not end in ${(r.cpu / 1000).toFixed(0)} s of processor time`);
        if (time > room * 500) (time > room * 1000 ? no : (t) => notes.push(t))(`${here}: the watched run takes ${(time / 1000).toFixed(1)} s, aim at less than ${room / 2}`);
      }
    }
    for (const v of page?.stage?.views ?? []) if (v !== 'values' && !begun.has(v)) no(`page.stage.views names ${v}, no first frame of any set has it`);
    const outside = [...puts].filter(([, stands]) => !stands).map(([key]) => key);
    if (outside.length) notes.push(`put shows a letter that stands neither in the formula nor in its signs (AUTHORS.md, trap 11; rename, explain or leave out): ${outside.slice(0, 8).join(', ')}${outside.length > 8 ? ` and ${outside.length - 8} more` : ''}`);
    facts.push(`${runs} watched runs, slowest ${most.toFixed(0)} ms`);
  });

  await part('grads', async () => {
    if (typeof model.grads !== 'function') { if (typeof model.grads !== 'string') no('grads is missing in model.js'); return; }
    if (!ready) return;
    let worst = 0, count = 0;
    for (const way of ways) {
      const rng = makeRng(5), small = some(main, 24), given = small && small.d > 6 && !(small.picture || small.shape) ? { ...small, d: 6, X: Float64Array.from({ length: small.n * 6 }, (_, i) => small.X[Math.floor(i / 6) * small.d + (i % 6)]), columns: small.columns.slice(0, 6) } : small;
      const parts = given && given.n ? scaled(given) : given, input = parts ? inputOf(parts) : inputOf(null);
      for (const { name, start, f } of model.grads({ ...input, params: cleanParams(model, stageParams), way, rng })) {
        const n = start.length, x = Float64Array.from(start), g = new Float64Array(n), other = new Float64Array(n), value = f(x, g), list = n > 40 ? rng.some(n, 40) : Array.from({ length: n }, (_, i) => i);
        if (!Number.isFinite(value) || g.some((v) => !Number.isFinite(v))) { no(`gradient “${name}” (${way}) is not finite at the start`); continue; }
        for (const i of list) {
          let best = Infinity, num = 0;
          for (const h of [1e-5, 1e-6, 1e-4]) {                // a second and third step length, in case of a corner nearby
            const e = h * Math.max(1, Math.abs(x[i])), keep = x[i];
            x[i] = keep + e; const up = f(x, other); x[i] = keep - e; const down = f(x, other); x[i] = keep;
            const slope = (up - down) / (2 * e), off = Math.abs(slope - g[i]) / (Math.abs(slope) + Math.abs(g[i]) + 1e-3 * (1 + Math.abs(value)));
            if (off < best) { best = off; num = slope; }
            if (best < 1e-6) break;
          }
          count++; worst = Math.max(worst, best);
          if (best > 1e-4) { no(`gradient “${name}” (${way}), entry ${i}: model.js says ${g[i]}, finite differences say ${num}`); break; }
        }
      }
    }
    if (count) facts.push(`gradients ${worst.toExponential(0)} off`);
  });
  function scaled(data) { const { X, n, d } = data, out = Float64Array.from(X); for (let j = 0; j < d; j++) { let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(X[i * d + j])); if (m > 10) for (let i = 0; i < n; i++) out[i * d + j] /= m; } return { ...data, X: out }; }

  /* how two answers are compared: gives the distance, and complains when it is above `near` */
  const compare = (got, should, same, near, where, scoreName) => {
    if (got === undefined || got === null) { no(`${where}: model.js gives nothing under this name`); return NaN; }
    if (same === 'score') {
      const up = { ...SCORES, ...model.scoreNames }[scoreName]?.better !== 'down', off = up ? should - got : got - should;
      if (!(off <= near)) no(`${where}: ${got}, it must be at least as good as ${should} (within ${near})`);
      return Math.max(0, off);
    }
    const a = flat(got), b = flat(should);
    if (a.length !== b.length) { no(`${where}: ${a.length} numbers, the reference has ${b.length}`); return NaN; }
    if (same === 'labels') { const off = 1 - adjustedRand(a, b); if (!(off <= near)) no(`${where}: the groups differ, adjusted Rand index ${(1 - off).toFixed(6)}`); return off; }
    const size = 1 + b.reduce((m, v) => Math.max(m, Math.abs(v)), 0), cols = Array.isArray(should) && Array.isArray(should[0]) ? should[0].length : 1, rows = b.length / cols;
    let off = 0, place = 0;
    const see = (v, i) => { if (!(v <= off)) { off = v; place = i; } };
    if (same === 'sign') for (let c = 0; c < cols; c++) { let s = 0; for (let r = 0; r < rows; r++) s += a[r * cols + c] * b[r * cols + c]; for (let r = 0; r < rows; r++) see(Math.abs((s < 0 ? -1 : 1) * a[r * cols + c] - b[r * cols + c]), r * cols + c); }
    else if (same === 'rows') { const left = new Set(Array.from({ length: rows }, (_, r) => r)); for (let r = 0; r < rows; r++) { let best = Infinity, who = -1; for (const q of left) { let m = 0; for (let c = 0; c < cols; c++) m = Math.max(m, Math.abs(a[q * cols + c] - b[r * cols + c])); if (m < best) { best = m; who = q; } } left.delete(who); see(best, r * cols); } }
    else for (let i = 0; i < b.length; i++) see(Math.abs(a[i] - b[i]), i);
    if (!(off <= near * size)) no(`${where}: number ${place} is ${a[place]}, the reference says ${b[place]} (greatest distance ${off.toExponential(2)}, allowed ${(near * size).toExponential(2)})`);
    return off / size;
  };
  const labels = { ...SCORES, ...model.scoreNames };
  const askFor = (r, name, X, n) => {
    if (name === 'predict') return r.predict(X, n);
    if (name === 'proba') return r.proba?.(X, n);
    if (name === 'space') return model.space?.(r.state, X, n);
    return name.split('.').reduce((v, k) => v?.[k], r.save());
  };
  const wordsOf = (same, name) => (typeof same === 'string' ? same : same?.[name] ?? 'exact');
  const tableOf = (rows, y, classes, more = {}) => { const n = rows?.length ?? 0, d = n ? (Array.isArray(rows[0]) ? rows[0].length : 1) : 0; return { X: Float64Array.from((rows ?? []).flat()), y: y ? Float64Array.from(y.flat()) : null, n, d, classes: classes ?? null, columns: null, ...more }; };

  await part('ref', async () => {
    const file = at(`scripts/ml/ref/${slug}.json`);
    if (!existsSync(file)) return no(`scripts/ml/ref/${slug}.json is missing (make it with ${slug}.py, see AUTHORS.md)`);
    if (!existsSync(file.replace(/json$/, 'py'))) no(`scripts/ml/ref/${slug}.py is missing`);
    const { made, cases } = JSON.parse(readFileSync(file, 'utf8'));
    let worst = 0;
    for (const c of cases) {
      const data = c.X ? tableOf(c.X, c.y, c.classes, { columns: c.columns ?? null, ...c.data }) : c.data ? { ...worldSet({ id: 'ref', title: 'ref' }), ...c.data } : main, where = `reference “${c.name}”`;
      let r;
      try { r = await go(data, { params: c.params, way: c.way ?? ways[0], seed: c.seed ?? 1, share: 0, scoreTrain: true }); } catch (e) { no(`${where}: ${e.message}`); continue; }
      const T = c.test ? tableOf(c.test) : data;
      for (const key in c.expect) {
        const score = key.startsWith('score.') ? key.slice(6) : null;
        const off = compare(score ? r.scores.train[score] : askFor(r, key, T?.X, T?.n), c.expect[key], wordsOf(c.same, key), typeof c.near === 'object' ? c.near[key] ?? 1e-6 : c.near ?? 1e-6, `${where}, ${key}`, score);
        if (off > worst) worst = off;
      }
    }
    facts.push(`${cases.length} cases of ${made}, at most ${worst.toExponential(0)} off`);
  });

  await part('seed', async () => {
    if (!ready) return;
    const sum = (d) => (d?.X ? d.X.reduce((a, v, i) => a + v * ((i % 97) + 1), 0) + (d.y ? d.y.reduce((a, v, i) => a + v * ((i % 89) + 1), 0) : 0) : 0), before = sum(main);
    for (const way of ways) {
      const o = { way, params: stageParams, seed: 7 }, a = await go(main, o, long(20000)), b = model.seconds && way !== first ? a : await go(main, o, long(20000)), c = await go(main, { ...o, look: true, show: page?.stage?.show }, long(60000));
      if (a.stopped || b.stopped || c.stopped) { notes.push(`${way}: too slow to compare two whole runs`); continue; }
      if (JSON.stringify(a.save()) !== JSON.stringify(b.save())) no(`${way}: two runs with the same seed differ`);
      const x = flat(a.save()), y = flat(c.save());
      if (x.length !== y.length || x.some((v, i) => Math.abs(v - y[i]) > 1e-9 * (1 + Math.abs(v)))) no(`${way}: a watched run (look = true) ends with another result than one that nobody watches. Chance must be drawn in the same order in both`);
    }
    if (main && sum(main) !== before) no('a run changes its input X or y');
  });

  await part('save', async () => {
    if (!ready) return;
    for (const way of ways) {
      const r = await go(main, { way, params: stageParams }, long(20000)), json = JSON.stringify(r.save()), back = model.load(JSON.parse(json));
      finite(JSON.parse(json), `${way}: save()`);
      for (const s of Object.keys({ ...r.scores.test, ...model.score?.(r.state, { X: main?.X, y: main?.y, n: main?.n ?? 0, d: main?.d ?? 0, classes: main?.classes?.length ?? 0 }) })) if (!labels[s]) no(`score “${s}” has no label: give it in model.scoreNames { ${s}: { label, better, form } }`);
      const X = main?.X, n = main?.n ?? 0;
      if (json.length > 5e6) notes.push(`${way}: save() is ${(json.length / 1e6).toFixed(1)} MB for ${n} rows`);
      if (JSON.stringify(model.save(back)) !== json) no(`${way}: save(load(save(state))) is not the same as save(state)`);
      if (!n) continue;
      const p = r.predict(X, n), q = model.predict(back, X, n);
      if (!(p instanceof Float64Array) || p.length !== n) no(`${way}: predict gives ${p?.constructor?.name} of ${p?.length}, it must be a Float64Array of ${n}`);
      finite(p, `${way}: predict`);
      if (p.some((v, i) => v !== q[i] && !(Math.abs(v - q[i]) <= 1e-12 * (1 + Math.abs(v))))) no(`${way}: after save and load the predictions differ`);
      const aim = aimOf(model, main), k = main.classes?.length ?? 0;
      if (aim === 'class' && p.some((v) => !Number.isInteger(v) || v < 0 || v >= k)) no(`${way}: predict gives something that is not one of the ${k} classes`);
      if (model.proba && aim === 'class') {
        const P = r.proba(X, n);
        if (!(P instanceof Float64Array) || P.length !== n * k) { no(`${way}: proba gives ${P?.length} numbers, ${n} × ${k} are ${n * k}`); continue; }
        for (let i = 0; i < n; i++) { let s = 0, top = 0; for (let c = 0; c < k; c++) { const v = P[i * k + c]; s += v; if (v > P[i * k + top]) top = c; if (!(v >= -1e-12 && v <= 1 + 1e-12)) { no(`${way}: proba of row ${i} is ${v}`); i = n; break; } } if (i < n && Math.abs(s - 1) > 1e-9) { no(`${way}: the probabilities of row ${i} add up to ${s}`); break; } if (i < n && P[i * k + top] - P[i * k + p[i]] > 1e-9) { no(`${way}: row ${i} is called class ${p[i]}, but class ${top} has a greater probability`); break; } }
      }
      for (const q of way === first ? model.ask ?? [] : []) {
        const values = cleanParams({ params: q.fields }, {}), given = q.answer(r.state, values, { rng: makeRng(3), params: r.params }), list = typeof given?.next === 'function' ? [...given] : [await given];
        for (const a of list) { if (a.text !== undefined && (typeof a.text !== 'string' || /\bNaN\b|undefined|\[object/.test(a.text))) no(`ask “${q.id}”: the text is ${JSON.stringify(a.text)?.slice(0, 80)}`); for (const v in a.views ?? {}) for (const w of check.checkView(v, a.views[v], `ask “${q.id}”: views.${v}`)) no(w); }
        if (!list.length) no(`ask “${q.id}” gives no answer`);
      }
      if (model.whole) continue;
      const one = r.predict(X.subarray(0, main.d), 1)[0];
      if (!(Math.abs(one - p[0]) <= 1e-9 * (1 + Math.abs(one)))) no(`${way}: a row alone is predicted as ${one}, among others as ${p[0]}`);
    }
  });

  await part('ends', async () => {
    if (!ready) return;
    const small = some(main, 120), budget = Math.max(12000, room * 1500) * slow(), began = cpu();
    const steps = model.seconds ? model.params.find((p) => ['steps', 'moves', 'episodes', 'rounds'].includes(p.id)) : null, home = steps && { [steps.id]: Math.max(steps.min, Math.round((stageParams[steps.id] ?? steps.def) / 50)) };   // a model that takes long goes a short way from each end
    let runs = 0, left = 0;
    for (const p of model.params) {
      const values = p.kind === 'choice' ? p.choices.map(([id]) => id) : p.kind === 'switch' ? [true, false] : p.kind === 'text' ? ['x', 'q? 7 é z '.repeat(14).slice(0, p.most)] : [p.min, p.max];
      for (const way of ways) {
        if (p.ways && !p.ways.includes(way)) continue;
        for (const v of values) {
          if (cpu() - began > budget) { left++; continue; }
          const where = `${p.id} = ${v}, ${way}`;
          try {
            const r = await go(small, { way, params: { ...stageParams, ...home, [p.id]: v } }, 1500 * slow(), (f) => { for (const k in f.values) if (!Number.isFinite(f.values[k])) { f.values[k] = 0; no(`${where}: values.${k} is not a finite number in step ${f.step}`); } });
            runs++;
            finite(r.save(), `${where}: save()`);
            if (small?.n) finite(r.predict(small.X, small.n), `${where}: predict`);
          } catch (e) { no(`${where}: ${e.code && e.code !== 'model' ? `a run with few rows is refused: ${e.message}` : e.stack?.split('\n').slice(0, 2).join(' ')}`); }
        }
      }
    }
    if (left) notes.push(`${left} ends of sliders were left out, the runs before took all the time`);
    facts.push(`${runs} ends of sliders`);
  });

  await part('stop', async () => {
    if (!ready) return;
    for (const way of ways) for (const look of [false, true]) for (const after of [1, 4]) {
      try {
        const r = await go(main, { way, look, params: stageParams }, 20000, (f, run, count) => { if (count === after) run.stop(); });
        if (main?.n) finite(r.predict(main.X, Math.min(main.n, 50)), `stopped after ${after} frames (${way}): predict`);
        finite(r.save(), `stopped after ${after} frames (${way}): save()`);
      } catch (e) { no(`stopped after ${after} frames (${way}, look ${look}): ${e.message} Write “if (yield frame) break;” and return the state so far`); }
    }
  });

  const least = model.needs?.low, answer = (s) => (least === undefined ? s : least + Math.min(1000, Math.round(Math.exp(0.15 * s)))); // needs.low: counts from there upwards
  await part('strange', async () => {
    if (!model.needs || !ready) return;
    const aim = aimOf(model, main), k = main.classes?.length ?? 0, low = Math.max(model.needs.rows[0], 2), wide = Math.min(500, model.needs.features[1]), rng = makeRng(9);
    const d = Math.min(Math.max(2, model.needs.features[0]), model.needs.features[1]), most = model.needs.rows[1];
    const make = (n, cols, value, y) => ({ X: Float64Array.from({ length: n * cols }, (_, i) => value(Math.floor(i / cols), i % cols)), y: aim === 'none' ? null : Float64Array.from({ length: n }, (_, i) => (y ? y(i) : aim === 'class' ? i % k : answer(rng.normal()))), n, d: cols, classes: aim === 'class' ? main.classes : null, columns: null });
    const n = Math.min(Math.max(low, 30), most), few = Math.max(low, aim === 'class' ? 2 : 2), kinds = {
      'all rows equal': make(n, d, () => 1.5), 'a column without spread': make(n, d, (i, j) => (j ? rng.normal() : 4)), [`only ${few} rows`]: make(few, d, () => rng.normal()),
      [`${n} rows with ${wide} columns`]: make(n, wide, () => rng.normal()), 'two columns that are the same': make(n, d, (i) => Math.sin(i * 12.9)), 'numbers around a million': make(n, d, () => 1e6 * (1 + 0.1 * rng.normal())), 'numbers around a millionth': make(n, d, () => 1e-6 * rng.normal()),
      ...(aim === 'number' ? { 'the same answer in every row': make(n, d, () => rng.normal(), () => (least ?? 0) + 3) } : aim === 'class' ? { 'one class in all rows': make(n, d, () => rng.normal(), () => 0), 'a class with a single row': make(n, d, () => rng.normal(), (i) => (i ? 0 : 1)) } : {}),
    };
    if (main.picture || main.shape) { delete kinds[`${n} rows with ${wide} columns`]; if (d !== main.d) return; }
    for (const name in kinds) for (const way of ways) for (const share of [0, 0.2]) {
      const data = kinds[name];
      if (problemWith(model, data)) continue;
      try {
        const r = await go(data, { way, share, params: stageParams, look: share === 0 }, 3000 * slow(), (f) => { for (const key in f.values) if (!Number.isFinite(f.values[key])) { f.values[key] = 0; no(`${name} (${way}): values.${key} is not a finite number in step ${f.step}`); } });
        finite(r.save(), `${name} (${way}): save()`); finite(r.predict(data.X, data.n), `${name} (${way}): predict`);
        if (r.proba && aim === 'class') finite(r.proba(data.X, data.n), `${name} (${way}): proba`);
      } catch (e) { if (!/^[A-Z].*[.]$/.test(e.message) || e instanceof TypeError || e instanceof RangeError || e instanceof ReferenceError) no(`${name} (${way}): ${e.stack?.split('\n').slice(0, 2).join(' ')}`); }
    }
  });

  // made rows for the two checks of size: a few groups, and a weighted sum of the columns as the answer
  const bulk = (n, d, plain = false) => {                  // plain: nothing to find in it, neither groups nor an answer, so loops that end by themselves go on for long
    // a text stays a text: rows of the page's own set over and over, or in an order by chance. Numbers made here would be a language of ten words
    if (main?.text || main?.texts) { const rng = makeRng(11), rows = Int32Array.from({ length: Math.min(n, Math.floor(1e7 / main.d)) }, (_, i) => (plain ? rng.int(main.n) : i % main.n)), i = inputOf(main, rows); return { ...main, X: i.X, y: i.y, n: rows.length }; }
    const rng = makeRng(11), aim = aimOf(model, main), k = main?.classes?.length ?? 0, X = new Float64Array(n * d), y = aim === 'none' ? null : new Float64Array(n);
    for (let i = 0; i < n; i++) { const g = rng.int(4); let s = 0; for (let j = 0; j < d; j++) { const v = rng.normal() + (plain ? 0 : 2.5 * (((g >> (j & 1)) & 1) - 0.5) * 2); X[i * d + j] = v; s += plain ? 0 : (j % 3 ? 0.5 : -1) * v; } if (y) y[i] = aim === 'class' ? plain ? rng.int(k) : Math.min(k - 1, Math.max(0, Math.floor((s / (d ** 0.5 * 4) + 0.5) * k))) : answer(s + rng.normal()); }
    return { X, y, n, d, classes: aim === 'class' ? main.classes : null, columns: null };
  };
  const odd = !model.needs || main?.picture || main?.shape || ['sequence', 'recommend', 'generation', 'pictures', 'control'].includes(model.task);
  await part('cost', async () => {
    if (!ready) return;
    // the page's table with its settings, and 8,000 rows with the settings that a visitor finds: with groups and an answer in them, and without
    const size = odd ? [] : [Math.min(8000, model.needs.rows[1]), Math.min(Math.max(10, model.needs.features[0]), model.needs.features[1])], far = [];
    const cases = [[main, stageParams, ''], ...(odd ? [] : [[bulk(...size), {}, ', groups'], [bulk(...size, true), {}, ', noise']])];
    for (const way of ways) {
      const dear = [];                                       // how many times too much, for tables of the same size
      for (const [data, params, kind] of cases) {
        globalThis.gc(); const use = () => { const m = process.memoryUsage(); return m.heapUsed + m.arrayBuffers; }, base = use(), speed = slow();
        let peak = 0, seen = 0;
        const r = await go(data, { way, params, share: 0 }, 2500 * speed, () => { if (++seen < 6 || seen % 50 === 0) { globalThis.gc(); peak = Math.max(peak, use() - base); } });
        const where = `cost (${way}, ${data?.n ?? 0} rows${kind})`, says = r.cost.ops / 1e6, speeds = [speed]; let heard = cpu();
        // the speed of the machine changes within seconds when others work on it, so it is measured along the way
        const timed = await go(data, { way, params, share: 0 }, Math.min(20000, Math.max(3000, says / 10)) * speed, () => { if (cpu() - heard > 150) { speeds.push(Math.max(1, bench() / 4.2)); heard = cpu(); } }), after = slow();
        const time = timed.cpu / Math.min(after, ...speeds), least = timed.cpu / Math.max(speed, after), ended = !timed.stopped;      // the longest and the shortest it may take on a free machine
        if (peak > r.cost.bytes + 1e6) no(`${where}: says ${(r.cost.bytes / 1e6).toFixed(1)} MB, the run holds ${(peak / 1e6).toFixed(1)} MB`);
        const work = least - 40;                             // the engine needs some 40 ms to make quick code of it, that is no step of the model
        const over = says / Math.max(20, time);               // below 20 ms the clock says little
        if (ended && time >= 20) far.push(over);
        dear.push({ n: data?.n ?? 0, over: ended ? over : Math.min(over, 10), text: `says ${r.cost.ops.toExponential(1)} steps for ${time.toFixed(0)} ms` });
        if (showAll) shown.push(`cost ${way} ${data?.n ?? 0} × ${data?.d ?? 0}${kind}: says ${says.toFixed(0)} ms, takes ${ended ? '' : 'more than '}${time.toFixed(0)} ms, ${ended ? '' : 'less than '}${over.toPrecision(2)} times`);
        if (work > says) no(`${where}: says ${r.cost.ops.toExponential(1)} steps, but the run takes ${ended ? '' : 'more than '}${least.toFixed(0)} ms. One step is one nanosecond of this processor, so at least ${(work * 1e6).toExponential(1)}`);
      }
      const big = dear.slice(-Math.max(1, cases.length - 1)), least = big.reduce((a, c) => (c.over < a.over ? c : a));     // the longest run of that size counts
      for (const c of [...(odd ? [] : dear.slice(0, 1)), least]) if (c.over > 10) notes.push(`cost (${way}, ${c.n} rows): ${c.text}, that is ${c.over.toFixed(0)} times too much. The server and the studio refuse runs by this number, so count what a run usually needs, not the most it could`);
    }
    if (far.length) facts.push(`cost ${Math.min(...far).toPrecision(2)} to ${Math.max(...far).toPrecision(2)} × the time`);
  });

  // Every choice of every list and both ends of every slider, one setting changed at a time, on a table where the usual run takes 0.3 to 1 s. Two things are told: a promise of less than
  // half the time (such a run is taken on and then cut off by the clock), and one of more than 20 times the time, when the run went all its steps and did not just end early.
  await part('costs', async () => {
    if (!ready) return;
    const most = odd && !main?.n ? 0 : Math.min(200000, model.needs.rows[1], odd ? Math.floor(1e7 / main.d) : Infinity), small = Math.min(most, Math.max(50, model.needs?.rows[0] ?? 0)), d = odd ? 0 : Math.min(Math.max(10, model.needs.features[0]), model.needs.features[1]), kept = new Map();
    const table = (n, plain) => {
      const key = `${n} ${plain}`; if (kept.has(key)) return kept.get(key); if (kept.size > 3) kept.clear();
      let data = main;
      if (!odd) data = bulk(n, d, plain);
      else if (main?.n && n !== main.n) { if (n < main.n && model.task !== 'sequence') data = some(main, n); else { const i = inputOf(main, Int32Array.from({ length: n }, (_, r) => r % main.n)); data = { ...main, X: i.X, y: i.y, n }; goOn(data); } }
      kept.set(key, data); return data;
    };
    /** A longer series is the same one over and over, but its clock (a column that grows from row to row) goes on. */
    function goOn({ X, n }) {
      const { d, n: all } = main;
      for (let j = 0; j < d; j++) {
        let grows = all > 1; for (let r = 1; r < all && grows; r++) grows = main.X[r * d + j] > main.X[(r - 1) * d + j];
        if (grows) { const turn = (main.X[(all - 1) * d + j] - main.X[j]) * (all / (all - 1)); for (let r = all; r < n; r++) X[r * d + j] += Math.floor(r / all) * turn; }
      }
    }
    const promise = (data, way, params) => { const i = inputOf(data); return model.cost({ n: i.n, d: i.d, params: cleanParams(model, params), way, classes: i.classes, look: false }).ops / 1e6; };
    /** A run on the clock, in ms of a free machine: the shortest and the longest it may have taken, and the share of its own steps that it went. */
    const once = async (data, way, params, limit) => {
      const first = slow(), speeds = [first]; let heard = cpu(), share = 1;
      const r = await go(data, { way, params, share: 0 }, limit * first, (f) => { if (f.phase !== 'done' && f.of > 0) share = Math.min(1, f.step / f.of); if (cpu() - heard > 150) { speeds.push(Math.max(1, bench() / 4.2)); heard = cpu(); } }), after = slow();
      return { short: r.cpu / Math.max(first, after), long: r.cpu / Math.min(after, ...speeds), ended: !r.stopped, share };
    };
    /** cost() does not know the world, so the one counts where the run takes longest. */
    const places = model.worlds ? await Promise.all(model.worlds.map((w) => open(w.id))) : null;
    const clock = async (data, way, params, limit) => {
      if (!places) return once(data, way, params, limit);
      let worst = null; for (const place of places) { const t = await once(place, way, params, limit); if (!worst || t.short > worst.short) worst = t; }
      return worst;
    };
    /** Without rows the run is made longer by its rounds. */
    const turns = most ? null : model.params.find((p) => p.kind === 'whole' && ['episodes', 'moves', 'pulls', 'rounds'].includes(p.id) && (p.id !== 'episodes' || !model.params.some((q) => q.id === 'moves')));
    let tried = 0, least = Infinity, top = 0; const refused = [];
    for (const way of ways) {
      let n = odd ? Math.min(main?.n ?? 0, most) : Math.min(2000, most);
      for (let k = 0; k < 5 && n; k++) {                    // a size where the usual run is long enough for the clock
        const t = await clock(table(n, true), way, {}, 3000); if (t.ended && t.long >= 300 && t.long <= 1000) break;
        const next = Math.max(small, Math.min(most, Math.round(n * (t.ended ? Math.max(0.15, Math.min(10, 450 / Math.max(20, t.long))) : 0.2)))); if (next === n) break; n = next;
      }
      const base = turns ? { [turns.id]: turns.def } : {};
      for (let k = 0; k < 5 && turns; k++) {
        const t = await clock(main, way, base, 3000); if (t.ended && t.long >= 300 && t.long <= 1000) break;
        const was = base[turns.id], next = Math.max(turns.min, Math.min(turns.max, Math.round(was * (t.ended ? Math.max(0.15, Math.min(10, 450 / Math.max(20, t.long))) : 0.2)))); if (next === was) break; base[turns.id] = next;
      }
      const plain = odd || (await clock(table(n, true), way, {}, 5000)).short >= (await clock(table(n, false), way, {}, 5000)).short;      // the table that takes longer
      const trials = [[null], ...model.params.filter((p) => !p.ways || p.ways.includes(way)).flatMap((p) => (p.kind === 'choice' ? p.choices.map(([id]) => id) : p.kind === 'switch' ? [true, false] : p.kind === 'text' ? [] : [p.min, p.max]).filter((v) => v !== p.def).map((v) => [p.id, v]))];
      for (const [id, v] of trials) {
        const params = { ...base, ...(id ? { [id]: v } : {}) }; let m = n, data = table(m, plain), says = promise(data, way, params);
        while (m > small && says > 1500) { m = Math.max(small, Math.floor(m / 2)); data = table(m, plain); says = promise(data, way, params); }      // a dear setting gets fewer rows
        while (turns && id !== turns.id && params[turns.id] > turns.min && says > 1500) { params[turns.id] = Math.max(turns.min, Math.floor(params[turns.id] / 2)); says = promise(data, way, params); }
        const limit = Math.min(15000, Math.max(300, says * 10)), cut = limit < says * 10;
        const low = (t) => { const all = !t.ended && cut && t.share > 0.02 ? t.short / t.share : t.short; return all > 120 ? (all - 40) / says : 0; }, high = (t) => (t.ended ? (says / Math.max(20, t.long)) * t.share : 0);
        let t;
        try {
          t = await clock(data, way, params, limit);
          if (low(t) > 2 || high(t) > 20) { const u = await clock(data, way, params, limit); if (low(t) > 2 ? low(u) < low(t) : high(u) < high(t)) t = u; }    // twice, and the milder one counts
        } catch (e) { refused.push(`${id} = ${v}: ${e.message}`); continue; }
        tried++; const ratio = says / Math.max(20, t.long); if (t.ended && t.long >= 20) { least = Math.min(least, ratio); top = Math.max(top, ratio); }
        const text = `${way ?? 'run'}, ${id ? `${id} = ${v}` : 'usual settings'}, ${turns ? `${params[turns.id]} ${turns.id}` : `${data?.n ?? 0} × ${data?.d ?? 0}`}: says ${says.toFixed(0)} ms, takes ${t.ended ? '' : 'more than '}${t.short.toFixed(0)} to ${t.long.toFixed(0)} ms, ${(100 * t.share).toFixed(0)}% of the steps`;
        if (showAll) shown.push(text);
        if (low(t) > 2) { const s = `${text}: ${low(t).toFixed(1)} times too LOW`; no(s); process.send({ alert: s }); } else if (high(t) > 20) notes.push(`${text}: ${high(t).toFixed(0)} times too high`);
      }
    }
    if (refused.length) notes.push(`${refused.length} settings did not run, the first: ${refused[0]}`);
    facts.push(`${tried} settings, ${top ? `promise ${least.toPrecision(2)} to ${top.toPrecision(2)} × the time` : 'all under 20 ms'}`);
  });

  await part('large', async () => {
    if (odd) return;
    const n = Math.min(200000, model.needs.rows[1]), d = Math.min(Math.max(20, model.needs.features[0]), model.needs.features[1]), data = bulk(n, d), told = [];
    for (const way of ways) {
      const speed = slow(), r = await go(data, { way, params: stageParams, share: 0.02 }, 2500 * speed).catch((e) => { no(`${data.n} rows × ${data.d} (${way}): ${e.message}`); return null; });
      if (!r) continue;
      const gap = r.gap / speed;
      if (gap > 1500) no(`${data.n} rows × ${data.d} (${way}): ${(gap / 1000).toFixed(1)} s pass between two frames, it can't be stopped in between. Yield inside the long loop`);
      else if (gap > 500) notes.push(`${data.n} rows × ${data.d} (${way}): ${gap.toFixed(0)} ms between two frames, aim at 250`);
      told.push(`${way} ${r.stopped ? 'over 2.5 s' : `${(r.cpu / speed / 1000).toFixed(2)} s`}`);
    }
    facts.push(`${data.n.toLocaleString('en')} × ${data.d}: ${told.join(', ')}`);
  });

  /** Are the columns of a page's X the points of pictures? Then model.js must know it, as it does on the page: some models keep one scale for all points. */
  async function pictured({ X, d }, code) {
    const digits = /\bload_digits\b/.test(code) ? await loadSet('digits') : null, like = [digits, main].find((s) => (s?.picture || s?.shape) && s.d === d);
    if (!like) return {};
    const top = X.reduce((a, v) => Math.max(a, v), 0);      // 16 in the digits as they are, 1 when the code has divided them
    return { ...(like.picture ? { picture: like.picture } : {}), ...(like.shape ? { shape: like.shape } : {}), most: top > like.most / 2 ? like.most : top };
  }
  await part('code', async () => {
    if (!page?.code) return;
    if (!existsSync(PYTHON)) { notes.push(`no Python at ${PYTHON}, the code of the page was not run`); return; }
    const done = await python([{ name: 'numpy', code: page.code.numpy }, { name: 'library', code: page.code.library }]);
    const { way = ways[0], params = {}, same, near = 1e-6, gives = 'predict' } = page.code, off = [];
    for (const r of done) {
      const where = `code.${r.name}`;
      if (r.error) { no(`${where}: ${r.error}`); continue; }
      for (const w of r.warnings) no(`${where}: Python warns “${w}”`);
      const like = same ?? (model.task === 'clustering' ? 'labels' : 'exact'), classes = r.y && model.needs?.y !== 'number' && (model.needs?.y === 'class' || model.task === 'classification') ? Array.from({ length: Math.max(...r.y) + 1 }, (_, i) => `class ${i + 1}`) : null;
      const table = r.X ? tableOf(r.X, r.y && !Array.isArray(r.y[0]) ? r.y : null, classes) : null, data = table ? { ...table, ...(await pictured(table, page.code[r.name])), ...page.code.data } : main;
      if (!r.X && model.needs) { no(`${where}: the code makes no X`); continue; }
      let run;
      try { run = await go(data, { way, params, share: 0, scoreTrain: true }, 120000); } catch (e) { no(`${where}: model.js can't learn from the X of this code: ${e.message}`); continue; }
      off.push(like === 'score' && typeof r.answer === 'number' ? compare(run.scores.train[gives], r.answer, 'score', near, `${where}, ${gives}`, gives) : compare(askFor(run, gives, data?.X, data?.n), r.answer, like, near, `${where}, ${gives}`, gives));
      if (r.seconds > 20) notes.push(`${where} takes ${r.seconds.toFixed(0)} s`);
    }
    if (off.length) facts.push(`code ${Math.max(...off).toExponential(0)} off`);
  });
  return finish();
  function finish() { process.send({ wrong, notes, facts, shown }, () => process.exit(0)); return new Promise(() => {}); }
}

function python(pieces) {
  return new Promise((done) => {
    const kid = spawn(PYTHON, ['-X', 'utf8', at('scripts/ml/code.py')], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, OMP_NUM_THREADS: '2', OPENBLAS_NUM_THREADS: '2', MKL_NUM_THREADS: '2', PYTHONDONTWRITEBYTECODE: '1' } });
    let out = '', err = '';
    kid.stdout.on('data', (d) => { out += d; }); kid.stderr.on('data', (d) => { err += d; });
    kid.on('exit', () => { try { done(JSON.parse(out.trim().split('\n').pop())); } catch { done(pieces.map((p) => ({ name: p.name, error: `Python ended early: ${err.trim().slice(-400)}` }))); } });
    kid.stdin.end(JSON.stringify(pieces));
  });
}

/* ── core itself ── */
async function core() {
  const wrong = [], ok = (is, what) => { if (!is) wrong.push(what); };
  const [L, D, M, O, F, R, C, { makeRng }] = await Promise.all(['linalg', 'data', 'metrics', 'optim', 'fit', 'run', 'check', 'rng'].map((f) => load(`src/ml/core/${f}.js`)));
  const r = makeRng(7), rnd = (n) => Float64Array.from({ length: n }, () => r.normal()), far = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
  const a = makeRng('x'), b = makeRng('x'); a.next(); ok(a.fork('y').next() === b.fork('y').next(), 'rng: a fork depends on what was drawn before'); ok(makeRng(1).next() !== makeRng(2).next(), 'rng: two seeds give the same');
  ok(new Set(r.some(50, 20)).size === 20 && new Set(r.order(50)).size === 50, 'rng: some or order repeats numbers');
  for (const most of [60, 300, 400, 1200]) for (const times of [0.5, 1, 1.05, 1.5, 2, 3, 4, 10, 40, 1000]) {      // the classes of a table may take turns, and a picture has to show them all
    const n = Math.round(most * times), rows = F.someRows(n, most), k = Math.min(n, most);
    ok(rows.length === k && new Set(rows).size === k && rows[0] === 0 && rows.every((v, i) => v < n && (!i || v > rows[i - 1]) && (n > most || v === i)), `someRows ${most} of ${n}: a row twice, outside or out of order`);
    for (const c of [2, 3, 4, 5, 10]) { const share = Array(c).fill(0); rows.forEach((v) => share[v % c]++); ok(share.every((s) => Math.abs(s / k - 1 / c) < 0.2 && s > 0), `someRows ${most} of ${n}, ${c} classes in turns: ${share}`); }
  }
  {   // who looks at only some rows of a table whose two classes take turns has to see both
    const [S, A, T] = await Promise.all(['ui/studio/facts', 'core/analysis', 'models/_trees/grow'].map((f) => load(`src/ml/${f}.js`))), n = 10000, v = Float64Array.from({ length: 3 * n }, (_, i) => (i % 3 === 1 ? Math.floor(i / 3) % 2 : r.normal()));
    const col = S.valuesOf({ n, values: v, columns: [{ slot: 0 }, { slot: 1 }, { slot: 2 }] }, { slot: 1 }), ones = col.reduce((a, b) => a + b, 0) / col.length;
    ok(Math.abs(ones - 0.5) < 0.05, `the studio sees ${ones} of one class in a column, not one half`);
    ok(S.tellingPair({ X: v, y: Float64Array.from({ length: n }, (_, i) => i % 2), n, d: 3, classes: ['a', 'b'] }).includes(1), 'the studio does not find the column that says everything');
    const walk = A.dependenceOf({ X: v.slice(0, 3 * 240), n: 240, d: 3, column: 0, steps: 3, few: 24, ask: async (X, m) => Float64Array.from({ length: m }, (_, i) => X[3 * i + 1]) }); let e; while (!(e = await walk.next()).done);
    const both = e.value.singles.reduce((a, s) => a + s[0], 0); ok(both > 6 && both < 18, `the curves of single rows show ${both} of one class and ${24 - both} of the other`);
    const N = 400000, { code } = T.tableOf(Float64Array.from({ length: N }, (_, i) => (i % 2 ? 5 + (i % 1000) / 1000 : (i % 1000) / 1000)), N, 1, { bins: 16 }), halves = [0, 1].map((half) => new Set(code.filter((_, i) => i % 2 === half)).size);
    ok(halves.every((s) => s >= 7), `the trees cut the rows of two classes in a large table into ${halves} parts, 8 and 8 would be fair`);
  }
  {   // the small cards of our own tables and the columns in the colours of the answer show every class
    const [{ dotsOf }, { splitOf }, D] = await Promise.all(['ui/model/dots', 'ui/analysis/looked', 'data/index'].map((f) => load(`src/ml/${f}.js`)));
    for (const { id, only } of D.sets) {
      if (only) continue; // not in a browser
      const { y, n, classes } = await D.loadSet(id); if (!y || !classes || classes.length > 12) continue;
      const all = new Set(y).size, seen = new Set(Array.from(dotsOf(n), (r) => y[r])).size; ok(seen === all, `the card of ${id} shows ${seen} of ${all} classes`);
    }
    for (const k of [2, 3, 5]) for (const n of [19000, 40000, 60000, 200000]) {
      const X = Float64Array.from({ length: n }, (_, i) => (i % 97) / 97), y = Int32Array.from(X, (_, i) => i % k), c = { j: 0, n, shape: { edges: [0, 0.25, 0.5, 0.75, 1] } };
      const each = splitOf(c, { X, y, n, d: 1, classes: Array.from({ length: k }, (_, i) => `${i}`) }).map((g) => g.reduce((a, b) => a + b, 0)), sum = each.reduce((a, b) => a + b, 0);
      ok(each.every((v) => Math.abs(v / sum - 1 / k) < 0.05), `a column of ${n} rows in the colours of ${k} classes counts ${each.join(', ')}`);
    }
  }
  for (const [m, n] of [[8, 5], [5, 8], [60, 40], [1, 1], [3, 1], [1, 4], [40, 40]]) {
    const A = rnd(m * n), { U, s, Vt, k } = L.svd(A, m, n), q = L.qr(A, m, n);
    ok(far(L.matMul(U, Float64Array.from(Vt, (v, i) => v * s[Math.floor(i / n)]), m, k, n), A) < 1e-12 && far(L.gram(U, m, k), L.eye(k)) < 1e-12, `svd ${m} × ${n}`);
    ok(far(L.matMul(q.Q, q.R, m, q.k, n), A) < 1e-12 && far(L.gram(q.Q, m, q.k), L.eye(q.k)) < 1e-12, `qr ${m} × ${n}`);
  }
  ok(Math.abs(L.logDet([Math.cos(0.785), -Math.sin(0.785), Math.sin(0.785), Math.cos(0.785)], 2)) < 1e-15, 'logDet of a turn is 0');
  for (const [m, n, r0] of [[20, 9, 3], [9, 20, 3], [60, 30, 30 - 1], [5, 5, 0]]) {        // fewer directions than columns
    const A = L.matMul(rnd(m * Math.max(1, r0)), Float64Array.from(rnd(Math.max(1, r0) * n), (v) => (r0 ? v : 0)), m, Math.max(1, r0), n), { U, s, Vt, k } = L.svd(A, m, n);
    ok(far(L.matMul(U, Float64Array.from(Vt, (v, i) => v * s[Math.floor(i / n)]), m, k, n), A) < 1e-12 && far(L.gram(U, m, k), L.eye(k)) < 1e-12 && far(L.matMul(Vt, L.transpose(Vt, k, n), k, n, k), L.eye(k)) < 1e-12 && s.filter((v) => v > 1e-12 * (s[0] || 1)).length === r0, `svd ${m} × ${n} of rank ${r0}`);
  }
  for (const n of [1, 2, 5, 40]) {
    const A = L.gram(rnd(3 * n * n), 3 * n, n), v = rnd(n), { values, vectors } = L.eigSym(A, n);
    ok(far(L.matMul(L.transpose(vectors, n, n), Float64Array.from(vectors, (x, i) => x * values[Math.floor(i / n)]), n, n, n), A) < 1e-11 * (1 + values[0]), `eigSym ${n}`);
    ok(far(L.matVec(A, L.solveSpd(A, v, n), n, n), v) < 1e-9 && far(L.matVec(A, L.solve(A, v, n), n, n), v) < 1e-9 && far(L.matMul(A, L.inverse(A, n), n, n, n), L.eye(n)) < 1e-9, `solve ${n}`);
    ok(Math.abs(L.logDet(A, n) - values.reduce((t, x) => t + Math.log(x), 0)) < 1e-9, `logDet ${n}`);
    { const B = rnd(n * n), { s } = L.svd(B, n, n), want = s.reduce((t, x) => t + Math.log(x), 0); ok(Math.abs(L.logDet(B, n) - want) < 1e-9 * (1 + Math.abs(want)), `logDet ${n}, not symmetric: ${L.logDet(B, n)}, not ${want}`); }
  }
  ok(L.cholesky(Float64Array.of(1, 2, 2, 1), 2) === null, 'cholesky accepts a matrix that is not positive definite');
  { const A = rnd(150), y = rnd(50); for (let i = 0; i < 50; i++) A[i * 3 + 1] = 2 * A[i * 3]; const s = L.lstsq(A, y, 50, 3); ok(s.rank === 2 && Math.abs(s.x[1] - 2 * s.x[0]) < 1e-12, 'lstsq with dependent columns is not the shortest answer'); }
  for (const [m, n] of [[30, 501], [24, 501], [3, 90]]) { const A = rnd(m * n), y = rnd(m), s = L.lstsq(A, y, m, n); ok(s.rank === m && s.rss >= 0 && s.rss < 1e-20 && far(L.matVec(A, s.x, m, n), y) < 1e-11, `lstsq with ${m} rows and ${n} columns: rank ${s.rank}, rss ${s.rss}`); }
  { const A = rnd(900), y = rnd(300), q = L.gather(3), one = L.gather(3); one.add(A, y, 200); one.add(A, y, 100, 200); q.add(A, y, 200); const on = L.gather(3, { triangle: Array.from(q.triangle()), rows: q.rows }); on.add(A, y, 100, 200); ok(on.rows === 300 && on.solve().x.every((v, i) => v === one.solve().x[i]), 'gather does not go on with the same bits after a pause'); }
  for (const by of [null, Float64Array.from({ length: 103 }, (_, i) => +(i % 10 === 0))]) {
    const s = D.split({ n: 103, share: 0.2, rng: r, by }); ok(s.train.length + s.test.length === 103 && s.test.length === 21 && new Set([...s.train, ...s.test]).size === 103, 'split loses rows');
    ok(D.folds({ n: 103, k: 5, rng: r, by }).flatMap((f) => [...f.test]).sort((x, y) => x - y).every((v, i) => v === i), 'folds lose rows');
  }
  ok(Number.isNaN(M.rocAuc([0, 1, 1, 0], [NaN, 0.9, 0.4, NaN])) && M.rocAuc([0, 1], [-Infinity, Infinity]) === 1, 'rocAuc with NaN or infinite scores');
  ok(M.rocAuc([0, 0, 1, 1], [0.1, 0.4, 0.35, 0.8]) === 0.75 && M.rocAuc([0, 1, 0, 1], [1, 1, 1, 1]) === 0.5, 'rocAuc'); ok(M.adjustedRand([0, 0, 1, 1], [1, 1, 0, 0]) === 1 && Math.abs(M.adjustedRand([0, 0, 1, 1], [0, 0, 1, 2]) - 0.5714285714285714) < 1e-15, 'adjustedRand');
  const rosen = ([x, y], g) => { const e = y - x * x; g[0] = -2 * (1 - x) - 400 * x * e; g[1] = 200 * e; return (1 - x) ** 2 + 100 * e * e; };
  ok(Math.abs(O.last(O.lbfgs(rosen, Float64Array.of(-1.2, 1), { rounds: 200, tol: 1e-10 })).theta[0] - 1) < 1e-8, 'lbfgs does not find the lowest point of Rosenbrock');
  for (const id of ['gd', 'momentum', 'nesterov', 'adagrad', 'rmsprop', 'adam', 'adamw']) {
    const walk = (pause) => { let step = O.makeOptimiser(id, { rate: 0.05, decay: 0.01 }, 3); const x = Float64Array.of(3, -2, 1); for (let i = 0; i < 40; i++) { if (i === pause) { const kept = JSON.parse(JSON.stringify(step.keep(), (_, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v))); step = O.makeOptimiser(id, { rate: 0.05, decay: 0.01 }, 3).back(kept); } step(x, x.map((v, j) => v * (j + 1))); } return x; };
    ok(far(walk(17), walk(-1)) === 0, `optimiser ${id} does not go on the same way after a pause`);
  }
  for (const of of [5, 200, 5000, 100000]) { const keep = F.thin(of, 160); let c = 0; for (let i = 0; i <= of; i++) if (keep(i)) c++; ok(c <= 160 && keep(0) && keep(of), `thin(${of}) shows ${c} steps`); }
  ok(JSON.stringify(F.mergeViews({ plane: { points: { x: [1], y: [2] }, lit: [0] } }, { plane: { points: { c: [3] }, lit: null } })) === '{"plane":{"points":{"x":[1],"y":[2],"c":[3]}}}', 'mergeViews');
  for (const columns of [['width', 'height'], [{ name: 'width', kind: 'number' }, { name: 'height', kind: 'number' }]]) {
    const data = { X: Float64Array.of(1, NaN), n: 1, d: 2, columns, target: { name: 'price', kind: 'number' }, y: Float64Array.of(1), classes: null }, { columns: c, target } = R.inputOf(data);
    ok(c.join() === 'width,height' && target === 'price' && R.problemWith({ needs: { y: 'number', rows: [1, 9], features: [1, 9] } }, data) === 'Row 1 has no number in column height.', 'run.js does not read the names of columns');
  }
  { // the worker's side, with a port made here: a run, rows, a question to the trained model, and the same from what was saved
    const { serve } = await load('src/ml/core/worker.js'), line = (await load('src/ml/models/linear-regression/model.js')).default, heard = [], ears = [];
    const model = { ...line, ask: [{ id: 'at', title: 'At', say: 'At.', fields: [{ id: 'x', label: 'x', kind: 'number', min: 0, max: 9, step: 0.1, def: 2, say: 'x' }], * answer(s, { x }, { params }) { yield { text: `${params.scale}` }; yield { text: F.say(line.predict(s, Float64Array.of(x), 1)[0]) }; } }] };
    const port = { postMessage(m) { heard.push(structuredClone(m)); for (const ear of ears) ear(); } }, wait = (find) => new Promise((done, stop) => { const t = setTimeout(() => stop(new Error(`the worker does not answer: ${JSON.stringify(heard.at(-1))?.slice(0, 200)}`)), 20000), look = () => { const m = heard.find(find); if (m) { clearTimeout(t); done(m); } }; ears.push(look); look(); });
    serve(port, async () => model);
    const X = Float64Array.from({ length: 20 }, (_, i) => i / 2), y = X.map((v) => 3 * v + 1), to = (data) => port.onmessage({ data });
    to({ type: 'start', id: 'a', slug: 'x', options: { data: { X, y, n: 20, d: 1, columns: ['x'], target: 'y' }, way: 'exact', look: true } });
    const { result } = await wait((m) => m.type === 'result' && m.id === 'a');
    to({ type: 'call', id: 'a', ask: 1, part: 'question', args: ['at', { x: 4 }, 1] }); to({ type: 'save', id: 'a', ask: 2 }); to({ type: 'call', id: 'a', ask: 3, part: 'question', args: ['no', {}, 1] });
    const one = await wait((m) => m.ask === 1), { saved } = await wait((m) => m.ask === 2), none = await wait((m) => m.ask === 3);
    to({ type: 'load', id: 'b', slug: 'x', saved: JSON.parse(JSON.stringify(saved)), params: result.params }); await wait((m) => m.type === 'result' && m.id === 'b'); to({ type: 'call', id: 'b', ask: 4, part: 'question', args: ['at', { x: 4 }, 1] });
    const again = await wait((m) => m.ask === 4);
    ok(heard.some((m) => m.type === 'frames') && one.answer?.length === 2 && one.answer[1].text === '13' && JSON.stringify(one.answer) === JSON.stringify(again.answer) && none.type === 'error', `worker: ${JSON.stringify([one, again, none])}`);
  }
  { // a stop in the worker while the code of the model is still on its way, which takes seconds on a slow line: also for a model that says two things before it ends
    const { serve } = await load('src/ml/core/worker.js'), walk = (closing) => ({ slug: 'x', needs: null, params: [], split: 'none', predict: () => null, save: () => null, * train() {
      let i = 0; for (; i < 40; i++) if (yield { phase: 'a', step: i, of: 40, values: {} }) break;
      for (let k = 0; k < closing; k++) yield { phase: 'done', step: i, of: 40, values: {}, say: 'It ended early.' };
      return { at: i };
    } });
    const end = (closing, act) => new Promise((done) => {
      let open, frames = 0; const kind = act === 'none' ? [] : [{ type: act, id: 1 }], port = { postMessage(m) { if (m.type === 'frames') frames += m.frames.length; else done(m.type === 'error' ? `error: ${m.message}` : [m.result.stopped, m.result.steps, frames, m.result.words].join(' ')); } };
      serve(port, () => new Promise((yes) => { open = () => yes(walk(closing)); }));
      port.onmessage({ data: { type: 'start', id: 1, slug: 'x', options: {} } }); for (const data of kind) port.onmessage({ data }); open(); setTimeout(() => done('nothing came'), 400);
    });
    const got = [await end(1, 'stop'), await end(2, 'stop'), await end(1, 'none'), await end(1, 'drop')].join(' | ');
    ok(got === 'user 0 2 It ended early. | user 0 3 It ended early. |  40 41  | nothing came', `a stop before the model is there (stopped, steps, frames, words): ${got}`);
  }
  { // what a run says that was ended early: only a sentence that came after the end was asked for
    const R = await load('src/ml/core/run.js'), plain = { slug: 'x', needs: null, params: [], split: 'none', predict: () => null, save: () => null }, walk = (close) => ({ ...plain, * train() { for (let i = 0; i < 9; i++) if (yield { phase: 'a', step: i, of: 9, values: {}, say: `Step ${i}.` }) break; if (close) yield { phase: 'done', step: 9, of: 9, values: {}, say: 'It ended early.' }; return 1; } });
    const end = async (close, at) => { const run = R.runModel(walk(close)); let k = 0; for await (const _ of run) if (++k === at) run.stop(); const { stopped, words } = await run.result; return `${stopped} ${words}`; };
    const got = [await end(true, 3), await end(false, 3), await end(true, 99)]; ok(got.join(' | ') === 'user It ended early. | user null | null null', `result.words: ${got.join(' | ')}`);
  }
  { // how long the scores may take after a stop: a model that needs 100 ms for 256 rows, on a clock of its own
    const R = await load('src/ml/core/run.js'), n = 20000, data = { X: new Float64Array(n), y: new Float64Array(n), n, d: 1 }; let now = 0, asked = 0;
    const timed = async (when) => {
      asked = 0; let run = null;
      const model = { slug: 'x', task: 'regression', split: 'none', needs: { y: 'number', rows: [1, n], features: [1, 1] }, params: [], save: () => null, * train() { for (let i = 0; i < 3; i++) if (yield { phase: 'a', step: i, of: 3, values: {} }) break; return 1; }, predict(_, X, rows) { now += 100; if (++asked === when) run.stop(); return new Float64Array(rows); } };
      run = R.runModel(model, { data, look: false }); for await (const _ of run) if (when === 0) run.stop(); const r = await run.result; return `${asked} ${Math.ceil(r.scored.train / 256)} ${r.stopped}`;
    };
    performance.now = () => now; let got; try { got = [await timed(-1), await timed(0), await timed(10)].join(' | '); } finally { delete performance.now; }
    ok(got === '79 79 null | 31 31 user | 41 41 user', `scores after a stop (parts asked, parts scored): ${got}`);
  }
  { // the least answer a model can take
    const R = await load('src/ml/core/run.js'), m = { needs: { y: 'number', low: 0, rows: [2, 9], features: [1, 9] } }, of = (...y) => R.problemWith(m, { X: Float64Array.of(1, 2), y: Float64Array.from(y), n: 2, d: 1 });
    ok(of(0, 2) === null && of(3, -1) === 'Row 2 has the answer -1. This model takes only numbers from 0 upwards.', `needs.low: ${of(0, 2)} | ${of(3, -1)}`);
  }
  { // fields of the stage
    for (const [key, view] of [['plane', { points: { x: [1, 2], y: [1, 2], c: [0, -1] }, axes: { x: 'a', y: 'b' }, none: 'Noise' }], ['series', { x: [1, 2], lines: [{ label: 'a', y: [1, 2], mute: true }], rug: [1, 1.5], whole: true }], ['graph', { nodes: [{ id: 1, x: 0, y: 0 }, { id: 2, x: 1, y: 1 }], edges: [[1, 2]], directed: true }], ['pictures', { w: 1, h: 1, count: 2, values: new Uint8Array(2), cols: 1, gap: 0, tone: 'one-sided' }]]) { const w = C.checkView(key, view); ok(!w.length, `checkView ${key}: ${w[0]}`); }
    ok(C.checkView('graph', { nodes: [{ id: 1, x: 0, y: 0 }], edges: [], directed: 'yes' }).length === 1, 'graph.directed must be yes or no');
    { const line = (await load('src/ml/models/linear-regression/page.js')).default, model = (await load('src/ml/models/linear-regression/model.js')).default, told = C.checkPage({ ...line, stage: { ...line.stage, names: { class: 'kind', none: 'not seen yet', classes: ['a'], other: 'b' } } }, { model }).filter((w) => w.includes('stage.names')); ok(told.length === 1 && told[0].includes('other'), `stage.names: ${told.join(' | ')}`); }
    ok(C.checkView('pictures', { w: 1, h: 1, count: 1, values: new Uint8Array(1), tone: 'two-sided' }).length === 1, 'pictures.tone may only be one-sided');
  }
  { // what a model's code reaches for outside itself
    const { outside } = await load('scripts/ml/source.mjs');
    for (const [code, want] of [
      ['const say = "It sees the whole window. Then it fetches (again) the document."; export default { say, window: 3 };', 0], ['// window.scrollTo(0)\nexport const f = ({ window }) => window.length + `a ${window} window. ${Math.max(1, 2)}`;', 0], ['const o = { Date: 1, process: (x) => x }; export const g = (s) => o.process(s.document.a) + o.Date;', 0],
      ['export const f = () => window.scrollTo(0);', 1], ['export const f = () => `${Math.random()}`;', 1], ['export const f = async () => { const a = await fetch("x"); return a; };', 1], ['export const t = Date.now() + performance.now();', 2], ['export const t = new Date();', 1], ['const t = typeof process; export default t;', 1], ['export const t = () => globalThis.document;', 1],
    ]) ok(outside(code).length === want, `source.mjs finds ${outside(code).length}, not ${want}: ${code}`);
  }
  { // which values may stand under a formula
    const { strange } = await load('scripts/ml/signs.mjs'), t = String.raw, f = (tex, signs = []) => ({ tex, signs });
    for (const [key, formula, want] of [
    ['z_1', f(t`z_k = w_k^\top x`), null], ['z_k', f(t`z_{ik} = b_k`), null], ['C_{1,3}', f(t`C_{jk} = \frac1n`), null], ['n_L', f(t`n_l + n_r`), null], ['a_{2}', f(t`a = b`), null],
    ['eta', f(t`\theta - \eta g`), null], ['eta', f(t`\theta - g`), 'eta'], ['dL/dw', f(t`\frac{\partial L}{\partial w_j}`), null], ['dL/dmu_1', f(t`\frac{\partial L}{\partial \mu}`), null], ['dL/dmu_1', f(t`\frac{\partial L}{\partial w}`), 'mu'],
    [t`\partial L/\partial w_{11}`, f(t`\partial L = w_{ij}`), null], ['d', f(t`\lVert x - \mu \rVert`), 'd'], ['d', f(t`x`, [['d', 'number of columns']]), null], ['slope', f(t`s l o p`), 'slope'], ['gain', f(t`\text{gain} = a`), null],
    ['KL', f(t`\mathrm{KL}(q \Vert p)`), null], [t`\text{mean of row 1}`, f(t`\bar K_i`), 'mean of row 1'], ['t', f(t`\text{moved} = x`), 't'], ['K_{t,1}', f(t`K_t = P H`), null], ['V', f(t`\text{softmax}(z)`), 'V'], ['|T|', f(t`R + \alpha |T|`), null], ['m', f(t`\min_w J`), 'm'],
    ]) ok(strange(key, formula) === want, `strange(${key}) under ${formula.tex} gives ${strange(key, formula)}, not ${want}`);
  }
  { // numbers as they are read
    for (const [v, want] of [[-0.0776, '−0.0776'], [216000, '216,000'], [-216000.4, '−216,000'], [999, '999'], [1000, '1,000'], [9999, '9,999'], [10000, '10,000'], [999999, '999,999'], [-4.21e-9, '−4.21·10⁻⁹'], [1.5e12, '1.5·10¹²'], [0, '0'], [-0, '0'], [2027, '2,027']]) ok(F.say(v) === want, `say(${v}) is “${F.say(v)}”, not “${want}”`);
    for (const [text, want] of [['-5 and (-0.5, -2)', '−5 and (−0.5, −2)'], ['k-means, 2027-01-01, x-1, 3-5', 'k-means, 2027-01-01, x-1, 3-5'], ['12000 rows, 216000.55, 0.123456', '12,000 rows, 216,000.55, 0.123456'], ['216,000 of 1,216,000', '216,000 of 1,216,000'], ['16.7 % of 1200 rows, 3\u00a0%, 5%.', '16.7% of 1,200 rows, 3%, 5%.'], ['the rest is 7 % 3', 'the rest is 7 % 3'], ['a=-.5', 'a=−.5'], ['1000 rows, 1/1709, paid -1787.', '1,000 rows, 1/1,709, paid −1,787.'], ['row1164, #1234, 2027-01-01', 'row1164, #1234, 2027-01-01']]) ok(F.readable(text) === want && F.readable(want) === want, `readable(“${text}”) is “${F.readable(text)}”`);
  }
  ok(F.readable('In 1958, and from 1990 to 2026: 2400 sets, 1000 rows, 12000 letters, -1074', { years: true }) === 'In 1958, and from 1990 to 2026: 2,400 sets, 1,000 rows, 12,000 letters, −1,074', `readable with years: ${F.readable('In 1958: 2400', { years: true })}`);
  { // an old and a new number in one sentence
    const told = (text) => C.checkFrame({ phase: 'a', step: 0, of: 1, values: {}, say: text }).wrong;
    for (const [a, b, want] of [[0.5, 0.25, 'goes from 0.5 to 0.25'], [1.7301, 1.7312, 'goes from 1.73 to 1.731'], [1.73012, 1.73021, 'goes from 1.7301 to 1.7302'], [1.730001, 1.730002, 'hardly moves any more, it is 1.73'], [2, 2, 'stays at 2'], [0, 1e-7, 'goes from 0 to 1·10⁻⁷'], [1234.1, 1234.3, 'goes from 1,234.1 to 1,234.3'], [-1, 1, 'goes from −1 to 1'], [216000, 216001, 'goes from 216,000 to 216,001'], [1.7314999, 1.7315001, 'hardly moves any more, it is 1.73'], [1.7249, 1.7255, 'goes from 1.725 to 1.726'], [216000.4, 216000.6, 'hardly moves any more, it is 216,001']]) ok(F.sayPair(a, b) === want, `sayPair(${a}, ${b}) says “${F.sayPair(a, b)}”, not “${want}”`);
    { const both = (v, k) => `(${Array.from(v, (x) => F.say(x, k)).join(', ')})`, of = (a, b) => F.sayPair(a, b, { show: both }); ok(of([1, 2], Float64Array.of(1, 2.5)) === 'goes from (1, 2) to (1, 2.5)' && of([1, 1.7314999], [1, 1.7315001]) === 'hardly moves any more, it is (1, 1.73)' && of([1, 2], [1, 2]) === 'stays at (1, 2)', `sayPair with lists: ${of([1, 2], [1, 2.5])}`); }
    for (let i = 0; i < 400; i++) { const a = r.normal() * 10 ** r.int(9) / 1e4, b = a * (1 + r.normal() * 10 ** -r.int(9)), pair = F.sayPair(a, b), w = told(`The loss ${pair}.`), seen = pair.startsWith('goes') ? pair.slice(10).split(' to ').map((t) => Number(t.replaceAll(',', '').replaceAll('−', '-').replace(/·10([⁻⁰-⁹²³¹]+)$/, (_, e) => `e${Array.from(e, (c) => (c === '⁻' ? '-' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).join('')}`))) : null; ok(!seen || Math.abs(seen[1] - seen[0]) <= 2.000001 * Math.abs(b - a), `sayPair(${a}, ${b}) shows a move that was not there: ${pair}`); ok(!w.length, `check.js refuses sayPair(${a}, ${b}): ${w[0]}`); }
    for (const text of ['It goes from 1.73 to 1.73.', 'Loss from 3 % to 3 % now.', 'It falls from (1, 2) to (1, 2), slowly.', 'From here: a from 1 to 2, b from 3 to 3.']) ok(told(text).length === 1, `check.js lets “${text}” pass`);
    for (const text of ['It goes from 1.7 to 1.73.', 'It goes from 1 to 1e-5.', 'It goes from 1 to 1·10⁻⁵.', 'It goes from 3 to 3−5.', 'It goes from 2 to 20.', 'It shakes from round to round.', 'It goes from 1 to 1,200.']) ok(!told(text).length, `check.js refuses “${text}”: ${told(text)[0]}`);
  }
  for (const v of [0.000123456, 0.000658, 0.0123456, 1.23456789, 98.7654321, 123456.789, 7.7e-9]) ok(!C.checkFrame({ phase: 'a', step: 0, of: 1, values: {}, say: `It is ${F.say(v)}.` }).wrong.length, `check.js refuses the number ${F.say(v)} that say() makes`);
  for (const t of ['0.00012345678', '1.2345678', '0.1234567']) ok(C.checkFrame({ phase: 'a', step: 0, of: 1, values: {}, say: `It is ${t}.` }).wrong.length === 1, `check.js lets ${t} pass`);
  ok(C.checkView('plane', { points: { x: [1], y: [NaN] }, axes: { x: 'a', y: 'b' } }).length === 1 && C.checkView('nothing', {}).length === 1, 'check.js lets a wrong view pass');
  return wrong;
}
