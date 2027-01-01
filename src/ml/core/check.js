// The truth about the shape of frames, views, models and pages. Every function gives a list of sentences that say what is wrong
// and where; an empty list means all is well. Used by scripts/test-ml.mjs and by the development version of the page.
import { mergeViews } from './fit.js';

export const TASKS = ['regression', 'classification', 'clustering', 'reduction', 'anomaly', 'sequence', 'pictures', 'generation', 'control', 'recommend', 'lesson'];
export const FAMILIES = ['linear', 'neighbours', 'chance', 'trees', 'clustering', 'reduction', 'neural', 'sequences', 'making', 'reward', 'time', 'training'];
export const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'good', 'bad', 'quiet', 'main'];
export const KINDS = ['number', 'whole', 'choice', 'switch', 'text'];

const isText = (v) => typeof v === 'string' && v.trim().length > 0;
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const isList = (v) => Array.isArray(v) || ArrayBuffer.isView(v);
const isPlain = (v) => v !== null && typeof v === 'object' && !isList(v);
const show = (v) => { const t = typeof v === 'string' ? `“${v}”` : isList(v) ? `a list of ${v.length}` : v && typeof v === 'object' ? `{ ${Object.keys(v).join(', ')} }` : String(v); return t.length > 70 ? `${t.slice(0, 67)}…` : t; };

// a small language for shapes: each rule gets the value, its place and the function that takes complaints
const num = (v, at, no) => { if (!isNumber(v)) no(`${at} is ${show(v)}, it must be a finite number`); };
const text = (v, at, no) => { if (!isText(v)) no(`${at} is ${show(v)}, it must be a text`); };
const flag = (v, at, no) => { if (typeof v !== 'boolean') no(`${at} is ${show(v)}, it must be true or false`); };
const tone = (v, at, no) => { if (!TONES.includes(v)) no(`${at} is ${show(v)}, a tone is one of ${TONES.join(' ')}`); };
const id = (v, at, no) => { if (!isText(v) && !isNumber(v)) no(`${at} is ${show(v)}, it must be an id (text or number)`); };
const nums = (length) => (v, at, no) => {
  if (!isList(v)) return no(`${at} is ${show(v)}, it must be a list of numbers`);
  if (length !== undefined && v.length !== length) no(`${at} has ${v.length} numbers, there must be ${length}`);
  for (let i = 0; i < v.length; i++) if (!isNumber(v[i])) return no(`${at}[${i}] is ${show(v[i])}, it must be a finite number`);
  return undefined;
};
const list = (rule, { min = 0, max = 100000, length } = {}) => (v, at, no) => {
  if (!isList(v)) return no(`${at} is ${show(v)}, it must be a list`);
  if (length !== undefined && v.length !== length) no(`${at} has ${v.length} entries, there must be ${length}`);
  if (v.length < min || v.length > max) no(`${at} has ${v.length} entries, allowed are ${min} to ${max}`);
  for (let i = 0; i < v.length; i++) rule(v[i], `${at}[${i}]`, no);
  return undefined;
};
const shape = (must, may = {}) => (v, at, no) => {
  if (!isPlain(v)) return no(`${at} is ${show(v)}, it must be an object`);
  for (const k in must) { if (v[k] === undefined) no(`${at}.${k} is missing`); else must[k](v[k], `${at}.${k}`, no); }
  for (const k in may) if (v[k] !== undefined && v[k] !== null) may[k](v[k], `${at}.${k}`, no);
  for (const k in v) if (!(k in must) && !(k in may)) no(`${at}.${k} is not known here (known: ${[...Object.keys(must), ...Object.keys(may)].join(', ')})`);
  return undefined;
};
const range = (v, at, no) => { nums(2)(v, at, no); if (isList(v) && !(v[0] < v[1])) no(`${at} must go from low to high, it is ${v[0]} to ${v[1]}`); };
const dots = list(nums(2));
const axes = shape({ x: text, y: text });
const whole = (low, high = 1e7) => (v, at, no) => { if (!Number.isInteger(v) || v < low || v > high) no(`${at} is ${show(v)}, it must be a whole number from ${low} to ${high}`); };
const share = (v, at, no) => { nums()(v, at, no); if (isList(v)) for (let i = 0; i < v.length; i++) if (v[i] < -1e-6 || v[i] > 1 + 1e-6) return no(`${at}[${i}] is ${v[i]}, it must lie between 0 and 1`); return undefined; };
const grid = (v, at, no, w = v.w, h = v.h, all = 1) => { for (const k of ['c', 'v', 'p', 'z', 'dx', 'dy', 'values', 'kinds', 'arrows']) if (isList(v[k]) && v[k].length !== w * h * all) no(`${at}.${k} has ${v[k].length} entries, ${w} × ${h}${all > 1 ? ` × ${all}` : ''} are ${w * h * all}`); };

