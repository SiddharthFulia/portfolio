// A run over data that never lie in memory as a whole: pieces come one after the other from a source, the model learns from each and lets it go.
// The same in the browser's worker, in Node and in the server's child. Frames and result have the form of run.js.
//   source   { info: { rows, parts, d, classes, columns, target, stats, size? }, next({ pass, part, mix, soon }) → { X, y, n, from | spans } or null, far?, sample? }
//            from: number of the first row among all rows that are used. spans: [[from, n], …] when a piece is put together from several places.
//            null: there is no piece now. Then the run ends with result.paused and goes on later with `resume`.
import { hashOf, makeRng } from './rng.js';
import { takeRows, take } from './data.js';
import { AFTER_STOP, aimOf, cleanParams, judge, runModel, splitOf } from './run.js';
import { rocAuc } from './metrics.js';
import { thin } from './fit.js';

/** The most rows and bytes (as 32-bit numbers) of one piece. */
export const PIECE = { rows: 65536, bytes: 4 * 1024 * 1024 };
/** How many rows are kept for the pictures and the scores: held back and learned from, and the most numbers of both. */
export const KEPT = { held: 20000, seen: 5000, heldNumbers: 400000, seenNumbers: 100000 };

const clock = () => globalThis.performance.now();
const turn = () => new Promise((done) => {
  if (typeof setImmediate === 'function') return setImmediate(done);
  const c = new MessageChannel();
  c.port1.onmessage = () => { c.port1.close(); done(); };
  c.port2.postMessage(0);
});
const memoryNow = () => { const u = globalThis.process?.memoryUsage?.(); return u ? u.heapUsed + u.arrayBuffers : 0; };
const fail = (text, code = 'input', more = {}) => Object.assign(new Error(text), { code, ...more });
const per = (v, context) => (typeof v === 'function' ? v(context) : v);
const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');

/** What a run of this model in pieces will do: { way, params, passes, least, most, exact, mix }. passes: as asked, inside the model's limits. */
export function planOf(model, params = {}, way = null, passes = null) {
  const ways = model.ways ?? [], chosen = ways.some((w) => w.id === way) ? way : ways[0]?.id ?? null, settings = cleanParams(model, params);
  if (!model.stream) return { way: chosen, params: settings, passes: 0, least: 0, most: 0, exact: false, mix: false };
  const context = { params: settings, way: chosen }, [least, most, usual] = per(model.stream.passes, context);
  const exact = per(model.stream.exact, context) ?? false, asked = Number(passes);
  const count = passes !== null && Number.isFinite(asked) ? asked : usual ?? least;
  return { way: chosen, params: settings, passes: Math.min(most, Math.max(least, Math.round(count))), least, most, exact, mix: per(model.stream.mix, context) ?? (!exact && splitOf(model) !== 'time') };
}
/** How many passes will ask for pieces when the source is far away (server, card). Held-out rows are kept on the way, so there is no extra pass for the scores. */
export const passesOf = (model, params, way, passes = null) => planOf(model, params, way, passes).passes;

/** unit(row) → 0 … 2³²−1, the same for the same seed and row in every pass. Rows below share · 2³² are held back. */
export function rowHash(seed) {
  const key = hashOf(`${seed}/held`);
  return (row) => {
    let h = (Math.imul(row % 4294967296 | 0, 0x9e3779b1) ^ key) + Math.floor(row / 4294967296) | 0;
    h ^= h >>> 16; h = Math.imul(h, 0x21f0aaad);
    h ^= h >>> 15; h = Math.imul(h, 0x735a2d97);
    return (h ^ (h >>> 15)) >>> 0;
  };
}

