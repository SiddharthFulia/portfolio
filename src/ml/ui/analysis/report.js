// One run as a page of its own: black on white, for paper or to be kept as a single file. Everything is text and vector pictures, nothing is
// fetched and nothing runs in it. Plain strings, so it can be tested without a browser.
//
//   reportOf({ facts, model, page, data, run, result, name, date, curve, looks, groups, drawn, credit, ending, tex, font, from }) → the whole document as a string
//     facts    of facts.js        model, page   the two files of the model, page may be missing
//     curve    mainCurve()        looks   { m, unit, words, photo } what the model looks at, when it has been asked      groups  { s, means } of a grouping
//     tex      (formula) → MathML, from KaTeX          font   css of an embedded typeface, or ''               from    the address of this site, or ''
//     drawn    drawnOf(): the model's own picture, for models that don't answer row by row
//     credit   who made the table and its licence, lines of text with addresses; '' for a table of the visitor
//     open     for a model without an answer: what fewer.js worked out, openOf() of open.js
//     ending   why the run stopped before it was done, endingOf() of ui/studio/ending.js
//   partOf(…the same) → only what stands in <main>, to put into a page that is already shown
// html`…` escapes whatever is put into it. Only what another html`…` made goes in as it is.
import * as A from '../../core/analysis.js'
import { readable } from '../../core/fit.js'
import { ticksOf } from '../../stage/fmt.js'
import { settingText } from './runs.js'
import * as F from './fewer.js'
import * as S from './say.js'