const size = { w: whole(1, 512), h: whole(1, 512) };
const title = { title: text };
/** One rule for each kind of view. */
const VIEWS = {
  plane(v, at, no) {
    shape({ points: shape({ x: nums(), y: nums() }, { c: nums(), v: nums(), size: nums() }), axes }, {
      ...title, none: text, lit: list(whole(0)),
      field: shape({ ...size, x0: num, x1: num, y0: num, y1: num }, { c: nums(), v: nums(), p: share }),
      marks: list(shape({ x: num, y: num }, { label: text, tone })),
      lines: list(shape({ points: dots }, { tone, dash: flag, label: text, wide: num })), box: nums(4), equal: flag,
      rings: list(shape({ x: num, y: num, rx: num, ry: num }, { angle: num, tone })),
      links: list(link),
    })(v, at, no);
    const p = v.points ?? {}, n = p.x?.length ?? 0;
    for (const k of ['y', 'c', 'v', 'size']) if (isList(p[k]) && p[k].length !== n) no(`${at}.points.${k} has ${p[k].length} entries, x has ${n}`);
    if (isList(v.lit)) for (const i of v.lit) if (i >= n) { no(`${at}.lit names point ${i}, there are ${n}`); break; }
    if (v.field) {
      grid(v.field, `${at}.field`, no);
      if (!v.field.c && !v.field.v && !v.field.p) no(`${at}.field needs c (classes), v (numbers) or p (a share from 0 to 1)`);
      if (!(v.field.x0 < v.field.x1) || !(v.field.y0 < v.field.y1)) no(`${at}.field needs x0 < x1 and y0 < y1`);
    }
  },
  surface(v, at, no) {
    shape({ x: range, y: range, ...size, z: nums(), at: nums(2), path: dots, axes }, { ...title, others: list(shape({ label: text, path: dots }, { tone })) })(v, at, no);
    grid(v, at, no);
  },
  flow(v, at, no) {
    shape({ x: range, y: range, arrows: shape({ ...size, dx: nums(), dy: nums() }), paths: list(shape({ points: dots }, { tone, label: text, dash: flag })), axes }, { ...title, at: nums(2) })(v, at, no);
    if (v.arrows) grid(v.arrows, `${at}.arrows`, no);
  },
  tree(v, at, no) {
    shape({ nodes: list(shape({ id, label: text }, { parent: id, split: text, n: num, value: num, share, tone }), { min: 1, max: 2000 }) }, { ...title, lit: list(id), path: list(id) })(v, at, no);
    links(v, at, no);
    if (Array.isArray(v.nodes)) {
      const ids = new Set(v.nodes.map((n) => n.id));
      if (v.nodes.filter((n) => n.parent === undefined || n.parent === null).length !== 1) no(`${at}.nodes must have exactly one node without a parent`);
      for (const n of v.nodes) if (n.parent !== undefined && n.parent !== null && !ids.has(n.parent)) no(`${at}: node ${n.id} has the parent ${n.parent}, which does not exist`);
      if (v.path) for (const p of v.path) if (!ids.has(p)) no(`${at}.path names node ${p}, which does not exist`);
    }
  },
  net(v, at, no) {
    shape({ layers: list(shape({ label: text, size: whole(1) }, { act: nums(), shape: nums() }), { min: 1 }) }, {
      ...title, weights: list(shape({ from: whole(0), to: whole(0), rows: whole(1), cols: whole(1), values: nums() })), lit: whole(0),
      pass: (p, a, n) => { if (!['forward', 'backward'].includes(p)) n(`${a} is ${show(p)}, it must be 'forward', 'backward' or null`); },
    })(v, at, no);
    v.layers?.forEach?.((l, i) => { if (isList(l.act) && l.act.length > l.size) no(`${at}.layers[${i}].act has ${l.act.length} numbers, the layer has ${l.size}`); });
    v.weights?.forEach?.((w, i) => {
      if (isList(w.values) && w.values.length !== w.rows * w.cols) no(`${at}.weights[${i}].values has ${w.values.length} numbers, ${w.rows} × ${w.cols} are ${w.rows * w.cols}`);
      for (const k of ['from', 'to']) if (w[k] >= (v.layers?.length ?? 0)) no(`${at}.weights[${i}].${k} is layer ${w[k]}, there are ${v.layers?.length ?? 0}`);
    });
    if (v.lit >= v.layers?.length) no(`${at}.lit is layer ${v.lit}, there are ${v.layers.length}`);
  },
  matrix(v, at, no) {
    shape({ rows: whole(1, 2000), cols: whole(1, 2000), values: nums(), tone: (t, a, n) => { if (!['two-sided', 'one-sided'].includes(t)) n(`${a} is ${show(t)}, it must be 'two-sided' or 'one-sided'`); } },
      { ...title, rowNames: list(text), colNames: list(text), lit: list(nums(2)), numbers: flag, axes })(v, at, no);
    grid(v, at, no, v.cols, v.rows);
    if (v.rowNames && v.rowNames.length !== v.rows) no(`${at}.rowNames has ${v.rowNames.length} names for ${v.rows} rows`);
    if (v.colNames && v.colNames.length !== v.cols) no(`${at}.colNames has ${v.colNames.length} names for ${v.cols} columns`);
    if (Array.isArray(v.lit)) for (const [r, c] of v.lit) if (r >= v.rows || c >= v.cols || r < 0 || c < 0) { no(`${at}.lit names [${r}, ${c}], outside of ${v.rows} × ${v.cols}`); break; }
  },
  bars: shape({ items: list(shape({ label: text, value: num }, { tone, low: num, high: num }), { min: 1, max: 200 }) }, { ...title, limit: num, line: shape({ value: num }, { label: text }) }),
  pictures(v, at, no) {
    shape({ ...size, count: whole(1, 400), values: nums() }, { ...title, tone: (t, a, n) => { if (t !== 'one-sided') n(`${a} is ${show(t)}, pictures know only 'one-sided'`); }, captions: list(text), lit: list(whole(0)), cols: whole(1, 100), gap: num })(v, at, no);
    grid(v, at, no, v.w, v.h, v.count);
    if (isList(v.values) && !(v.values instanceof Uint8Array || v.values instanceof Uint8ClampedArray)) no(`${at}.values must be a Uint8Array (grey, 0 to 255)`);
    if (v.captions && v.captions.length !== v.count) no(`${at}.captions has ${v.captions.length} texts for ${v.count} pictures`);
  },
  cells(v, at, no) {
    shape({ ...size, kinds: list(id) }, { ...title, values: nums(), arrows: list((a, p, n) => { if (a !== null && a !== '' && !['n', 'e', 's', 'w'].includes(a)) n(`${p} is ${show(a)}, it must be 'n', 'e', 's', 'w' or null`); }), agent: nums(2), trail: dots })(v, at, no);
    grid(v, at, no);
  },
  tokens(v, at, no) {
    shape({ rows: list(shape({ items: list(shape({ text: (t, a, n) => { if (typeof t !== 'string') n(`${a} is ${show(t)}, it must be a text`); } }, { value: num, tone })) }, { label: text }), { min: 1 }) }, { ...title, links: list(nums(5)) })(v, at, no);
    if (Array.isArray(v.links)) for (const [a, i, b, j] of v.links) if (!v.rows?.[a]?.items?.[i] || !v.rows?.[b]?.items?.[j]) { no(`${at}.links names word ${i} of row ${a} and ${j} of row ${b}, one of them does not exist`); break; }
  },
  series(v, at, no) {
    shape({ lines: list(shape({ label: text, y: nums() }, { tone, dash: flag, dots: flag, mute: flag, x: nums() }), { min: 1 }) }, { ...title, x: nums(), rug: nums(), whole: flag, range, span: range, diagonal: flag, mark: nums(2), band: shape({ low: nums(), high: nums() }, { tone }), at: num, axes })(v, at, no);
    const n = v.x?.length;
    v.lines?.forEach?.((l, i) => { const own = l.x?.length ?? n; if (own === undefined) no(`${at} needs x, or an x in every line`); else if (l.y?.length > own) no(`${at}.lines[${i}].y has ${l.y.length} numbers, x has ${own}`); });
    if (v.band && (v.band.low?.length !== n || v.band.high?.length !== n)) no(`${at}.band must have ${n} numbers each in low and high`);
  },
  graph(v, at, no) {
    shape({ nodes: list(shape({ id, x: num, y: num }, { label: text, tone, value: num }), { min: 1, max: 5000 }), edges: list((e, a, n) => { if (!isList(e) || e.length < 2 || e.length > 4) n(`${a} must be [a, b, weight?, tone?]`); }) }, { ...title, lit: list(id), directed: flag })(v, at, no);
    links(v, at, no);
    const ids = new Set(v.nodes?.map?.((n) => n.id));
    if (Array.isArray(v.edges)) for (const [a, b] of v.edges) if (!ids.has(a) || !ids.has(b)) { no(`${at}.edges joins ${a} and ${b}, one of them does not exist`); break; }
  },
};
function link(v, at, no) { if (!isList(v) || v.length < 4 || v.length > 5) return no(`${at} must be [x0, y0, x1, y1, tone]`); for (let i = 0; i < 4; i++) num(v[i], `${at}[${i}]`, no); if (v.length > 4) tone(v[4], `${at}[4]`, no); return undefined; }
function links(v, at, no) {
  if (!Array.isArray(v.nodes)) return;
  const ids = new Set();
  for (const n of v.nodes) { if (ids.has(n.id)) no(`${at}.nodes has the id ${n.id} twice`); ids.add(n.id); }
  if (Array.isArray(v.lit)) for (const l of v.lit) if (!ids.has(l)) no(`${at}.lit names ${l}, which does not exist`);
}
export const VIEW_KINDS = Object.keys(VIEWS);
/** One complete view: checkView('plane', {…}) or checkView('bars:weights', {…}). */
export function checkView(key, view, at = `views.${key}`) {
  const wrong = [], rule = VIEWS[key.split(':')[0]];
  if (!rule) return [`${at}: there is no view of the kind ${key.split(':')[0]} (known: ${VIEW_KINDS.join(', ')})`];
  if (!isPlain(view)) return [`${at} is ${show(view)}, it must be an object`];
  rule(view, at, (m) => wrong.push(m));
  return wrong;
}