// ── what has to outlive a pause ──
const KINDS = { f64: Float64Array, f32: Float32Array, i32: Int32Array, u32: Uint32Array, u16: Uint16Array, u8: Uint8Array };
const toText = (a) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); if (globalThis.Buffer) return Buffer.from(b.buffer, b.byteOffset, b.length).toString('base64'); let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(t); };
const toBytes = (t) => { if (globalThis.Buffer) { const b = Buffer.from(t, 'base64'); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
/** Anything made of plain values and typed arrays as JSON, to the last bit (NaN and infinity too). unpack is the way back. */
export function pack(v) {
  if (typeof v === 'number' && !Number.isFinite(v)) return { $n: String(v) };
  if (Object.is(v, -0)) return { $n: '-0' };
  if (v === null || typeof v !== 'object') return v;
  if (ArrayBuffer.isView(v)) { const k = Object.keys(KINDS).find((id) => v instanceof KINDS[id]); if (!k) throw new Error('This kind of array can not be kept.'); return { $a: k, b: toText(v) }; }
  if (Array.isArray(v)) return v.map(pack);
  const out = {};
  for (const k in v) if (v[k] !== undefined && typeof v[k] !== 'function') out[k] = pack(v[k]);
  return out;
}
export function unpack(v) {
  if (v === null || typeof v !== 'object') return v;
  if (v.$n !== undefined) return Number(v.$n);
  if (v.$a !== undefined) return new KINDS[v.$a](toBytes(v.b));
  if (Array.isArray(v)) return v.map(unpack);
  const out = {};
  for (const k in v) out[k] = unpack(v[k]);
  return out;
}

// a growing heap of rows that were picked by their hash: X, y and the number of each
function basket(d, most, Kind, kept = null) {
  const X = new Kind(most * d), y = new Float64Array(most), number = new Float64Array(most);
  let n = 0;
  if (kept) { X.set(kept.X); y.set(kept.y); number.set(kept.number); n = kept.number.length; }
  return {
    get n() { return n; }, bytes: X.byteLength + 16 * most,
    put(from, at, value, row) { if (n >= most) return; for (let j = 0, o = n * d; j < d; j++) X[o + j] = from[at + j]; y[n] = value; number[n++] = row; },
    keep: () => ({ X: X.slice(0, n * d), y: y.slice(0, n), number: number.slice(0, n) }),
    X, y, number,
  };
}

/** Scores that are added up piece by piece: add(y, p, P, n), end() → { scores, confusion, rows }. The same numbers as judge() of run.js. */
export function makeTally(kind, classes, expected = 0) {
  const M = kind === 'class' ? new Float64Array(classes * classes) : null, two = classes === 2, binned = expected > 2e6;
  let n = 0, mean = 0, spread = 0, squares = 0, sizes = 0, logs = 0, sure = false;
  const BINS = 1 << 18, ones = two && binned ? new Float64Array(BINS) : null, zeros = two && binned ? new Float64Array(BINS) : null;
  let score = two && !binned ? new Float64Array(4096) : null, real = two && !binned ? new Uint8Array(4096) : null;
  return {
    add(y, p, P, rows) {
      if (kind === 'number') {
        for (let i = 0; i < rows; i++) { const e = y[i] - p[i], f = y[i] - mean; squares += e * e; sizes += Math.abs(e); mean += f / (n + i + 1); spread += f * (y[i] - mean); }
      } else if (kind === 'class') {
        for (let i = 0; i < rows; i++) M[y[i] * classes + p[i]]++;
        if (P) {
          sure = true;
          for (let i = 0; i < rows; i++) logs -= Math.log(Math.min(1, Math.max(1e-15, P[i * classes + y[i]])));
          if (two && binned) for (let i = 0; i < rows; i++) (y[i] > 0 ? ones : zeros)[Math.min(BINS - 1, Math.max(0, Math.floor(P[i * 2 + 1] * BINS)))]++;
          else if (two) {
            if (n + rows > score.length) { const size = Math.max(n + rows, 2 * score.length), a = new Float64Array(size), b = new Uint8Array(size); a.set(score); b.set(real); score = a; real = b; }
            for (let i = 0; i < rows; i++) { score[n + i] = P[i * 2 + 1]; real[n + i] = y[i]; }
          }
        }
      }
      n += rows;
    },
    end() {
      const scores = {};
      if (kind === 'number' && n) Object.assign(scores, { r2: spread > 0 ? 1 - squares / spread : squares === 0 ? 1 : 0, rmse: Math.sqrt(squares / n), mae: sizes / n });
      if (kind === 'class' && n) {
        let hit = 0, f1 = 0, seen = 0;
        for (let c = 0; c < classes; c++) {
          let said = 0, truth = 0;
          for (let o = 0; o < classes; o++) { said += M[o * classes + c]; truth += M[c * classes + o]; }
          hit += M[c * classes + c];
          if (said + truth) { seen++; f1 += (2 * M[c * classes + c]) / (said + truth); }
        }
        scores.accuracy = hit / n; scores.f1 = f1 / seen;
        if (sure) {
          scores.logLoss = logs / n;
          if (two && !binned) scores.auc = rocAuc(real.subarray(0, n), score, n);
          else if (two) { let below = 0, pairs = 0, a = 0; for (let b = 0; b < BINS; b++) { pairs += ones[b] * (below + zeros[b] / 2); below += zeros[b]; a += ones[b]; } scores.auc = pairs / (a * below); }
        }
      }
      for (const k in scores) if (!Number.isFinite(scores[k])) delete scores[k];
      return { scores, confusion: M, rows: n };
    },
  };
}

/** A source out of pieces that somebody else brings (the server's child): info as above, next({ pass, part }) → piece or null, may take as long as it needs. */
export const piecesFrom = ({ info, next, ...rest }) => ({ far: true, ...rest, info, next });

/** The largest number of rows out of a sample that this model can take, by its own limits and costs. */
export function rowsFor(model, { n, d, params, way, classes, look = true, bytes = 150e6, ops = 3e10, share = 0.2 }) {
  const held = splitOf(model) === 'none' ? 0 : share, fits = (k) => { const c = model.cost?.({ n: Math.ceil(k * (1 - held)), d, params, way, classes, look }); return !c || (c.bytes <= bytes && c.ops <= ops); };
  let low = Math.min(n, model.needs?.rows?.[0] ?? 1), high = Math.min(n, model.needs?.rows?.[1] ?? n);
  if (fits(high)) return high;
  while (high - low > 1) { const mid = (low + high) >> 1; if (fits(mid)) low = mid; else high = mid; }
  return low;
}

/**
 * runStream(model, source, options) → a run: `for await (const frame of run)`, run.stop(), run.pause() (ends at the next border of a piece, result.paused goes into
 * `resume` later), run.hold() and run.go() (wait in place), run.keep(), `await run.result`.
 * options: params, way, seed, passes, share 0.2, look, show, budget { ms, bytes }, resume { keep }, scoreAll (one more pass for all held-out rows; not when far),
 * onFrame, onReport(report), onKeep(keep) with keepEvery ms.
 */
export function runStream(model, source, { params = {}, way = null, seed = 1, passes = null, share = 0.2, look = false, show = [0, 1], budget = {}, resume = null, scoreAll = !source.far,
  onFrame = null, onReport = null, onKeep = null, keepEvery = 20000 } = {}) {
  const saved = resume?.keep ?? resume, { ms = Infinity, bytes = Infinity } = budget;
  let why = null, leave = false, gate = null, open = null, started = false, settle, refuse, keepNow = null;
  let limit = Infinity, inner = null;              // limit: when the scores have to end after a stop by the visitor. inner: the run over a sample
  const promise = new Promise((yes, no) => { settle = yes; refuse = no; });
  promise.catch(() => {});
  const waiting = async () => { while (gate && !why && !leave) await gate; };
  const release = () => { const f = open; gate = open = null; f?.(); };
  const halt = (reason = 'user') => { why ??= reason; if (reason === 'user') limit = Math.min(limit, clock() + AFTER_STOP); inner?.stop(reason); release(); };

  async function* frames() {
    const { info } = source, { rows, d, parts, stats = null } = info, k = Array.isArray(info.classes) ? info.classes.length : info.classes ?? 0;
    const plan = planOf(model, saved?.params ?? params, saved?.way ?? way, saved?.passes ?? passes);
    if (!model.stream) { yield* fromSample(plan); return; }
    if (saved && (saved.v !== 1 || saved.slug !== model.slug || saved.d !== d || saved.rows !== rows || saved.parts !== parts)) throw fail('What was kept belongs to other data or another model. Start the training from the beginning.', 'resume');
    const problem = problemOf(model, { rows, d, k, y: info.target, stats });
    if (problem) throw fail(problem);
    const chance = saved?.seed ?? seed, part0 = saved?.share ?? share, rng = makeRng(chance), part = model.stream, aim = aimOf(model, { classes: k }), low = aim === 'number' ? model.needs.low ?? -Infinity : -Infinity;
    const how = splitOf(model), back = how === 'none' ? 0 : Math.min(0.9, Math.max(0, part0)), cutRow = how === 'time' ? Math.max(1, Math.round(rows * (1 - back))) : Infinity;
    const names = Array.isArray(info.classes) ? info.classes : Array.from({ length: k }, (_, i) => `Class ${i + 1}`), columns = (info.columns ?? []).map((c) => c?.name ?? c);
    const titles = columns.length === d ? columns : Array.from({ length: d }, (_, j) => `x${j + 1}`), target = info.target?.name ?? info.target ?? 'y';
    const { passes: all } = plan, most = Math.max(1, Math.min(PIECE.rows * 2, info.size ?? PIECE.rows)), atOnce = per(part.rows, { d, classes: k, params: plan.params, way: plan.way })?.[1] ?? Infinity, cuts = Math.max(1, Math.ceil((most * (1 - back)) / atOnce));
    const of = all * parts * cuts, shown = look ? thin(of, 300) : () => true;
    const at2 = [Math.min(show[0], Math.max(0, d - 1)), Math.min(show[1] ?? 1, Math.max(0, d - 1))];

    // rows that stay: held-out ones for the scores, and some of the others for the pictures. A smaller threshold of the same hash, so every row has the same chance
    const unit = rowHash(chance), FULL = 4294967296, room = source.far ? 2 : 1;
    const heldAll = how === 'time' ? rows - cutRow : rows * back, seenAll = rows - heldAll;
    const heldMost = Math.min(KEPT.held, Math.floor((KEPT.heldNumbers * room) / d)), seenMost = Math.min(back ? KEPT.seen : KEPT.held, Math.floor(((back ? KEPT.seenNumbers : KEPT.heldNumbers) * room) / d));
    const heldShare = heldAll > 0 ? Math.min(1, heldMost / heldAll) : 0, seenShare = Math.min(1, seenMost / Math.max(1, seenAll));
    const space = (want, whole) => Math.min(Math.ceil(whole + 6 * Math.sqrt(whole) + 8), Math.ceil(want + 6 * Math.sqrt(want) + 8));
    const Kind = source.far ? Float32Array : Float64Array, old = saved ? unpack(saved.kept) : null;
    const held = basket(d, space(heldMost, heldAll), Kind, old?.held), seen = basket(d, space(seenMost, seenAll), Kind, old?.seen);
    const heldTop = how === 'time' ? 0 : back * FULL, heldCut = how === 'time' ? heldShare * FULL : heldTop * heldShare, seenCut = heldTop + (FULL - heldTop) * seenShare;

    const context = { d, classes: k, names, columns: titles, target, params: plan.params, way: plan.way, stats, bytes, rows: Math.round(seenAll), parts, passes: all, steps: of, look, show: at2, sample: look ? source.look?.() ?? null : null };
    let state, spot = 0, values = saved?.values ?? null, step = 0, learned = 0, worked = saved?.ms ?? 0, count = 0, now = saved?.phase ?? 'read';       // spot: the pieces that are done; now: the phase
    if (saved) { spot = saved.at[0] * parts + saved.at[1]; state = part.back(unpack(saved.model), { ...context, rng: rng.fork('begin') }); learned = saved.learned; step = spot * cuts; }
    else state = part.begin({ ...context, rng: rng.fork('begin') });
    let begin = clock(), last = begin, keptAt = begin;
    const time = () => worked + clock() - begin;
    keepNow = () => ({ v: 1, slug: model.slug, way: plan.way, params: plan.params, seed: chance, share: part0, passes: all, d, rows, parts, at: [Math.floor(spot / parts), spot % parts], done: spot % parts ? report.sums() : [0, 0], learned, phase: now, values, ms: Math.round(time()), model: pack(part.keep(state)), kept: pack({ held: held.keep(), seen: seen.keep() }) });

    const report = reporter({ onReport, source, rows, parts, passes: all, extra: () => held.bytes + seen.bytes + (X?.byteLength ?? 0), time, done: () => step / of, from: saved });
    let X = null, y = null;
    const frameOf = (found) => {
      const f = { phase: now = found?.phase ?? now, step, of, values: found?.values ?? values ?? {} };
      if (look) { for (const key of ['say', 'eq', 'put', 'views']) if (found?.[key] !== undefined) f[key] = found[key]; f.say ??= `${many(learned)} rows are learned so far.`; }
      return f;
    };
    const send = function* (frame) { count++; onFrame?.(frame); if (yield frame) halt(); };

    if (!saved) {
      const first = part.first?.(state, { ...context, rng: rng.fork('first') });
      if (look || first?.phase) yield* send(frameOf({ ...first, say: first?.say ?? `${many(rows)} rows wait in ${many(parts)} ${parts === 1 ? 'piece' : 'pieces'}. They are read one after the other.` }));
    } else if (look) {
      // whoever looks may have closed the page since: the picture that all later frames only change comes once more
      const first = part.first?.(state, { ...context, rng: rng.fork('first') }), views = first?.views;
      yield* send(frameOf({ phase: now === 'read' ? first?.phase : now, say: `The training goes on after the pause. ${many(learned)} rows are learned already.`, ...(views ? { views } : {}) }));
    }

    for (; spot < all * parts; spot++) {
      const pass = Math.floor(spot / parts), place = spot % parts;
      await waiting();
      if (why || leave) break;
      report.tell({ pass, number: place, state: 'reading' });
      const next = spot + 1, soon = next < all * parts ? { pass: Math.floor(next / parts), part: next % parts } : null;
      let piece;
      try { piece = await source.next({ pass, part: place, mix: plan.mix, soon, seed: chance }); } catch (e) { if (why) break; const keep = keepNow(); throw Object.assign(e, { paused: { at: keep.at, keep } }); }
      if (!piece) { leave = true; break; }
      await waiting();
      if (why || leave) break;
      const { n } = piece, size = piece.bytes ?? n * (d + 1) * 4;
      if (!X || X.length < n * d) { X = new Float64Array(n * d); y = new Float64Array(n); }
      report.tell({ pass, number: place, rows: n, bytes: size, state: 'learning' });
      // the rows that are held back step aside, the others move together
      let m = 0, i = 0;
      const gather = pass === 0, from = piece.X, answers = piece.y;
      for (const [row0, long] of piece.spans ?? [[piece.from, n]]) {
        for (let r = 0; r < long; r++, i++) {
          const row = row0 + r, h = unit(row), p = i * d, v = answers ? answers[i] : 0;
          if (v < low) throw fail(`Row ${many(row + 1)} has the answer ${Number(v.toPrecision(6))}. This model takes only numbers from ${low} upwards.`);
          if (row >= cutRow || h < heldTop) { if (gather && h < heldCut) held.put(from, p, v, row); continue; }
          if (gather && h < seenCut) seen.put(from, p, v, row);
          for (let j = 0, o = m * d; j < d; j++) X[o + j] = from[p + j];
          y[m++] = v;
        }
      }
      for (let cut = 0; cut < cuts && !why; cut++) {
        const a = Math.floor((m * cut) / cuts), b = Math.floor((m * (cut + 1)) / cuts), size2 = b - a, end = place === parts - 1 && cut === cuts - 1, visible = look && shown(step + 1);
        const found = size2 > 0 || end ? part.piece(state, { X: X.subarray(a * d, b * d), y: answers ? y.subarray(a, b) : null, n: size2 },
          { pass, passes: all, part: place, of: parts, cut, cuts, last: end, step, steps: of, look: visible, rows: learned, rng: rng.fork(`piece ${pass} ${place} ${cut}`) }) : null;
        learned += size2; step++;
        if (found?.values) values = found.values;
        for (const key in values ?? {}) if (Number.isNaN(values[key]) || Math.abs(values[key]) === Infinity) throw fail('The numbers ran away: the steps are too long for these data. Take a smaller rate, or bring the columns to one scale.', 'numbers');
        if (!look || (visible && found)) yield* send(frameOf(found));
        if (time() > ms) why ??= 'time';
        if (bytes < Infinity && memoryNow() > bytes) why ??= 'memory';
        if (cut + 1 < cuts && clock() - last > 12) { await turn(); last = clock(); await waiting(); }
      }
      report.tell({ pass, number: place, rows: n, bytes: size, state: 'released' });
      report.piece(pass, place, n, size);
      if (why) break;
      if (clock() - last > 12) { await turn(); last = clock(); }
      if (onKeep && clock() - keptAt > keepEvery) { spot++; onKeep(keepNow()); spot--; keptAt = clock(); }
    }
    const took = time(), common = { slug: model.slug, way: plan.way, params: plan.params, seed: chance, passes: all, steps: step, frames: count, values, ms: took };
    if (leave && !why) {
      const keep = keepNow();
      report.end('pause');
      settle({ ...common, stopped: 'pause', paused: { at: keep.at, keep } });
      return;
    }
    if (!learned) throw fail('The run was stopped before there was a result.', why ?? 'model');
    state = part.end(state, context) ?? state;
    keepNow = null;

    // ── the scores ──
    const scoring = { until: clock() + Math.min(20000, Math.max(2000, ms)), rng: rng.fork('score'), stopped: () => clock() > limit || (why !== null && why !== 'time' && why !== 'user') };
    const H = inOrder(held, d), S = inOrder(seen, d), input = (B) => ({ X: B.X, y: info.target ? B.y : null, n: B.n, d, classes: k });
    const whole = heldShare >= 1 || H.n >= heldAll;
    let test = back > 0 && H.n ? await judge(model, state, input(H), scoring) : null;
    const held2 = test && { rows: test.rows, predictions: test.predictions, proba: test.proba, confusion: test.confusion };
    if (test && !whole && scoreAll && !why && model.predict) {
      const tally = makeTally(aim, k, heldAll);
      report.phase('score');
      for (let p = 0; p < parts; p++) {
        await waiting();
        if (why || leave) break;
        report.tell({ pass: all, number: p, state: 'reading' });
        const away = how === 'time' ? (row) => row >= cutRow : (row) => unit(row) < heldTop;
        const piece = await source.next({ pass: all, part: p, mix: false, soon: p + 1 < parts ? { pass: all, part: p + 1 } : null, seed: chance, only: away });
        if (!piece) break;
        report.tell({ pass: all, number: p, rows: piece.n, bytes: piece.bytes ?? 0, state: 'learning' });
        let m = 0;
        if (piece.picked) { m = piece.n; if (!X || X.length < m * d) { X = new Float64Array(m * d); y = new Float64Array(m); } X.set(piece.X.subarray(0, m * d)); y.set(piece.y.subarray(0, m)); } else {
          if (!X || X.length < piece.n * d) { X = new Float64Array(piece.n * d); y = new Float64Array(piece.n); }
          let i = 0;
          for (const [row0, size] of piece.spans ?? [[piece.from, piece.n]]) for (let r = 0; r < size; r++, i++) if (away(row0 + r)) { for (let j = 0; j < d; j++) X[m * d + j] = piece.X[i * d + j]; y[m++] = piece.y[i]; }
        }
        for (let a = 0; a < m; a += 1024) {
          const now = Math.min(1024, m - a), part2 = X.subarray(a * d, (a + now) * d);
          tally.add(y.subarray(a, a + now), model.predict(state, part2, now), aim === 'class' && model.proba ? model.proba(state, part2, now) : null, now);
          if (clock() - last > 12) { await turn(); last = clock(); if (why) break; }       // a slow model: a stop is heard within a piece
        }
        report.tell({ pass: all, number: p, rows: piece.n, state: 'released' });
        report.piece(all, p, piece.rows ?? piece.n, piece.bytes ?? 0);
        if (clock() - last > 12) { await turn(); last = clock(); }
      }
      const sum = tally.end();
      if (sum.rows > test.rows) test = { scores: { ...test.scores, ...sum.scores }, confusion: sum.confusion, rows: sum.rows };
    }
    const train = S.n ? await judge(model, state, input(S), scoring) : null;
    report.end('done');

    // the rows that were kept, in the order of the file, as a data set like any other: everything that reads a result of run.js works on it
    const both = merge(S, H, d);
    const cost = model.cost?.({ n: Math.min(most, rows), d, params: plan.params, way: plan.way, classes: k, look }) ?? { ops: 0, bytes: 0 };
    settle({
      ...common, stopped: why, n: { train: Math.round(seenAll), test: Math.round(heldAll) }, learned, d, classes: k, cost, state,
      data: { id: info.id ?? 'stream', title: info.title ?? 'A sample of all rows', X: both.X, y: info.target ? both.y : null, n: both.n, d, columns: info.columns ?? titles, names: titles, target: info.target ?? null, classes: Array.isArray(info.classes) ? info.classes : null, numbers: both.number },
      rows: { train: both.first, test: both.second },
      scores: { train: train?.scores ?? {}, test: test?.scores ?? null }, scored: { train: train?.rows ?? 0, test: test?.rows ?? 0 },
      held: held2, seen: train && { rows: train.rows, predictions: train.predictions, proba: train.proba, confusion: train.confusion },
      stream: { rows, parts, passes: all, exact: plan.exact, sampled: false, allScored: whole || (test?.rows ?? 0) > H.n, confusion: test?.confusion ?? null },
      recipe: source.recipe ?? null, columns: source.used ?? null,
      save: () => model.save(state), predict: (A, n) => model.predict(state, A, n), proba: model.proba ? (A, n) => model.proba(state, A, n) : null,
    });

  }

  // a model that can't learn in pieces: a fair sample of the file, as many rows as it can take
  async function* fromSample(plan) {
    const { info } = source, whole = source.sample?.();
    if (!whole?.n) throw fail('This model can\'t learn in pieces, and there is no sample of these data.');
    const k = Array.isArray(info.classes) ? info.classes.length : 0, n = rowsFor(model, { n: whole.n, d: info.d, params: plan.params, way: plan.way, classes: k, look, share, ...(bytes < Infinity ? { bytes } : {}) });
    const rng = makeRng(seed), rows = n < whole.n ? rng.fork('sample').some(whole.n, n).sort() : null;
    const X = rows ? takeRows(whole.X, info.d, rows) : whole.X, y = whole.y && (rows ? take(whole.y, rows) : whole.y), number = rows ? take(whole.number, rows) : whole.number;
    const data = { id: info.id ?? 'sample', title: info.title ?? 'A sample of all rows', X, y: info.target ? y : null, n, d: info.d, columns: info.columns, names: (info.columns ?? []).map((c) => c?.name ?? c), target: info.target ?? null, classes: info.classes ?? null, numbers: number };
    const unit = rowHash(seed), how = splitOf(model), train = [], test = [];
    if (how !== 'none' && share > 0) { for (let i = 0; i < n; i++) ((how === 'time' ? i >= Math.round(n * (1 - share)) : unit(number[i]) < share * 4294967296) ? test : train).push(i); }
    const parts = test.length && train.length ? { train: Int32Array.from(train), test: Int32Array.from(test) } : null;
    const names = data.columns?.map((c) => c?.name ?? c);
    inner = runModel(model, { data: { ...data, columns: names, target: info.target?.name ?? info.target ?? null }, params: plan.params, way: plan.way, seed, look, show, budget, onFrame, rows: parts });
    if (why) inner.stop(why);                      // from here on halt() tells it at once, in the middle of its scores too
    for await (const frame of inner) { await waiting(); if (leave) inner.stop('pause'); yield frame; }
    const result = await inner.result;
    settle({ ...result, data, recipe: source.recipe ?? null, columns: source.used ?? null, passes: 0, learned: result.n.train, stream: { rows: info.rows, parts: info.parts, passes: 0, exact: false, sampled: true, used: n } });
  }

  const walk = async function* () { try { yield* frames(); } catch (e) { refuse(e); throw e; } finally { refuse(fail('The run was left before its end.', 'left')); source.rest?.(); } };
  const begin = () => { if (started) throw new Error('A run can be walked through once.'); started = true; return walk(); };
  return {
    stop: halt,
    pause() { leave = true; release(); source.hurry?.(); },
    hold() { gate ??= new Promise((done) => { open = done; }); },
    go: release,
    get held() { return gate !== null; },
    keep: () => keepNow?.() ?? null,
    [Symbol.asyncIterator]: begin,
    get result() { if (!started) { const it = begin(); (async () => { while (!(await it.next()).done); })().catch(() => {}); } return promise; },
  };
}

/** What is wrong with these data for this model, in one sentence, or null. From the counts alone, so it is known before the first piece: y = the target or null, k = classes, stats as in info. */
export function problemOf(model, { rows, d, k = 0, y, stats = null }) {
  const { needs } = model;
  if (!needs) return 'This model needs no data, so there is nothing to read in pieces.';
  const [thin1, wide] = needs.features ?? [1, Infinity], name = y?.name ? `“${String(y.name).slice(0, 60)}”` : 'the column to predict';
  if (rows < (needs.rows?.[0] ?? 1)) return `This model needs at least ${needs.rows[0]} rows, here are ${rows}.`;
  if (d < thin1) return `This model needs at least ${thin1} columns, here ${d === 1 ? 'is 1' : `are ${d}`}.`;
  if (d > wide) return `This model takes at most ${wide} columns, here are ${d}.`;
  if (needs.y !== 'none' && !y) return needs.y === 'class' ? 'This model needs a column with the class of each row.' : 'This model needs a column with the number to predict.';
  if (needs.y === 'class' && k < 2) return k ? 'This model needs at least two classes.' : `This model predicts classes, and ${name} holds numbers. Choose a column with classes.`;
  if (needs.y === 'number' && k > 0) return `This model predicts a number, and ${name} holds classes. Choose a column with numbers.`;
  const least = stats?.target?.min;
  if (needs.y === 'number' && least < needs.low) return `The smallest answer in ${name} is ${Number(least.toPrecision(6))}. This model takes only numbers from ${needs.low} upwards.`;
  return null;
}

const inOrder = (b, d) => {
  const { n } = b, order = Int32Array.from({ length: n }, (_, i) => i).sort((p, q) => b.number[p] - b.number[q]);
  return { X: takeRows(b.X, d, order), y: take(b.y, order), number: take(b.number, order), n };
};
function merge(a, b, d) {
  const n = a.n + b.n, X = new Float64Array(n * d), y = new Float64Array(n), number = new Float64Array(n), first = new Int32Array(a.n), second = new Int32Array(b.n);
  for (let i = 0, p = 0, q = 0; i < n; i++) {
    const left = q >= b.n || (p < a.n && a.number[p] < b.number[q]), from = left ? a : b, r = left ? p : q;
    for (let j = 0; j < d; j++) X[i * d + j] = from.X[r * d + j];
    y[i] = from.y[r]; number[i] = from.number[r];
    if (left) first[p++] = i; else second[q++] = i;
  }
  return { X, y, number, n, first, second };
}

// Ten times a second at the most: where the run is, how quick it is, and which pieces are in memory
function reporter({ onReport, source, rows, parts, passes, extra, time, done, from = null }) {
  const now = new Map(), gone = [], marks = [];
  // after a pause the counts of this pass go on where they were
  let phase = 'train', sent = 0, [pass, piece] = from?.at ?? [0, 0], [inPass, bytesIn] = from?.done ?? [0, 0], allRows = 0, allBytes = 0;
  const key = (p) => `${p.pass}/${p.number}`;
  const show = (force = false) => {
    const t = clock();
    if (!onReport || (!force && t - sent < 100)) return;
    sent = t;
    marks.push([t, allRows, allBytes]);
    while (marks.length > 2 && t - marks[0][0] > 3000) marks.shift();
    const [t0, r0, b0] = marks[0], dt = (t - t0) / 1000, share = done();
    onReport({
      phase, pass, passes, piece, pieces: parts, rows: inPass, rowsAll: rows, bytes: bytesIn, bytesAll: source.info.bytes ?? null,
      rowsPerSecond: dt > 0 ? (allRows - r0) / dt : 0, bytesPerSecond: dt > 0 ? (allBytes - b0) / dt : 0, msLeft: share > 0 && phase === 'train' ? (time() / share) * (1 - share) : null,
      memory: (source.held?.() ?? 0) + extra(), piecesNow: [...now.values(), ...gone],
    });
  };
  const tell = (p) => {
    const old = now.get(key(p)) ?? { rows: 0, bytes: 0 }, next = { pass: p.pass, number: p.number, rows: p.rows ?? old.rows, bytes: p.bytes ?? old.bytes, state: p.state };
    if (p.state === 'released') { now.delete(key(p)); gone.unshift(next); if (gone.length > 6) gone.pop(); } else if (!(p.state === 'reading' && now.has(key(p)))) now.set(key(p), next);
    show();
  };
  if (onReport) source.onPiece = tell;
  return {
    tell, phase(p) { phase = p; show(true); },
    piece(p, number, n, bytes) { if (p !== pass) { pass = p; inPass = bytesIn = 0; } piece = number + 1; inPass += n; bytesIn += bytes; allRows += n; allBytes += bytes; show(); },
    sums: () => [inPass, bytesIn],
    end(how) { phase = how === 'pause' ? phase : 'done'; now.clear(); show(true); },
  };
}

/**
 * What is wrong with the `stream` part of a model: a list of sentences. Each way learns a small made set several times: twice the same, with a pause in the middle,
 * with somebody who looks (every frame through checkFrame, after the pause from an empty page), and once so that the last call of a pass has no rows.
 * page: page.js of the model, then the phases and formulas of the frames have to stand there.
 */
export async function checkStream(model, { page = null } = {}) {
  const wrong = [], { stream, needs } = model;
  if (!stream) return wrong;
  const { checkFrame } = await import('./check.js'), told = new Set(), no = (m) => { if (!wrong.includes(m)) wrong.push(m); };
  // the same model, but every piece is compared with itself before and after
  const same = (a, b) => a.every((v, i) => Object.is(v, b[i]));
  const strict = { ...model, stream: { ...stream, piece(s, p, c) { const X = p.X.slice(), y = p.y?.slice(), found = stream.piece(s, p, c); if (!same(X, p.X) || (y && !same(y, p.y))) no(`stream: piece() changes the rows it gets`); return found; } } };
  const d = Math.max(2, needs?.features?.[0] ?? 1), n = Math.max(600, 2 * (needs?.rows?.[0] ?? 1)), math = page?.math?.map((m) => m.id) ?? null;
  for (const k of needs?.y === 'class' ? [3, 2] : needs?.y === 'either' ? [0, 3, 2] : [0]) {
    const X = new Float64Array(n * d), y = new Float64Array(n), rng = makeRng(5), groups = k || 3, low = needs?.low;
    for (let i = 0; i < n; i++) {
      const c = i % groups;
      for (let j = 0; j < d; j++) X[i * d + j] = rng.normal() + (j === c % d ? 3 * c : 0);
      const s = X[i * d] - 0.5 * X[i * d + 1] + 0.1 * rng.normal();
      y[i] = k ? c : low === undefined ? s : low + Math.min(1000, Math.round(Math.exp(0.15 * s)));
    }
    const names = ['a', 'b', 'c'].slice(0, k), target = needs?.y === 'none' ? null : k ? { name: 'kind', kind: 'class', classes: names } : { name: 'answer', kind: 'number' };
    const data = { X, y, n, d, classes: k ? names : null, target, columns: Array.from({ length: d }, (_, j) => ({ name: `column ${j + 1}`, kind: 'number' })) };
    for (const way of model.ways?.length ? model.ways.map((w) => w.id) : [null]) {
      const at = `stream${way ? `, way ${way}` : ''}${k && needs.y === 'either' ? `, ${k} classes` : k === 2 ? ', two classes' : ''}`, plan = planOf(model, {}, way, 2), phases = page?.phases?.filter((p) => !p.ways || p.ways.includes(way)).map((p) => p.id) ?? null;
      if (!(plan.least >= 1 && plan.most >= plan.least && plan.passes >= plan.least)) { no(`${at}: passes must be [least, most] with least at least 1`); continue; }
      let doing = '';
      const go = async (what, { pauseAt = 0, rows = n, size = 64, ...options } = {}) => {
        doing = what;
        const own = rows === n ? data : { ...data, X: X.slice(0, rows * d), y: y.slice(0, rows), n: rows }, run = runStream(strict, rowsSource(own, { rows: size }), { way, seed: 3, passes: plan.passes, ...options });
        let c = 0, views = {}, step = null;
        for await (const f of run) {
          if (++c === pauseAt) run.pause();
          const r = checkFrame(f, { look: options.look === true, before: views, phases, math, step });
          views = r.views; step = f.step;
          for (const m of r.wrong.map((w) => w.replace(/^frame \d+:?/, 'a frame:'))) if (!told.has(`${way} ${m}`)) { told.add(`${way} ${m}`); no(`${at}${what ? `, ${what}` : ''}: ${m}`); }       // once for each way
        }
        return Object.assign(await run.result, { shown: Object.keys(views) });
      };
      const text = (r) => JSON.stringify(r.save());
      try {
        const once = text(await go('')), half = await go('', { pauseAt: 4 });
        if (!half.paused) { no(`${at}: the run did not pause`); continue; }
        const kept = JSON.stringify(half.paused.keep);
        if (kept.length > 8e6) no(`${at}: keep() gives ${Math.round(kept.length / 1e6)} MB for a small set, at most 8 are allowed`);
        if (text(await go('after a pause', { resume: { keep: JSON.parse(kept) } })) !== once) no(`${at}: after a pause the model is another one: keep() and back() forget something`);
        const second = await go('');
        if (text(second) !== once) no(`${at}: the same seed gives two models`);
        const p = second.predict(X, n);
        if (p.length !== n || p.some((v) => !Number.isFinite(v))) no(`${at}: predict gives no finite number for some rows`);
        const watched = await go('watched', { look: true });
        if (text(watched) !== once) no(`${at}: with somebody who looks the model is another one`);
        const seen = await go('watched', { look: true, pauseAt: 4 });
        const later = await go('watched after a pause', { look: true, resume: { keep: JSON.parse(JSON.stringify(seen.paused.keep)) } }), gone = watched.shown.filter((v) => !later.shown.includes(v));
        if (text(later) !== once) no(`${at}: watched and with a pause the model is another one`);
        if (gone.length) no(`${at}: after a pause a watched run does not show ${gone.join(', ')} any more`);
        const end = (needs?.rows?.[0] ?? 1) <= 577 ? emptyEnd(plan, splitOf(model)) : null;
        if (end) for (const look of [false, true]) await go(`${look ? 'watched, ' : ''}when the last piece has only rows that are held back`, { look, ...end });
      } catch (e) { no(`${at}${doing ? `, ${doing}` : ''}: ${e.message}${/^(Type|Reference|Range|Syntax)Error$/.test(e.name) ? ` (${e.stack?.split('\n')[1]?.trim().replace(/file:.*\/src\/ml\//, '') ?? e.name})` : ''}`); }
    }
  }
  return wrong;
}
// A seed with which the very last piece holds nothing but rows that are held back: 577 rows in pieces of 64, so one block of rows is left for it.
function emptyEnd({ passes, mix }, split) {
  if (split !== 'random') return null;
  const rows = 577, size = 64, blocks = Math.ceil(rows / 4), parts = Math.ceil(blocks / 16);
  for (let seed = 1; seed < 20000; seed++) {
    const unit = rowHash(seed), spots = mix ? blocksOf(blocks, 16) : null;
    let good = true;
    for (let pass = mix ? passes - 1 : 0; pass < (mix ? passes : 1) && good; pass++) for (const b of mix ? spots({ pass, part: parts - 1, mix, seed }) : [blocks - 1]) for (let r = b * 4; r < Math.min(rows, b * 4 + 4) && good; r++) good = unit(r) < 0.2 * 4294967296;
    if (good) return { rows, size, seed };
  }
  return null;
}

/** Rows in memory as a source: pieces of `rows` rows. For tests, for sets of the page, and as the smallest example of a source. */
export function rowsSource(data, { rows = PIECE.rows, stats = null } = {}) {
  const { X, y, n, d } = data, size = Math.max(1, Math.min(rows, Math.floor(PIECE.bytes / (4 * (d + 1))))), blocks = Math.ceil(n / Math.max(1, size >> 4)), step = Math.max(1, size >> 4);
  const spots = blocksOf(blocks, 16), target = data.target ?? null, parts = Math.ceil(blocks / 16);
  const info = { id: data.id, title: data.title, rows: n, parts, d, size: step * 16, bytes: n * (d + (y ? 1 : 0)) * 8, classes: data.classes ?? null, columns: data.columns ?? null, target, stats: stats ?? statsOf(data) };
  let box = null, answers = null;
  return {
    info, far: false,
    sample: () => ({ X, y, n, number: Float64Array.from({ length: n }, (_, i) => i) }),
    look() { const r = n > 2000 ? makeRng(1).some(n, 2000).sort() : null; return r ? { X: takeRows(X, d, r), y: y && take(y, r), n: r.length } : { X, y, n }; },
    async next({ pass, part, mix, seed }) {
      box ??= new Float64Array(step * 16 * d); answers ??= y ? new Float64Array(step * 16) : null;
      const spans = [];
      let m = 0;
      for (const b of spots({ pass, part, mix, seed })) {
        const from = b * step, now = Math.min(step, n - from);
        box.set(X.subarray(from * d, (from + now) * d), m * d); answers?.set(y.subarray(from, from + now), m);
        spans.push([from, now]); m += now;
      }
      return { X: box, y: answers, n: m, spans, bytes: m * (d + 1) * 8 };
    },
  };
}
/** Which blocks make piece (pass, part): `group` blocks one after the other, or, mixed, from anywhere: every block once in a pass, in an order from the seed. */
export function blocksOf(blocks, group) {
  let order = null, known = '';
  return ({ pass, part, mix, seed }) => {
    const from = part * group, to = Math.min(blocks, from + group);
    if (!mix) return Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
    if (known !== `${seed}/${pass}`) { known = `${seed}/${pass}`; order = makeRng(seed).fork(`order ${pass}`).order(blocks); }
    return Array.from(order.subarray(from, to));
  };
}
/** n, mean, scale, min, max of every column (Welford), the same of y, and the rows of each class. */
export function statsOf({ X, y, n, d, classes }) {
  const mean = new Float64Array(d), sum = new Float64Array(d), min = new Float64Array(d).fill(Infinity), max = new Float64Array(d).fill(-Infinity);
  for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) { const v = X[p], e = v - mean[j]; mean[j] += e / (i + 1); sum[j] += e * (v - mean[j]); if (v < min[j]) min[j] = v; if (v > max[j]) max[j] = v; }
  const out = { n, mean: Array.from(mean), scale: Array.from(sum, (s, j) => scaleOf(Math.sqrt(s / n), mean[j])), min: Array.from(min), max: Array.from(max) };
  if (!y) return out;
  const k = Array.isArray(classes) ? classes.length : 0;
  if (k) { out.classes = new Array(k).fill(0); for (let i = 0; i < n; i++) out.classes[y[i]]++; return out; }
  let m = 0, s = 0, low = Infinity, high = -Infinity;
  for (let i = 0; i < n; i++) { const e = y[i] - m; m += e / (i + 1); s += e * (y[i] - m); if (y[i] < low) low = y[i]; if (y[i] > high) high = y[i]; }
  out.target = { mean: m, scale: scaleOf(Math.sqrt(s / n), m), min: low, max: high };
  return out;
}
/** A spread of almost nothing counts as 1, as in standardise() of data.js. */
export const scaleOf = (spread, mean) => (spread > 1e-12 * Math.max(1, Math.abs(mean)) ? spread : 1);