/* ── Text that can't become markup ── */
class Safe { constructor(t) { this.t = t } toString() { return this.t } }
const CODE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const put = (v) => (v === null || v === undefined || v === false || v === true ? '' : v instanceof Safe ? v.t : Array.isArray(v) ? v.map(put).join('') : String(v).replace(/[&<>"']/g, (c) => CODE[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''))
export const html = (parts, ...values) => new Safe(parts.reduce((t, p, i) => t + put(values[i - 1]) + p))
const MATH = /^<(span|math)[\s>][\s\S]*<\/(span|math)>$/
/** What KaTeX made of a formula of ours. Anything else stays text. */
const math = (t) => (typeof t === 'string' && MATH.test(t) && !/<(script|style|img|iframe|a)\b|\son\w+=/i.test(t) ? new Safe(t) : t)

// A number and its unit stay together; names in “ ” are set apart by their weight.
const together = (t) => t.replace(/(\d%?) (?=[a-zA-Zµ°²³/]+)/g, '$1\u00a0').replace(/\b(Group|Row|row|step) (?=\d)/g, '$1\u00a0').replace(/(\d) × (?=\d)/g, '$1\u00a0×\u00a0')
const say = (t) => together(String(t ?? '')).split(/(“[^”]*”)/).map((p, i) => (i % 2 ? html`<b>${p.includes(',') ? p : p.slice(1, -1)}</b>` : p))
/** Addresses in a text of ours as links. They are written out, for paper. */
const linked = (t) => t.split(/(https?:\/\/[^\s<>"']*[^\s<>"'.,;)])/).map((p, i) => (i % 2 ? html`<a href="${p}" target="_blank" rel="noopener noreferrer">${p}</a>` : p))
const big = (n) => n.toLocaleString('en-US'), up = (t) => t.charAt(0).toUpperCase() + t.slice(1)

/* ── Pictures ── */
const TONES = ['#0494dc', '#ad0a30', '#681da7', '#0ba266', '#c03ea7', '#4c67ea', '#e8620a', '#007d5f'], MAIN = '#9a5b00', QUIET = '#6b6b70', INK = '#111114'
const HALF = 318 // px: what a table has in half of the page
const W = 340, r1 = (v) => Math.round(v * 10) / 10
/** A field with axes. draw gets X and Y, which turn values into places. */
function field({ x: [x0, x1], y: [y0, y1], names = ['', ''], high = 196, whole = false, words }, draw) {
  const ticks = (...of) => { const t = ticksOf(...of); return t.at.map((v, i) => ({ v, text: t.text[i] })) }, yt = ticks(y0, y1, 5), xt = ticks(x0, x1, 6, whole), L = 14 + 6.2 * Math.max(...yt.map((t) => t.text.length), 1), T = names[1] ? 18 : 8, B = names[0] ? 34 : 20, R = 10
  const X = (v) => r1(L + ((v - x0) / (x1 - x0 || 1)) * (W - L - R)), Y = (v) => r1(high - B - ((v - y0) / (y1 - y0 || 1)) * (high - T - B))
  return html`<svg viewBox="0 0 ${W} ${high}" role="img" aria-label="${words}">
${yt.map((t) => html`<line class="grid" x1="${r1(L)}" x2="${W - R}" y1="${Y(t.v)}" y2="${Y(t.v)}"/><text x="${r1(L - 6)}" y="${Y(t.v) + 3.5}" text-anchor="end">${t.text}</text>`)}
${xt.map((t) => html`<text x="${X(t.v)}" y="${high - B + 14}" text-anchor="${X(t.v) > W - R - 8 ? 'end' : 'middle'}">${t.text}</text>`)}
<line class="axis" x1="${r1(L)}" x2="${W - R}" y1="${high - B}" y2="${high - B}"/>
${names[1] && html`<text x="${0}" y="9">${names[1]}</text>`}${names[0] && html`<text x="${W - R}" y="${high - 4}" text-anchor="end">${names[0]}</text>`}
${draw(X, Y)}</svg>`
}
const path = (x, y, X, Y) => { let d = '', on = false; for (let i = 0; i < x.length; i++) { if (!Number.isFinite(x[i]) || !Number.isFinite(y[i])) { on = false; continue } d += `${on ? 'L' : 'M'}${X(x[i])} ${Y(y[i])}`; on = true } return d }
const ends = (...lists) => { let lo = Infinity, hi = -Infinity; for (const l of lists) for (const v of l) if (Number.isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v } return lo < hi ? [lo, hi] : [lo - 0.5, lo + 0.5] }
const airy = ([lo, hi], by = 0.04) => [lo - (hi - lo) * by, hi + (hi - lo) * by]
/** list: [{ label, x, y, tone, dash }]; points: one of them, whose places are marked; band: { x, low, high }. */
function lines({ list, points = null, band = null, span = null, range = null, names, words, dot = null, whole = false }) {
  const x = span ?? ends(...list.map((l) => l.x)), y = range ?? airy(ends(...list.map((l) => l.y), ...(band ? [band.low, band.high] : [])))
  return field({ x, y, names, words, whole }, (X, Y) => html`${band && html`<path fill="#ecdcc2" d="${path(band.x, band.high, X, Y)}${path([...band.x].reverse(), [...band.low].reverse(), X, Y).replace('M', 'L')}Z"/>`}
${list.map((l) => html`<path fill="none" stroke="${l.tone}" stroke-width="${l.dash ? 1.2 : 1.8}" stroke-linejoin="round"${l.dash ? html` stroke-dasharray="4 3"` : ''} d="${path(l.x, l.y, X, Y)}"/>`)}${points && points.x.map((v, i) => html`<circle cx="${X(v)}" cy="${Y(points.y[i])}" r="2.6" fill="${points.tone}"/>`)}${dot && html`<circle cx="${X(dot[0])}" cy="${Y(dot[1])}" r="4" fill="${MAIN}" stroke="#fff" stroke-width="1.5"/>`}`)
}
const key = (list) => html`<p class="key">${list.map((l) => l.shape ? html`<span><svg width="9" height="9" viewBox="-1.6 -1.6 3.2 3.2" aria-hidden="true"><path d="${l.shape}" fill="${l.tone}"/></svg>${l.label}</span>` : html`<span><svg width="18" height="8" viewBox="0 0 18 8" aria-hidden="true">${l.dot ? html`<circle cx="9" cy="4" r="3" fill="${l.tone}"/>` : html`<line x1="0" x2="18" y1="4" y2="4" stroke="${l.tone}" stroke-width="2"${l.dash ? html` stroke-dasharray="4 3"` : ''}/>`}</svg>${l.label}</span>`)}</p>`
/** Lengths with their numbers. list: [{ name, value, text, tone?, low?, high? }] */
function bars(list, { most = null, words, pairs = false }) {
  const top = most ?? Math.max(...list.map((b) => Math.max(b.value, b.high ?? 0)), 1e-12), at = (v) => r1(Math.min(1, Math.max(0, v / top)) * 100)
  return html`<table class="bars${pairs ? ' pairs' : ''}" aria-label="${words}"><tbody>${list.map((b) => html`<tr><th scope="row">${say(b.name)}</th><td><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="8" fill="#f0f0f2"/><rect width="${at(b.value)}" height="8" fill="${b.tone ?? MAIN}"/>${b.high > b.low ? html`<rect x="${at(b.low)}" y="3.2" width="${r1(at(b.high) - at(b.low))}" height="1.6" fill="${INK}"/>` : ''}</svg></td><td class="n">${b.text}</td></tr>`)}</tbody></table>`
}
const figure = (title, sentence, picture, { wide = false, note = '' } = {}) => html`<section class="fig${wide ? ' wide' : ''}"><h3>${say(title)}</h3>${sentence && html`<p>${say(sentence)}</p>`}${picture}${note && html`<p class="note">${say(note)}</p>`}</section>`

/* ── The parts ── */
const mix = (share, rgb) => `rgb(${rgb.map((c) => Math.round(255 - (255 - c) * share)).join(' ')})`
/** The room a table of these names needs, in px: a word breaks only when it is longer than 14 letters. Paper has 640. */
const roomOf = (names) => Math.min(640, Math.round((Math.min(14, Math.max(...names.flatMap((n) => String(n).split(/\s+/).map((w) => w.length)))) * (names.length > 7 ? 6.2 : 6.8) + 7) * names.length / 0.76))
const longest = (names) => Math.max(...names.flatMap((n) => String(n).split(/\s+/).map((w) => w.length)))
/** The room of the smallest table of mix-ups, in px: its columns are as wide as what stands in them. */
const tightOf = ({ c, classes }) => 5.4 * Math.max(8, longest(classes)) + 48 + classes.reduce((a, n, j) => a + 7.5 + 5.4 * Math.max(longest([n]), ...c.each.map((_, i) => big(c.counts[i * c.each.length + j]).length)), 0)
/** As a table, or as the most frequent mix-ups where a table would not fit. half: in half of the page, whatever it takes. */
function mixups(f, half = false) {
  const { c, k, classes } = f, title = 'Where it mixes things up', words = S.mixups(c, f), room = roomOf([...classes, 'Found']), small = half && room > HALF
  if (k > 12 || (small && tightOf(f) > HALF)) return figure(title, words, c.pairs.length ? bars(c.pairs.slice(0, half ? 7 : 10).map((p) => ({ name: `“${classes[p.real]}” taken for “${classes[p.said]}”`, value: p.count, text: big(p.count), tone: TONES[1] })), { words, pairs: true }) : bars(c.each.map((e, i) => ({ name: `“${classes[i]}”`, value: e.recall, text: S.percent(e.recall, 0), rows: e.rows })).filter((e) => e.rows).slice(0, 7), { most: 1, words }), { wide: !half })
  return figure(title, words, html`<div class="swipe"><table class="cross${small ? ' tight small' : k > 6 ? ' tight' : ''}" style="min-width:${Math.round(small ? tightOf(f) : room)}px"><thead><tr><th scope="col" class="corner">${small ? 'Really' : 'Really, and what the model says'}</th>${classes.map((n) => html`<th scope="col">${n}</th>`)}<th scope="col">Found</th></tr></thead>
<tbody>${c.each.map((e, i) => html`<tr><th scope="row">${classes[i]}</th>${classes.map((_, j) => { const v = c.counts[i * k + j], share = e.rows && v ? 0.12 + 0.5 * (v / e.rows) : 0; return html`<td style="background:${v ? mix(share, i === j ? [11, 162, 102] : [194, 47, 29]) : '#f7f7f8'}">${big(v)}</td>` })}<td class="sum">${e.rows ? S.percent(e.recall, 0) : '–'}</td></tr>`)}</tbody>
${!small && html`<tfoot><tr><th scope="row">Right when it says so</th>${c.each.map((e) => html`<td class="sum">${e.said ? S.percent(e.precision, 0) : '–'}</td>`)}<td class="sum"><b>${S.percent(c.accuracy, 0)}</b></td></tr></tfoot>`}</table></div>`, { wide: !half && (k > 4 || room > HALF), note: small ? 'A row is what it really was, a column what the model said.' : S.classScores(c, f) })
}
function found(f) {
  const { at, k, focus } = f, T = A.thresholds(Uint8Array.from(at.y, (v) => +(v === focus)), A.probabilityOf(at.P, k, focus)), on = A.corners(T.fpr, T.tpr), name = f.classes[focus], words = S.roc(T, name)
  const list = [{ label: 'The model', x: on.map((i) => T.fpr[i]), y: on.map((i) => T.tpr[i]), tone: TONES[focus % 8] }, { label: 'Guessing', x: [0, 1], y: [0, 1], tone: QUIET, dash: true }]
  return figure(`Finding ${S.named(name)}`, words, html`${key(list)}${lines({ list, span: [0, 1.02], range: [0, 1.04], names: ['False alarms', 'Found'], words })}`)
}
function trust(f) {
  const { at, k } = f, { p, right } = A.certainty(at.y, at.P, k), how = { bins: Math.min(10, Math.max(3, Math.floor(p.length / 25))), by: 'rows' }, q = A.calibrationOf(right, p, how), luck = q.n >= 30 ? A.calibrationLuck(p, q.error, how) : 1, lo = Math.floor((1 / k) * 10) / 10, x = q.bins.map((b) => b.mean), words = S.calibration(q, luck)
  const list = [{ label: 'How often it was right', x, y: q.bins.map((b) => b.share), tone: MAIN }, { label: 'Perfectly honest', x: [lo, 1], y: [lo, 1], tone: QUIET, dash: true }]
  return figure('Can its probabilities be trusted?', words, html`${key(list)}${lines({ list, points: list[0], band: { x, low: q.bins.map((b) => b.low), high: q.bins.map((b) => b.high) }, span: [lo, 1.01], range: [0, 1.04], names: ['How sure it was', 'Right'], words })}`)
}
const DOTS = 900
function against(f, high = 228) {
  const { y, p, n } = f.at, unit = S.unitOf(f.target), step = Math.max(1, n / DOTS), on = [...new Set([...Array.from({ length: Math.min(n, DOTS) }, (_, i) => Math.floor(i * step)), f.r.far])], both = airy(ends(y, p)), words = S.againstReal(f.r, y, p, f.rowName, f), more = unit ? `, ${unit}` : ''
  return figure(`${up(S.bare(f.target))}, answered and real`, words, field({ x: both, y: both, high, names: [`Really${more}`, `Answer${more}`], words }, (X, Y) => html`<path d="M${X(both[0])} ${Y(both[0])}L${X(both[1])} ${Y(both[1])}" stroke="${QUIET}" stroke-width="1.2" stroke-dasharray="4 3" fill="none"/>${on.map((i) => html`<circle cx="${X(y[i])}" cy="${Y(p[i])}" r="${n > 300 ? 1.6 : 2.2}" fill="${TONES[0]}"/>`)}<circle cx="${X(y[f.r.far])}" cy="${Y(p[f.r.far])}" r="4" fill="${MAIN}" stroke="#fff" stroke-width="1.5"/>`), { note: n > on.length ? `${big(on.length)} of ${big(n)} rows are drawn.` : '' })
}
function left(f) {
  const { r, n, mean, sd } = f.r, h = A.histogramOf(r), e = h.edges, wide = e[1] - e[0], unit = S.unitOf(f.target), words = S.errors(f.r, f), bell = sd > 0 && n >= 10 ? Array.from({ length: 61 }, (_, i) => { const x = e[0] + ((e.at(-1) - e[0]) * i) / 60; return [x, ((n * wide) / (sd * Math.sqrt(2 * Math.PI))) * Math.exp(-((x - mean) ** 2) / (2 * sd * sd))] }) : null
  return figure('What is left over', words, field({ x: [e[0], e.at(-1)], y: [0, Math.max(...h.counts, ...(bell ?? []).map((b) => b[1])) * 1.05], high: 228, names: [`Error${unit ? `, ${unit}` : ''}`, 'Rows'], words }, (X, Y) => html`${h.counts.map((c, i) => c > 0 && html`<rect x="${r1(X(e[i]) + 0.6)}" y="${Y(c)}" width="${r1(Math.max(0.6, X(e[i + 1]) - X(e[i]) - 1.2))}" height="${r1(Y(0) - Y(c))}" fill="${TONES[0]}"/>`)}${bell && html`<path fill="none" stroke="${INK}" stroke-width="1.4" d="${path(bell.map((b) => b[0]), bell.map((b) => b[1]), X, Y)}"/>`}${e[0] < 0 && e.at(-1) > 0 && html`<line x1="${X(0)}" x2="${X(0)}" y1="8" y2="${Y(0)}" stroke="${MAIN}" stroke-width="1.4"/>`}`), { note: bell ? 'The line is a normal distribution with the same mean and spread.' : '' })
}
const sizes = (f) => figure('How large the groups are', S.sizes(f.groups), bars(f.groups.groups.slice(0, 12).map((g) => ({ name: S.group(g.id), value: g.n, text: `${big(g.n)}, ${S.percent(g.n / f.groups.n, 0)}`, tone: TONES[g.id % 8] })), { words: S.sizes(f.groups) }))
const apart = (s) => figure('How well each group hangs together', S.silhouette(s), bars(s.groups.slice(0, 12).map((g) => ({ name: S.group(g.id), value: g.mean, text: S.plain(Math.round(g.mean * 100) / 100), tone: TONES[g.id % 8] })), { most: 1, words: S.silhouette(s) }), { note: `The mean silhouette of each group: 1 is clearly apart, 0 is between two groups.${s.sampled ? ` ${S.sample(s.rows, s.n)}` : ''}` })
function traits(f, m, half = false) {
  const d = f.data.d, at = (g, j) => m.values[g * d + j], wide = (j) => { const v = m.ids.map((_, g) => at(g, j)); return Math.max(...v) - Math.min(...v) }, cols = Array.from({ length: d }, (_, j) => j).sort((a, b) => wide(b) - wide(a)).slice(0, half ? 7 : 10), ids = m.ids.slice(0, 8)
  return figure('What sets the groups apart', ids.slice(0, 3).map((_, g) => S.groupTraits(m, f, undefined, g)).join(' '), html`<div class="swipe"><table class="cross" style="min-width:${roomOf(ids.map(S.group))}px"><thead><tr><td></td>${ids.map((g) => html`<th scope="col">${S.group(g)}</th>`)}</tr></thead><tbody>${cols.map((j) => html`<tr><th scope="row">${S.bare(f.columns[j])}</th>${ids.map((_, g) => { const v = at(g, j); return html`<td style="background:${mix(Math.min(1, Math.abs(v) / 2) * 0.6, v < 0 ? [31, 111, 196] : [201, 72, 15])}">${S.plain(Math.round(v * 100) / 100)}</td>` })}</tr>`)}</tbody></table></div>`, { wide: !half, note: `Deviations from the mean of all rows: 1 is high, −1 is low.${d > cols.length ? ` The ${cols.length} columns that differ most, out of ${big(d)}.` : ''}` })
}
function training({ steps, loss, held, id, more, name = id, title = 'How the training went', note = '', x = 'Step', forest = false }) {
  const best = held ? A.bestStep(held) : -1, words = forest ? S.settling({ steps, loss }) : S.curves({ steps, loss, held, settled: A.settledAt(loss), best, name, more }), list = [{ label: held ? 'Rows it learned from' : up(name), x: steps, y: loss, tone: MAIN }, ...(held ? [{ label: 'Held-out rows', x: steps, y: held, tone: TONES[0] }] : [])]
  return figure(title, words, html`${list.length > 1 && key(list)}${lines({ list, names: [x, up(name)], words, whole: true, dot: best >= 0 && best < steps.length - 1 ? [steps[best], held[best]] : null })}`, { note })
}

/* ── Models without an answer. What is shown comes from fewer.js; open: { map, keeps, ties, near, copies } or { strange, limit } ── */
const WARM = [201, 72, 15], COOL = [31, 111, 196]
/** One dot of class i: filled, then hollow, then a square, so that more than eight can be told apart. */
const dot = (x, y, i) => i < 0 ? html`<circle cx="${x}" cy="${y}" r="1.3" fill="#b9b9be"/>` : i < 8 ? html`<circle cx="${x}" cy="${y}" r="1.9" fill="${TONES[i]}"/>` : i < 16 ? html`<circle cx="${x}" cy="${y}" r="1.7" fill="#fff" stroke="${TONES[i % 8]}" stroke-width="1"/>` : html`<rect x="${r1(x - 1.6)}" y="${r1(y - 1.6)}" width="3.2" height="3.2" fill="${TONES[i % 8]}"/>`
const classKey = (classes, none) => html`<p class="key">${classes.map((label, i) => html`<span><svg width="9" height="9" viewBox="0 0 5 5" aria-hidden="true">${dot(2.5, 2.5, i)}</svg>${label}</span>`)}${none && html`<span><svg width="9" height="9" viewBox="0 0 5 5" aria-hidden="true">${dot(2.5, 2.5, -1)}</svg>${none}</span>`}</p>`
function mapped(f, { m, hue }) {
  const { on, n, k } = m.places, x = Array.from({ length: n }, (_, i) => on[2 * i]), y = Array.from({ length: n }, (_, i) => on[2 * i + 1]), names = F.newNames(f, 2), words = S.onMap(hue.a, hue, m.near.K), step = Math.max(1, n / DOTS), few = Array.from({ length: Math.min(n, DOTS) }, (_, i) => Math.floor(i * step)), [lo, hi] = ends(hue.v), marks = hue.classes && F.folded(hue.v, hue.classes, S.mostMixed(hue.a))
  const tone = (v) => mix(0.22 + 0.78 * ((v - lo) / (hi - lo)), COOL), seen = marks && new Set(marks.c)
  return figure('The rows in the new columns', words, html`${marks && classKey(marks.classes, seen.has(-1) && (marks.none ?? 'No class'))}${field({ x: airy(ends(x)), y: airy(ends(y)), names: [names[0], k > 1 ? names[1] : ''], high: 240, words }, (X, Y) => html`${few.map((i) => (marks ? dot(X(x[i]), Y(y[i]), marks.c[i]) : Number.isFinite(hue.v[i]) && html`<circle cx="${X(x[i])}" cy="${Y(y[i])}" r="1.9" fill="${tone(hue.v[i])}"/>`))}`)}`, { note: S.join(marks ? `Coloured by “${S.bare(hue.name)}”.` : `The darker, the higher is “${S.bare(hue.name)}”: from ${S.value(lo, hue.name)} to ${S.value(hi, hue.name)}.`, S.aboutMap(m.places, f.slug), few.length < n ? `${big(few.length)} of them are drawn.` : '') })
}
function kept(f, m) {
  let sum = 0
  const x = m.values.map((_, i) => i + 1), words = S.keeps(m), list = [{ label: 'Together with those before', x, y: m.values.map((v) => (sum += v)), tone: MAIN }, { label: 'This one alone', x, y: m.values, tone: TONES[0] }, { label: '90%', x: [1, x.length], y: [0.9, 0.9], tone: QUIET, dash: true }]
  return figure('How much the new columns keep', words, html`${key(list)}${lines({ list, range: [0, 1.02], names: ['New columns', 'Kept'], words, whole: true, dot: [m.k, list[0].y[m.k - 1]] })}`, { note: f.slug === 'kernel-pca' ? 'The dot is this model. The differences are measured as the kernel sees them.' : S.join('The dot is this model.', S.asNames(f.data?.columns)) })
}
function cells(v, [h, w], words, rgb) { const top = Math.max(...Array.from(v, Math.abs), 1e-12); return html`<svg class="photo" viewBox="0 0 ${w} ${h}" role="img" aria-label="${words}">${Array.from(v, (c, j) => html`<rect x="${(j % w) + 0.04}" y="${Math.floor(j / w) + 0.04}" width="0.92" height="0.92" fill="${mix(0.05 + 0.95 * (Math.abs(c) / top) ** 0.8, rgb(c))}"/>`)}</svg>` }
function tied(f, T) {
  const names = F.newNames(f, T.k).slice(0, 6), signal = f.slug === 'independent-components', title = signal ? 'Which columns a signal is in' : 'What the new columns are made of', photo = F.photo(f.data)
  if (photo) return figure(`${title}: ${names[0].toLowerCase()}`, `${names[0]} makes some points of the picture brighter and others darker.`, cells(Float64Array.from({ length: T.d }, (_, j) => T.pull[j * T.k]), photo, 'Where it makes the picture brighter and darker', (v) => (v < 0 ? COOL : WARM)), { note: 'Orange points get brighter as it grows, blue ones darker.' })
  const cols = F.tiedMost(T, 9), half = roomOf(names) <= HALF
  return figure(title, S.ties(T, f.columns, names), html`<div class="swipe"><table class="cross" style="min-width:${roomOf(names)}px"><thead><tr><td></td>${names.map((n) => html`<th scope="col">${n}</th>`)}</tr></thead><tbody>${cols.map((j) => html`<tr><th scope="row">${S.bare(f.columns[j])}</th>${names.map((_, c) => { const v = T.r[j * T.k + c]; return html`<td style="background:${mix(Math.abs(v) ** 1.2 * 0.6, v < 0 ? COOL : WARM)}">${S.tie(v)}</td>` })}</tr>`)}</tbody></table></div>`, { wide: !half, note: `1: both rise together, −1: one falls as the other rises.${T.d > cols.length ? ` The ${cols.length} columns with the strongest ties, out of ${big(T.d)}.` : ''}${T.of > names.length ? ` The first ${names.length} of ${big(T.of)} new columns.` : ''}` })
}
function stayed(t) {
  const x = Array.from(t.share, (_, i) => i + 1), words = S.stays(t), list = [{ label: 'On this map', x, y: t.share, tone: MAIN }, { label: 'By chance', x, y: t.chance, tone: QUIET, dash: true }]
  return figure('Do neighbours stay neighbours?', words, html`${key(list)}${lines({ list, range: [0, 1.02], names: ['Nearest rows that are compared', 'Share that stays'], words, whole: true, dot: [t.K, t.near] })}`, { note: S.trusted(t, t.of) })
}
function rebuilt(f, m) {
  const from = `Measured on ${S.count(m.n)} it ${m.held ? 'has not seen' : 'learned from'}.`, photo = F.photo(f.data)
  if (photo) { const { worst, share } = F.spots(m), words = S.copiesOfPictures(Math.floor(worst / photo[1]), worst % photo[1], share); return figure('Where the copies go wrong', words, cells(m.lost, photo, words, () => [154, 91, 0]), { note: `The darker a point, the more of it is lost. ${from}` }) }
  const words = S.copies(m.columns), few = m.columns.slice(0, 10)
  return few.length > 0 && figure('Which columns it rebuilds worst', words, bars(few.map((c) => ({ name: S.bare(c.name), value: Math.min(1, c.share), text: S.lostShare(c.share) })), { most: 1, words }), { note: `The share of the differences that is lost.${m.columns.length > few.length ? ` The ${few.length} worst of ${big(m.columns.length)} columns.` : ''} ${from}` })
}
const strange = ({ L, list, say: words, note }) => figure('The most unusual rows', words, bars(list.map((e) => ({ name: `${up(L.rowName(e.i))}${e.cls || e.text ? ': ' : ''}${[e.cls, e.text].filter(Boolean).join(', ')}`, value: e.score, text: S.plain(e.score) })), { words, pairs: true }), { note })
function limited(f, { U, line, name, note }) {
  const now = F.above(U.score, line.start, line.yes), words = S.atLimit(now, U.n, name), H = 120, base = line.down ? 62 : 104, { scale, up: u, down: d } = line, share = (c) => { const s = c.reduce((a, v) => a + v, 0) || 1; return Array.from(c, (v) => v / s) }, a = share(u), b = d && share(d), top = Math.max(...a, ...(b ?? [0])) || 1, wide = W / a.length, at = r1(scale.at(line.start) * W)
  const bar = (v, i, down) => { const h = r1((v / top) * (down ? 40 : base - 6)); return v > 0 && html`<rect x="${r1(i * wide + 0.6)}" width="${r1(wide - 1.2)}" y="${down ? base + 1 : r1(base - h)}" height="${h}" fill="${down ? '#a9a9ae' : '#c9480f'}"/>` }
  return figure('Where the line is drawn', words, html`${name && key([{ label: `Really ${name}`, tone: '#c9480f' }, { label: 'All others', tone: '#a9a9ae' }])}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${words}">${a.map((v, i) => bar(v, i, false))}${b?.map((v, i) => bar(v, i, true))}<line x1="${at}" x2="${at}" y1="2" y2="${H - 16}" stroke="${INK}" stroke-width="1.4"/><text x="0" y="${H - 4}">${S.plain(scale.lo)}</text><text x="${Math.min(W - 60, Math.max(60, at))}" y="${H - 4}" text-anchor="middle">${S.plain(line.start)}</text><text x="${W}" y="${H - 4}" text-anchor="end">${S.plain(scale.hi)}</text></svg>${name && html`<table class="cross"><thead><tr><td></td><th scope="col">Marked</th><th scope="col">Not marked</th></tr></thead><tbody><tr><th scope="row">Is ${S.named(name)}</th><td>${big(now.tp)}</td><td>${big(now.fn)}</td></tr><tr><th scope="row">Is not</th><td>${big(now.fp)}</td><td>${big(now.tn)}</td></tr></tbody></table>`}`, { note: S.join(name && d && S.bothSides(now.tp + now.fn, now.fp + now.tn, name), note) })
}
/** The pictures of a model without an answer, the most telling first. */
const opened = (f, o) => (o ? [o.map && mapped(f, o.map), o.strange && strange(o.strange), o.limit && !o.limit.line.scale.flat && limited(f, o.limit), o.keeps?.values.length > 1 && kept(f, o.keeps), o.ties && tied(f, o.ties), o.near && stayed(o.near), o.copies && rebuilt(f, o.copies)].filter(Boolean) : [])
/** What each place of a picture is worth to the model. */
function places(m, [h, w], words) {
  const top = Math.max(...m.columns.map((c) => c.mean), 1e-12)
  return figure('Where it looks', words, html`<svg class="photo" viewBox="0 0 ${w} ${h}" role="img" aria-label="${words}">${m.columns.map((c) => html`<rect x="${(c.j % w) + 0.04}" y="${Math.floor(c.j / w) + 0.04}" width="0.92" height="0.92" fill="${mix(0.05 + 0.95 * Math.max(0, c.mean / top) ** 0.8, [154, 91, 0])}"/>`)}</svg>`, { note: 'The darker a place, the more right answers are lost when it is shuffled.' })
}
const looksAt = (f, { m, unit, words, photo = null }) => photo ? places(m, photo, words) : figure('What it looks at', words, bars(m.columns.slice(0, 10).map((c) => ({ name: S.bare(f.columns[c.j]), value: Math.max(0, c.mean), text: unit(c.mean) })), { words }), { note: `What the model loses when one column is shuffled, ${f.k ? 'in points of accuracy' : 'as a greater mean error'}.` })

/** Words of an author: their numbers as everywhere else, and what stands between $ as mathematics. */
const told = (text, tex = null) => String(text ?? '').split(/\$([^$]+)\$/).map((part, i) => (i % 2 ? (tex ? math(tex(part, false)) : part) : readable(part, { years: true })))

const fact = (name, value) => (value === null || value === undefined || value === '' ? '' : html`<div><dt>${name}</dt><dd>${value}</dd></div>`)
/** What was asked, in one line. */
const asked = ({ facts: f, data: t, page, result }) => {
  const own = S.ownColumns(t?.columns).length || f.columns.length, from = t?.picture ? `the ${big(own)} brightness values of a picture` : S.count(own, 'column')
  if (!own && f.kind === 'class' && result?.d) return `To be predicted: one of ${big(f.k)} classes, from ${S.count(result.d, 'column')}.` // the rows lie where it was trained
  if (own && f.kind === 'other' && (f.asked === 'reduction' || f.asked === 'anomaly')) return f.asked === 'anomaly' ? `To be found: rows that are unlike the others, by ${from}.` : `To be made: fewer columns out of ${from}.`
  if (!own || (f.kind !== 'class' && f.kind !== 'number' && f.kind !== 'groups')) return readable(page?.about ?? '', { years: true })
  return f.kind === 'groups' ? `To be found: groups of rows that are alike, by ${from}.` : S.bare(f.target) && `To be predicted: “${S.bare(f.target)}”${S.unitOf(f.target) ? ` in ${S.unitOf(f.target)}` : ''}, from ${from}.`
}
/** As many names as have room, and how many more there are. */
const some = (names, room) => { let n = 0, long = 0; while (n < names.length && (n < 2 || long + String(names[n]).length < room)) long += String(names[n++]).length + 2; return n >= names.length - 1 ? names.join(', ') : `${names.slice(0, n).join(', ')} and ${big(names.length - n)} more` }
function data({ facts: f, data: t, result, credit }) {
  const own = S.ownColumns(t?.columns), names = own.length ? own.map((c) => c.name) : f.columns, train = result.n?.train ?? result.rows?.train?.length, test = result.n?.test ?? result.rows?.test?.length, asks = f.kind === 'class' || f.kind === 'number', n = train + (test ?? 0) || (t?.n ?? f.at?.n ?? 0)
  return html`<section><h2>Data</h2><dl>${fact('Table', t?.title && together(t.title))}${n > 0 && fact('Rows', `${f.from ? `${big(f.from.rows)}, of which ${big(n)} were picked by chance` : big(n)}${test ? `: ${big(train)} to learn from, ${big(test)} held back` : asks ? ', none held back' : ''}`)}
${f.kind === 'class' && fact(S.count(f.classes.length, 'class', 'classes'), some(f.classes, 90))}
${names.length > 0 && fact(t?.picture ? 'Columns' : S.count(names.length, 'column'), t?.picture ? `${big(names.length)} brightness values of a picture` : some(names, 130))}</dl>${credit && html`<div class="credit">${String(credit).split('\n').filter(Boolean).slice(0, 6).map((l, i) => html`<p>${linked(i ? l : `Source: ${t?.title && l.startsWith(`${t.title}: `) ? l.slice(t.title.length + 2) : l}`)}</p>`)}</div>`}</section>`
}
function settings({ model, title, result, run }, whole) {
  const way = model?.ways?.find((w) => w.id === result.way), p = (model?.params ?? []).filter((e) => (!e.ways || e.ways.includes(result.way)) && result.params?.[e.id] !== undefined), where = run?.job?.where ?? 'browser'
  return html`<section${whole && html` class="whole"`}><h2>Model: ${title}</h2><dl${whole && html` class="many"`}>${(model?.ways?.length ?? 0) > 1 && way && fact('Way', readable(way.label))}${p.map((e) => fact(readable(e.label ?? S.nameOfId(e.id)), settingText(e, result.params[e.id])))}${fact('Seed', result.seed)}${result.steps > 0 && !p.some((e) => result.params[e.id] === result.steps) && fact('Steps', big(result.steps))}${fact(`Time ${({ browser: 'in the browser', server: 'on a server', gpu: 'on a graphics card' })[where] ?? 'elsewhere'}`, result.ms > 0 ? S.time(result.ms) : '')}</dl></section>`
}
function scores({ facts: f, result }) {
  const seen = f.held && result.scores?.train ? result.scores.train : null, show = (s, v) => (!Number.isFinite(v) ? '–' : s.id === 'mae' || s.id === 'rmse' ? S.value(v, f.target) : s.form === 'percent' ? S.percent(v) : S.plain(v)), guess = f.scores.some((s) => s.than)
  if (!f.scores.length) return ''
  return html`<section class="whole"><h2>Scores</h2><div class="swipe"><table class="scores"><thead><tr><th scope="col">Score</th><th scope="col">${f.held ? 'On new rows' : f.kind === 'groups' || f.kind === 'other' ? 'Value' : 'On rows it learned from'}</th>${seen && html`<th scope="col">On rows it learned from</th>`}${guess && html`<th scope="col">${say(up(f.scores.find((s) => s.than).than.name))}</th>`}${f.scores.some((s) => s.say) && html`<th scope="col">What it means</th>`}</tr></thead>
<tbody>${f.scores.map((s) => html`<tr><th scope="row">${s.label}</th><td><b>${s.text}</b></td>${seen && html`<td>${show(s, seen[s.id])}</td>`}${guess && html`<td>${s.than?.text ?? ''}</td>`}${f.scores.some((e) => e.say) && html`<td class="means">${s.say}</td>`}</tr>`)}</tbody></table></div></section>`
}
/** Two parts of a formula that stand beside each other on the page of the model stand one below the other here. */
export function splitTex(tex) {
  const out = []; let deep = 0, from = 0
  for (let i = 0; i < tex.length; i++) {
    if (tex[i] === '\\') { const word = /^\\(qquad|quad|begin|end)(?![a-zA-Z])/.exec(tex.slice(i, i + 8))?.[1]; if (word === 'begin') deep++; else if (word === 'end') deep--; else if (word && !deep) { out.push(tex.slice(from, i)); i += word.length; from = i + 1; continue } i++; continue }
    if (tex[i] === '{') deep++; else if (tex[i] === '}') deep--
  }
  out.push(tex.slice(from))
  return out.map((t) => t.trim().replace(/[,;]$/, '').replace(/^\\text\{\s*(and|or|with|where)\s*\}/, '').trim()).filter(Boolean)
}
function formula({ page, tex }) {
  if (!page?.math?.length || !tex) return ''
  const first = page.math.find((m) => m.id === 'model') ?? page.math[0], list = [first, page.math.find((m) => m.id === 'objective' && m !== first)].filter(Boolean)
  return html`<section class="whole"><h2>The formula</h2>${list.map((m) => html`<div class="eq"><h3>${told(m.title, tex)}</h3><div class="texs">${splitTex(m.tex).map((t) => html`<p class="tex">${math(tex(t, true))}</p>`)}</div>${m.say && html`<p>${told(m.say, tex)}</p>`}${m.signs?.length > 0 && html`<dl class="signs">${m.signs.map(([t, w]) => html`<div><dt>${math(tex(t, false))}</dt><dd>${told(w, tex)}</dd></div>`)}</dl>`}</div>`)}</section>`
}
/** What the model drew of itself at its last step. */
const itself = ({ src, w, h, title, legend = [] }) => /^data:image\/png;base64,[\w+/=]+$/.test(src) && figure(title || 'The last step', '', html`${legend.length > 0 && key(legend.map((l) => ({ ...l, tone: /^rgb\([\d, ]+\)$/.test(l.tone) ? l.tone : QUIET, shape: /^M[\d .,MLAZ-]+$/.test(l.shape) ? l.shape : null })))}<img src="${src}" width="${w}" height="${h}" alt="${title}">`, { note: title ? 'At the last step of the training.' : '' })
/** first: the picture that says most, for page one. rest: all the others. */
function pictures({ facts: f, curve, looks, groups, drawn, open }) {
  const rows = f.at?.y && f.at.n > 1, out = [], apartBy = groups?.means?.ids.length > 1 && f.data.d > 1 && groups.means
  let first = null
  if (f.kind === 'class' && rows) first = mixups(f, true), out.push(f.k > 4 && f.k <= 12 && !String(first).includes('<table class="cross') && mixups(f), looks && looksAt(f, looks), f.at.P && f.present > 1 && f.k <= 50 && found(f), f.at.P && trust(f))
  if (f.kind === 'number' && rows) first = against(f, 200), out.push(!f.r.exact && left(f), looks && looksAt(f, looks))
  if (f.kind === 'groups' && f.at) { const few = apartBy && roomOf(apartBy.ids.slice(0, 8).map(S.group)) <= HALF; first = few ? traits(f, apartBy, true) : f.groups.groups.length > 1 && sizes(f); out.push(few && f.groups.groups.length > 1 && sizes(f), groups?.s?.groups.length > 1 && apart(groups.s), apartBy && (!few || f.data.d > 7) && traits(f, apartBy)) }
  const own = opened(f, open)
  if (own.length) { first = own[0]; out.push(...own.slice(1), drawn && f.slug !== 't-sne' && f.slug !== 'umap' && itself(drawn)) } // those two draw nothing but the map
  if (!first && drawn) first = itself(drawn)
  if (curve) { if (first) out.push(training(curve)); else first = training(curve) }
  return { first: first || null, rest: out.some(Boolean) ? html`<section><h2>More pictures</h2><div class="figs">${out}</div></section>` : '' }
}

export function partOf(all) {
  const { facts: f, name, date, from, page, model, run } = all, title = page?.title ?? run?.title ?? S.nameOfId(model?.slug ?? all.result.slug ?? 'model'), main = f.scores[0], { first, rest } = pictures(all), facts = all.data ? data(all) : null, goal = asked(all)
  return html`<div class="first"><header><p class="what">${together(`${title}${all.data?.title ? ` on ${all.data.title}` : ''}${date ? `, ${date}` : ''}`)}</p><h1${String(name || title).length > 42 && html` class="long"`}>${together(String(name || title))}</h1>${goal && html`<p class="goal">${say(goal)}</p>`}</header>
<section class="answer"><div><p class="head">${say(f.head)}</p>${f.note && html`<p>${say(f.note)}</p>`}${f.small && html`<p class="note">${say(f.small)}</p>`}${all.ending && html`<p class="note">${say(`${all.ending} These are the scores of what it had learned by then.`)}</p>`}</div>
${main?.than ? html`<div>${bars([{ name: 'This model', value: main.value, text: main.text, low: main.range?.[0], high: main.range?.[1] }, { name: up(main.than.name), value: main.than.share ?? main.than.value, text: main.than.text, tone: '#a9a9ae' }], { most: f.k ? 1 : null, words: f.k ? 'Right answers' : 'Off on average, shorter is better' })}<p class="note">${f.k ? 'The share of right answers.' : 'Off on average: shorter is better.'}${main.range && f.held && ` ${S.range(main.range)}`}</p></div>` : ''}</section>
<div class="pair">${[first, facts].filter(Boolean)}${!(first && facts) && settings({ ...all, title })}</div>${first && facts && settings({ ...all, title }, true)}${scores(all)}</div>
<div class="${first && facts ? 'more' : ''}">${rest}${formula(all)}</div>
<footer><p>The same table, settings and seed give the same model again.${from ? ` Made at ${from}.` : ''}</p></footer>`.t
}

const LOOK = `
@page { margin: 13mm 15mm 15mm; @bottom-right { content: counter(page) " of " counter(pages); font: 8pt "Work Sans", system-ui, sans-serif; color: #6b6b70; } }
:root { color-scheme: light; --line: #dcdce0; --soft: #55555b; }
* { box-sizing: border-box; }
html { background: #fff; -webkit-text-size-adjust: 100%; }
body { margin: 0; background: #fff; color: #111114; font: 400 10pt/1.45 "Work Sans", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-variant-numeric: tabular-nums; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
main { max-width: 184mm; margin: 0 auto; }
h1, h2, h3, p, dl, dd, table { margin: 0; }
h1 { font-size: 20pt; font-weight: 600; line-height: 1.15; letter-spacing: -0.02em; overflow-wrap: anywhere; text-wrap: balance; }
.long { font-size: 16pt; }
h2 { margin-bottom: 5pt; font-size: 12pt; font-weight: 600; line-height: 1.3; letter-spacing: -0.01em; break-after: avoid; }
h3 { font-size: 10pt; font-weight: 600; line-height: 1.35; break-after: avoid; overflow-wrap: anywhere; }
p { text-wrap: pretty; orphans: 2; widows: 2; overflow-wrap: anywhere; }
b { font-weight: 600; }
.what, .note { font-size: 9pt; color: var(--soft); }
.what { margin-bottom: 3pt; }
.goal { margin-top: 4pt; } .first + div { padding-top: 16pt; } .first + div > :first-child { margin-top: 0; }
header { padding-bottom: 9pt; border-bottom: 1.2pt solid #111114; }
.answer, .pair, .figs { grid-template-columns: minmax(0, 1fr); }
.answer { display: grid; gap: 12pt 24pt; padding: 11pt 0 12pt; break-inside: avoid; }
.answer > div { display: grid; align-content: start; gap: 5pt; min-width: 0; }
.head { font-size: 15pt; font-weight: 600; line-height: 1.28; letter-spacing: -0.012em; text-wrap: balance; }
.pair { display: grid; gap: 18pt 24pt; padding-top: 11pt; border-top: 0.6pt solid var(--line); }
.pair > section { min-width: 0; }
dl { font-size: 9.5pt; } dl > div { display: grid; grid-template-columns: minmax(0, 41%) minmax(0, 1fr); gap: 10pt; padding: 2.6pt 0; border-top: 0.6pt solid var(--line); break-inside: avoid; }
dl > div:first-child { border-top: 0; }
dt { color: var(--soft); overflow-wrap: break-word; }
dd { overflow-wrap: anywhere; } .credit { display: grid; gap: 1.5pt; margin-top: 6pt; font-size: 8pt; line-height: 1.35; color: var(--soft); } .credit a { color: inherit; }
.many { display: grid; grid-template-columns: minmax(0, 1fr); column-gap: 20pt; } .many > div, .many > div:first-child { display: flex; justify-content: space-between; gap: 8pt; border-top: 0; border-bottom: 0.6pt solid var(--line); } .many > div { padding: 2.1pt 0; } .many dd { text-align: right; }
.whole { margin-top: 10pt; } .more > .whole:not(:first-child) { margin-top: 16pt; }
.pair > :has(.credit) dl > div, .pair > .fig + section dl > div { grid-template-columns: minmax(0, 27%) minmax(0, 1fr); }
.scores { break-inside: avoid; }
table { width: 100%; border-collapse: collapse; }
tr { break-inside: avoid; }
th, td { padding: 2.6pt 8pt 2.6pt 0; font-weight: 400; text-align: left; vertical-align: top; }
.scores th, .scores td { border-bottom: 0.6pt solid var(--line); }
.scores thead th { font-size: 9pt; color: var(--soft); vertical-align: bottom; }
.scores { font-size: 9.5pt; } .scores tr > :first-child { width: 23%; } .scores .means { width: 40%; } .scores td:not(.means) { white-space: nowrap; }
.means { font-size: 8.5pt; line-height: 1.35; color: var(--soft); }
.whole > .note { margin-top: 6pt; }
.figs { display: grid; gap: 15pt 24pt; }
.fig { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 5pt; min-width: 0; break-inside: avoid; }
.fig > p { font-size: 9.5pt; } .fig .bars { font-size: 9.5pt; } .fig .bars :is(th, td) { padding-block: 1.8pt; } .fig .pairs th { width: 47%; }
.fig > svg, .fig > img { display: block; width: 100%; height: auto; } .fig > .photo { width: 62%; }
.fig .note { font-size: 8.5pt; }
svg text { font: 400 9.5px "Work Sans", system-ui, "Segoe UI", sans-serif; fill: #55555b; font-variant-numeric: tabular-nums; }
.grid { stroke: #e6e6e9; stroke-width: 0.8; } .axis { stroke: #a9a9ae; stroke-width: 0.8; }
.key { display: flex; flex-wrap: wrap; gap: 2pt 12pt; color: var(--soft); } .key span { display: inline-flex; align-items: center; gap: 5pt; }
.answer .bars th { width: 41%; } .bars th { width: 36%; padding-right: 8pt; overflow-wrap: anywhere; } .bars td { vertical-align: middle; } .bars td:nth-child(2) svg { display: block; width: 100%; height: 7pt; } .bars .n { width: 1%; padding-right: 0; text-align: right; white-space: nowrap; font-weight: 600; }
.cross { table-layout: fixed; border-collapse: separate; border-spacing: 2pt; }
.cross th, .cross td { padding: 4pt 1.5pt; } .cross th { font-size: 9pt; overflow-wrap: break-word; } .cross tr > :first-child { width: 24%; }
.cross thead th { vertical-align: bottom; text-align: center; } .cross thead .corner { text-align: left; color: var(--soft); }
.cross td { text-align: center; } .cross .sum { font-size: 9pt; } .cross tfoot th { color: var(--soft); }
.swipe { min-width: 0; overflow-x: auto; }
.tight th, .tight td { padding: 3pt 1pt; font-size: 8pt !important; } .small { table-layout: auto; border-spacing: 1.5pt; } .small th, .small td { padding: 2.2pt 1pt; } .cross.small tr > :first-child { width: auto; }
.eq { display: grid; grid-template-columns: minmax(0, 1fr); gap: 5pt; break-inside: avoid; } .eq + .eq { margin-top: 12pt; }
.texs { display: flex; flex-wrap: wrap; align-items: center; gap: 2pt 30pt; } .tex { min-width: 0; max-width: 100%; padding: 3pt 0; overflow-x: auto; } .tex math { display: inline-block; font-size: 1.22em; } .tex:empty { display: none; }
.signs { columns: 1; margin-top: 2pt; font-size: 9.5pt; } .signs > div { display: flex; gap: 8pt; padding: 1.5pt 0; border: 0; } .signs dt { flex: none; min-width: 30pt; color: #111114; } .signs dd { color: var(--soft); }
.katex-error { color: inherit !important; }
footer { margin-top: 16pt; padding-top: 8pt; border-top: 0.6pt solid var(--line); font-size: 8.5pt; color: var(--soft); break-inside: avoid; }
@media (min-width: 560px) { .answer, .pair, .figs { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .many { grid-template-columns: repeat(3, minmax(0, 1fr)); } .wide { grid-column: 1 / -1; } .signs { columns: 3; column-gap: 20pt; } .signs > div { break-inside: avoid; } }
@media print { .first + .more { padding-top: 0; break-before: page; } }
@media screen { body { padding: 24px 20px 40px; } @media (min-width: 900px) { body { padding: 15mm; } } }`

export function reportOf(all) {
  const title = all.name || all.page?.title || 'Report'
  return html`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:"><title>${title}</title>
<style>${new Safe(/<\/?style/i.test(all.font ?? '') ? '' : all.font ?? '')}${new Safe(LOOK)}</style></head><body><main>${new Safe(partOf(all))}</main></body></html>`.t
}
/** Penguins, Decision tree → penguins-decision-tree.html */
export const fileName = (name) => `${String(name ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'report'}.html`