const BAD = /\bNaN\b|undefined|\[object |Infinity/;
// “from 1.73 to 1.73” in a sentence. One plain word like “from round to round” is a figure of speech and may stay.
const sameTwice = (text) => { for (const m of text.matchAll(/\bfrom (.{1,60}?) to \1(?!\w|[.,/·]\d|[-−]\d)/g)) if (!/^[a-z]+$/.test(m[1])) return m[0]; return null; };
/**
 * One frame. context: { look, before: the merged views so far, phases: ids of page.js, math: ids, step: that of the frame before, of }.
 * Gives { wrong, views }: what is wrong, and the merged views to pass on as `before`.
 */
export function checkFrame(frame, { look = true, before = {}, phases = null, math = null, step = null } = {}) {
  const wrong = [], no = (m) => wrong.push(m);
  if (!isPlain(frame)) return { wrong: [`a frame is ${show(frame)}, it must be an object`], views: before };
  const at = `frame ${frame.step ?? '?'}`;
  shape({ phase: text, step: whole(0, 1e9), of: whole(0, 1e9), values: (v, a) => { if (!isPlain(v)) return no(`${a} must be an object of numbers`); for (const k in v) num(v[k], `${a}.${k}`, no); return undefined; } }, {
    say: text, eq: text, views: (v, a) => { if (!isPlain(v)) no(`${a} must be an object`); },
    put: (v, a) => { if (!isPlain(v)) return no(`${a} must be an object`); for (const k in v) if (!isNumber(v[k]) && !isText(v[k])) no(`${a}.${k} is ${show(v[k])}, it must be a number or a text`); else if (isText(v[k]) && BAD.test(v[k])) no(`${a}.${k} shows ${show(v[k])}`); return undefined; },
  })(frame, at, no);
  if (frame.step > frame.of) no(`${at}: step ${frame.step} is beyond of ${frame.of}`);
  if (step !== null && frame.step < step) no(`${at} comes after step ${step}, steps must not go back`);
  if (phases && !phases.includes(frame.phase)) no(`${at}: the phase “${frame.phase}” is not in page.js (there: ${phases.join(', ')})`);
  if (!look) {
    for (const k of ['views', 'say', 'put']) if (frame[k] !== undefined) no(`${at} has ${k}, but nobody watches (look is false): that costs time for nothing`);
    return { wrong, views: before };
  }
  if (!isText(frame.say)) no(`${at} has no sentence in say`);
  else {
    if (frame.say.length > 160) no(`${at}: say has ${frame.say.length} letters, at most 160`);
    if (BAD.test(frame.say)) no(`${at}: say shows ${show(frame.say)}`);
    for (const m of wordsWrong(frame.say)) no(`${at}: say ${m}`);
    const twice = sameTwice(frame.say);
    if (twice) no(`${at}: say goes “${twice}”, twice the same. Write \`The loss ${'${sayPair(old, now)}'}.\` with sayPair() of fit.js: ${show(frame.say)}`);
    if (/[1-9]\d*\.\d{6,}|\b0\.0*[1-9]\d{5,}/.test(frame.say)) no(`${at}: say has a number with too many digits, use say() of fit.js: ${show(frame.say)}`);
  }
  if (frame.eq && math && !math.includes(frame.eq)) no(`${at}: eq “${frame.eq}” is not the id of a formula in page.js (there: ${math.join(', ')})`);
  if (frame.put && !frame.eq) no(`${at} has put without eq`);
  const views = mergeViews(before, frame.views ?? {});
  for (const key in frame.views ?? {}) if (views[key]) wrong.push(...checkView(key, views[key], `${at}: views.${key}`));
  return { wrong, views };
}

/** All frames of a watched run together: number, first and last one, the loss. */
export function checkFrames(frames, { views = [], phases = [] } = {}) {
  const wrong = [], n = frames.length;
  if (n < 3) wrong.push(`the run has ${n} frames, a watched run has 20 to 400 (fewer only when it is really over)`);
  if (n > 400) wrong.push(`the run has ${n} frames, at most 400: group steps with thin() of fit.js`);
  if (!n) return wrong;
  if (frames[0].step !== 0) wrong.push(`the first frame has step ${frames[0].step}, it must be 0`);
  for (const v of views) if (v !== 'values' && !frames[0].views?.[v]) wrong.push(`the first frame has no view ${v}, page.js wants it on the stage`);
  const used = new Set(frames.map((f) => f.phase));
  for (const p of phases) if (!used.has(p)) wrong.push(`no frame has the phase “${p}” of page.js`);
  return wrong;
}

/** model.js itself. */
export function checkModel(model, slug = model?.slug) {
  const wrong = [], no = (m) => wrong.push(m);
  if (!isPlain(model)) return ['model.js has no default export'];
  const or = (rule) => (v, a) => { if (typeof v !== 'function') rule(v, a, no); };          // a value, or a function ({ params, way }) → value
  const func = (v, a) => { if (typeof v !== 'function') no(`${a} must be a function`); };
  shape({
    slug: text, task: (v, a) => { if (!TASKS.includes(v)) no(`${a} is ${show(v)}, it must be one of ${TASKS.join(' ')}`); },
    params: list(isPlainRule), ways: list(shape({ id: text, label: text, say: text }), { min: 1, max: 8 }),
    where: list((v, a) => { if (!['browser', 'server', 'gpu'].includes(v)) no(`${a} is ${show(v)}`); }, { min: 1 }),
    cost: func, train: func, predict: func, save: func, load: func,
    grads: (v, a) => { if (typeof v !== 'function' && !/^none: .{10,}/.test(v)) no(`${a} must be a function, or a text “none: why nothing here follows a gradient”`); },
  }, { needs: (v, a) => shape({ y: (y, p) => { if (!['number', 'class', 'either', 'none'].includes(y)) no(`${p} is ${show(y)}, it must be 'number', 'class', 'either' or 'none'`); }, rows: range, features: (f, p) => { nums(2)(f, p, no); if (isList(f) && f[0] > f[1]) no(`${p} must go from low to high`); } }, { low: (x, p) => { num(x, p, no); if (v.y !== 'number') no(`${p} is the least answer a model of numbers can take, and needs.y is ${show(v.y)}`); } })(v, a, no), proba: func, score: func, space: func,
    worlds: list((w, a) => { if (!isPlain(w)) no(`${a} must be an object`); else for (const k of ['id', 'title', 'about', 'kind']) text(w[k], `${a}.${k}`, no); }, { min: 1 }), make: shape({ box: func, draw: func }), play: func, decided: func, more: func, whole: flag,
    seconds: (v, a) => { num(v, a, no); if (!(v > 4 && v <= 60)) no(`${a} is ${show(v)}: how long a watched run may take, above 4 and at most 60`); },
    ask: list(shape({ id: text, title: text, say: text, fields: list(isPlainRule), answer: func }, { button: text }), { min: 1, max: 4 }),
    scoreNames: (v, a) => { if (!isPlain(v)) return no(`${a} must be an object`); for (const k in v) shape({ label: text, better: (b, p) => { if (!['up', 'down'].includes(b)) no(`${p} must be 'up' or 'down'`); }, form: (f, p) => { if (!['number', 'percent'].includes(f)) no(`${p} must be 'number' or 'percent'`); } })(v[k], `${a}.${k}`, no); return undefined; },
    stream: shape({ passes: or((v, a) => { nums()(v, a, no); if (isList(v) && (v.length < 2 || v.length > 3)) no(`${a} must be [least, most] or [least, most, usual]`); }), begin: func, piece: func, end: func, keep: func, back: func }, { exact: or(flag), mix: or(flag), rows: or(nums(2)), first: func }),
    split: (v, a) => { if (!['random', 'time', 'none'].includes(v)) no(`${a} is ${show(v)}, it must be 'random', 'time' or 'none'`); } })(model, 'model', no);
  if (model.needs === undefined) no('model.needs is missing (null for a model without data)');
  if (model.worlds && model.needs !== null) no('model.worlds is for models without data: needs must be null');
  if (Array.isArray(model.worlds) && new Set(model.worlds.map((w) => w?.id)).size !== model.worlds.length) no('model.worlds has an id twice');
  if (model.slug !== slug) no(`model.slug is ${show(model.slug)}, the folder is called ${slug}`);
  if (model.train && model.train.constructor?.name !== 'GeneratorFunction') no('model.train must be a generator: *train({ … }) { … }');
  if ((model.task === 'classification' || model.needs?.y === 'either') && !model.proba) no('model.proba is missing: a classifier says how sure it is (or 0 and 1 where it cannot know)');
  const ids = new Set();
  const settings = [...(Array.isArray(model.params) ? model.params : []).map((p, i) => [`params[${i}]`, p, ids]), ...(Array.isArray(model.ask) ? model.ask : []).flatMap((q, i) => { const own = new Set(); return (q?.fields ?? []).map((p, j) => [`ask[${i}].fields[${j}]`, p, own]); })];
  for (const [place, p, ids] of settings) {
    const at = `${place} (${p?.id})`;
    if (ids.has(p?.id)) no(`${at}: this id is there twice`); ids.add(p?.id);
    shape({ id: text, label: text, kind: (v, a) => { if (!KINDS.includes(v)) no(`${a} is ${show(v)}, it must be one of ${KINDS.join(' ')}`); }, say: text, def: () => {} }, { sign: text, min: num, max: num, step: num, log: flag, most: whole(1, 120), choices: list(list(text, { length: 2 }), { min: 2 }), unit: text, ways: list(text) })(p, at, no);
    if (p.kind === 'choice') { if (!p.choices?.some(([c]) => c === p.def)) no(`${at}: def ${show(p.def)} is not among the choices`); }
    else if (p.kind === 'text') { if (!Number.isInteger(p.most)) no(`${at}: a text needs most, the number of letters`); if (!isText(p.def) || p.def.length > p.most) no(`${at}: def must be a text of at most ${p.most} letters`); }
    else if (p.kind === 'switch') { if (typeof p.def !== 'boolean') no(`${at}: def must be true or false`); }
    else {
      for (const k of ['min', 'max', 'step', 'def']) if (!isNumber(p[k])) no(`${at}: ${k} must be a number`);
      if (!(p.min < p.max)) no(`${at}: min must be below max`);
      if (p.def < p.min || p.def > p.max) no(`${at}: def ${p.def} lies outside ${p.min} to ${p.max}`);
      if (p.log && !(p.min > 0)) no(`${at}: a logarithmic slider needs min above 0`);
      if (p.kind === 'whole' && ![p.min, p.max, p.step, p.def].every(Number.isInteger)) no(`${at}: a whole number needs whole min, max, step and def`);
    }
    if (isText(p.say) && p.say.length > 140) no(`${at}: say has ${p.say.length} letters, at most 140`);
    for (const w of p.ways ?? []) if (!model.ways?.some((x) => x.id === w)) no(`${at}: ways names ${w}, which does not exist`);
  }
  const seen = new Set();
  for (const w of model.ways ?? []) { if (seen.has(w.id)) no(`the way ${w.id} is there twice`); seen.add(w.id); }
  for (const t of textsOf({ params: model.params, ways: model.ways })) for (const m of wordsWrong(t.text)) no(`model.${t.at} ${m}`);
  return wrong;
  function isPlainRule(v, a) { if (!isPlain(v)) no(`${a} must be an object`); }
}

const HYPE = /\b(simply|powerful|amazing|revolutionary|cutting-edge|state-of-the-art|seamless(ly)?|unleash|game-chang\w*|delve|leverag\w+|robustly|world-class|blazing\w*|effortless(ly)?|supercharge\w*|unlock\w*)\b/i;
/** Rules for texts: no long dashes, no hype. */
export function wordsWrong(t) {
  const out = [];
  if (/[—–]/.test(t)) out.push(`has a long dash: ${show(t)}`);
  const h = t.match(HYPE);
  if (h) out.push(`has the word “${h[0]}”: ${show(t)}`);
  if (/\s{2,}/.test(t.trim()) && !t.includes('\n')) out.push(`has two spaces in a row: ${show(t)}`);
  return out;
}
// every text below an object with its place
function* textsOf(v, at = '') {
  if (typeof v === 'string') yield { at, text: v };
  else if (Array.isArray(v)) for (let i = 0; i < v.length; i++) yield* textsOf(v[i], `${at}[${i}]`);
  else if (isPlain(v)) for (const k in v) yield* textsOf(v[k], at ? `${at}.${k}` : k);
}

/**
 * page.js. context: { model, katex (the library, to parse every formula), slugs (all models that exist or are planned), sets (ids of data sets) }.
 */
export function checkPage(page, { model = null, katex = null, slugs = null, sets = null } = {}) {
  const wrong = [], no = (m) => wrong.push(m);
  if (!isPlain(page)) return ['page.js has no default export'];
  const tex = (v, a) => {
    if (!isText(v)) return no(`${a} is ${show(v)}, it must be a formula`);
    if (/\t|\f|\v|\x08/.test(v)) no(`${a} has a broken backslash: write String.raw\`…\` or two backslashes`);
    if (katex) { try { katex.renderToString(v, { throwOnError: true, strict: (code) => (code === 'unicodeTextInMathMode' ? 'error' : 'ignore'), displayMode: true }); } catch (e) { no(`${a} does not parse: ${e.message.slice(0, 160)}`); } }
    return undefined;
  };
  const short = (low, high) => (v, a) => { text(v, a, no); if (isText(v) && (v.length < low || v.length > high)) no(`${a} has ${v.length} letters, allowed are ${low} to ${high}`); };
  const signs = list((s, a) => { if (!Array.isArray(s) || s.length !== 2) return no(`${a} must be [formula, what it means]`); tex(s[0], `${a}[0]`); text(s[1], `${a}[1]`, no); return undefined; }, { min: 1 });
  const points = (min, max) => list(short(8, 260), { min, max });
  shape({
    slug: text, title: short(2, 60), family: (v, a) => { if (!FAMILIES.includes(v)) no(`${a} is ${show(v)}, it must be one of ${FAMILIES.join(' ')}`); },
    level: (v, a) => { if (![1, 2, 3].includes(v)) no(`${a} is ${show(v)}, it must be 1, 2 or 3`); },
    about: short(20, 110), idea: list(short(40, 900), { min: 2, max: 4 }),
    phases: list(shape({ id: text, title: short(2, 40), say: short(20, 600) }, { eq: list(text), ways: list(text) }), { min: 2, max: 9 }),
    math: list(shape({ id: text, title: short(2, 80), tex, say: short(15, 900) }, { signs }), { min: 2 }),
    derive: list(shape({ tex, say: short(8, 700) }), { min: 3 }),
    flow: shape({ say: short(40, 1400) }, { tex, signs, view: text }),
    ways: (v, a) => { if (!isPlain(v)) no(`${a} must be an object`); },
    cost: shape({ train: text, predict: text, memory: text, say: short(15, 500) }),
    good: points(2, 7), bad: points(2, 7), mistakes: points(2, 8),
    code: shape({ numpy: text, library: text }, { way: text, params: (v, a) => { if (!isPlain(v)) no(`${a} must be an object`); }, same: (v, a) => { if (!['exact', 'labels', 'sign', 'score'].includes(v)) no(`${a} is ${show(v)}, it must be exact, labels, sign or score`); }, near: num, gives: text, libraryName: text }),
    stage: shape({ sets: list(text, { min: model?.needs === null && !model.worlds ? 0 : 1 }), views: list(text, { min: 1 }) }, { set: text, params: (v, a) => { if (!isPlain(v)) no(`${a} must be an object`); }, way: text, show: nums(2), names: shape({}, { class: text, none: text, classes: list(text, { min: 1 }), values: (v, a) => { if (!isPlain(v)) return no(`${a} must be an object of texts`); for (const k in v) text(v[k], `${a}.${k}`, no); return undefined; } }) }),
    large: (v, a) => { if (v !== null) shape({}, { server: text, gpu: text })(v, a, no); },
    related: list(text, { min: 1, max: 6 }),
    sources: list(shape({ title: short(5, 200), url: (v, a) => { if (!/^https:\/\/[^\s]+\.[^\s]+/.test(v)) no(`${a} is ${show(v)}, it must be an https address`); } }), { min: 2, max: 10 }),
  }, { also: list(text) })(page, 'page', no);

  const math = new Map((page.math ?? []).map((m) => [m.id, m])), phases = (page.phases ?? []).map((p) => p.id);
  if (math.size !== (page.math?.length ?? 0)) no('page.math has an id twice');
  if (new Set(phases).size !== phases.length) no('page.phases has an id twice');
  for (const p of page.phases ?? []) for (const e of p.eq ?? []) if (!math.has(e)) no(`page.phases “${p.id}”: eq names ${e}, which is not in page.math`);
  if (!math.size || !page.math.some((m) => m.signs?.length)) no('page.math explains no sign at all, give `signs`');
  const all = [...(page.math ?? []), ...(page.derive ?? [])].map((m) => m.tex).join(' ');
  if (model && typeof model.grads === 'function' && !/\\partial|\\nabla/.test(all)) no('page.math and page.derive show no derivative (\\partial or \\nabla), but the model has gradients');
  if (page.flow && !page.flow.tex && !/\b(no|not|none)\b/i.test(page.flow.say ?? '')) no('page.flow has no formula: then `say` must say honestly that there is no differential equation');
  if (page.stage?.set && !page.stage.sets?.includes(page.stage.set)) no(`page.stage.set ${page.stage.set} is not in page.stage.sets`);
  for (const v of page.stage?.views ?? []) if (v !== 'values' && !VIEWS[v.split(':')[0]]) no(`page.stage.views names ${v}, there is no such view`);
  const there = model?.worlds ? model.worlds.map((w) => w.id) : sets;
  if (there) for (const s of page.stage?.sets ?? []) if (!there.includes(s)) no(`page.stage.sets names ${s}, there is no such ${model?.worlds ? 'world in model.worlds' : 'data set'}`);
  if (sets && !model?.worlds) for (const s of [page.large?.server, page.large?.gpu]) if (s && !sets.includes(s)) no(`page.large names ${s}, there is no such data set`);
  if (slugs) for (const r of page.related ?? []) if (!slugs.includes(r)) no(`page.related names ${r}, there is no such model`);
  if (page.related?.includes(page.slug)) no('page.related names the model itself');
  if (model) {
    if (page.slug !== model.slug) no(`page.slug is ${show(page.slug)}, model.slug is ${show(model.slug)}`);
    const ways = (model.ways ?? []).map((w) => w.id);
    for (const w of ways) if (!page.ways?.[w]) no(`page.ways.${w} is missing`); else shape({ say: short(20, 700), good: short(8, 300), bad: short(8, 300) })(page.ways[w], `page.ways.${w}`, no);
    for (const w in page.ways ?? {}) if (!ways.includes(w)) no(`page.ways.${w}: model.js has no such way`);
    for (const p of page.phases ?? []) for (const w of p.ways ?? []) if (!ways.includes(w)) no(`page.phases “${p.id}”: ways names ${w}, model.js has no such way`);
    for (const [where, set] of [['stage', page.stage?.params], ['code', page.code?.params]]) for (const k in set ?? {}) {
      const p = model.params?.find((q) => q.id === k);
      if (!p) no(`page.${where}.params.${k}: model.js has no such setting`);
      else if (isNumber(p.min) && (set[k] < p.min || set[k] > p.max)) no(`page.${where}.params.${k} is ${set[k]}, outside ${p.min} to ${p.max}`);
    }
    for (const w of [page.stage?.way, page.code?.way]) if (w && !ways.includes(w)) no(`page names the way ${w}, model.js has no such way`);
    if (page.large?.gpu && !model.where?.includes('gpu')) no('page.large.gpu is set, but model.where has no gpu');
    if (!/\banswer\b/.test(page.code?.numpy ?? '') || !/\banswer\b/.test(page.code?.library ?? '')) no('both pieces of page.code must leave their result in a variable called answer');
  }
  const { code, sources, ...spoken } = page;
  for (const t of textsOf(spoken)) if (!/tex$|signs\[\d+\]\[0\]$/.test(t.at)) for (const m of wordsWrong(t.text)) no(`page.${t.at} ${m}`);
  const seen = new Map();
  for (const t of textsOf(spoken)) if (t.text.length > 60) { if (seen.has(t.text)) no(`page.${t.at} says the same as page.${seen.get(t.text)}`); seen.set(t.text, t.at); }
  return wrong;
}
/** Throws one error with all complaints, for the development version. */
export function must(wrong, what = 'This') { if (wrong.length) throw new Error(`${what}:\n  ${wrong.join('\n  ')}`); }
