// The printed report (src/ml/ui/analysis/report.js): names out of a visitor's table stay text wherever they stand, tags are closed, and a
// report of every model can be read. Run by test-analysis.mjs; `node scripts/ml/test-analysis.mjs report` alone.
import { readdirSync } from 'node:fs'
import katex from 'katex'
import { problemWith, runModel } from '../../src/ml/core/run.js'
import { curvesOf, factsOf } from '../../src/ml/ui/analysis/facts.js'
import { fileName, html, partOf, reportOf, splitTex } from '../../src/ml/ui/analysis/report.js'

const MODELS = new URL('../../src/ml/models/', import.meta.url), TRY = ['penguins', 'auto-mpg', 'blobs', 'flats', 'moons', 'messages', 'series', 'ratings', 'digits'], OURS = ['data', 'section', 'header', 'footer', 'main', 'div', 'p', 'h1', 'h2', 'h3', 'dl', 'dt', 'dd', 'b', 'span', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'svg', 'path', 'line', 'rect', 'circle', 'text']
const SAFE = 'class colspan scope aria-label aria-hidden role style viewBox width height preserveAspectRatio x y x1 x2 y1 y2 cx cy r d fill stroke stroke-width stroke-dasharray stroke-linejoin text-anchor'.split(' ')
const tex = (t, block) => katex.renderToString(t, { throwOnError: false, displayMode: block, strict: 'ignore', output: 'mathml' })
/** What is wrong with the tags of a text: one that is not ours, one that stays open, an attribute that does something. */
function wrongIn(text) {
  const open = []
  for (const m of text.replace(/<math[\s\S]*?<\/math>/g, '').matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|</g)) {
    if (!m[2]) return `a loose < before “${text.slice(m.index, m.index + 50)}”`
    if (!OURS.includes(m[2])) return `the tag ${m[2]}`
    const odd = [...m[3].matchAll(/([\w:-]+)(?:="[^"]*")?/g)].map((e) => e[1]).find((e) => !SAFE.includes(e)); if (odd) return `the attribute ${odd} of ${m[2]}`
    if (m[1]) { if (open.pop() !== m[2]) return `</${m[2]}> closes nothing` } else if (!m[4]) open.push(m[2])
  }
  return open.length ? `${open.join()} stays open` : ''
}
const words = (t) => t.replace(/<(math|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]*>/g, ' ')

export default ({ A, is, yes, loadSet }) => {
  const load = async (slug, file) => { try { return (await import(new URL(`${slug}/${file}.js`, MODELS))).default } catch (e) { if (e.code === 'ERR_MODULE_NOT_FOUND') return null; throw e } }
  const train = async (model, data, options = {}) => { const frames = [], run = runModel(model, { data, seed: 1, look: false, budget: { ms: 1500 }, onFrame: (f) => frames.push({ step: f.step, values: f.values }), ...options }); return { result: await run.result, frames } }
  const all = (model, page, data, out, names) => { const facts = factsOf({ model, data, result: out.result, names }), { steps, values } = curvesOf(out.frames), loss = values.loss; return { facts, model, page, data, result: out.result, name: 'A run', date: '1 January 2027', tex, curve: loss?.filter(Number.isFinite).length > 2 ? { steps, loss, held: null, id: 'loss' } : null } }
  return {
    'report: text stays text': async () => {
      const bad = '<img src=x onerror=alert(1)>', evil = ['<script>alert(1)</script>', '"><svg onload=alert(1)>', "' onmouseover='alert(1)", '</style><script>1</script>', '&lt;b&gt;', '<!--', bad, '“<b>x</b>”']
      is('escaped', String(html`<p title="${'"<&\''}">${['<i>', html`<b>${'&'}</b>`, null, false, 0]}</p>`), '<p title="&quot;&lt;&amp;&#39;">&lt;i&gt;<b>&amp;</b>0</p>')
      const birds = await loadSet('penguins'), stone = await loadSet('concrete'), name = (i) => evil[i % evil.length]
      const dress = (t, more) => ({ ...t, title: name(0), columns: t.columns.map((c, i) => ({ ...c, name: `${name(i)}${i}` })), target: { ...t.target, name: name(1) }, ...more })
      const mine = [[dress(birds, { classes: birds.classes.map((_, i) => name(i + 3)) }), 'logistic-regression'], [dress(stone), 'linear-regression'], [dress(birds, { classes: birds.classes.map((_, i) => name(i + 3)) }), 'k-means']]
      for (const [t, slug] of mine) {
        const model = await load(slug, 'model'), page = await load(slug, 'page'), a = all(model, page, t, await train(model, t)), m = { columns: a.facts.columns.map((_, j) => ({ j, mean: 1 / (j + 1), sd: 0.01 })) }
        if (slug === 'k-means') { const s = A.finish(A.silhouetteOf(t.X, t.n, t.d, a.facts.at.p)); a.groups = { s, means: A.groupMeans(t.X, t.n, t.d, a.facts.at.p) } } else a.looks = { m, unit: (v) => `${v} ${bad}`, words: `The model leans most on “${bad}”.` }
        a.name = bad; a.date = bad; a.from = bad
        const text = partOf(a); is(`${slug}: nothing of a table becomes a tag`, wrongIn(text), ''); yes(`${slug}: but it can be read`, text.includes('&lt;img src=x onerror=alert(1)&gt;') && text.includes('&lt;script&gt;'))
        const whole = reportOf({ ...a, font: '</style><script>' }); yes(`${slug}: one title, one style, no script`, whole.match(/<title>/g).length === 1 && whole.match(/<style/g).length === 1 && whole.match(/<\/style/g).length === 1 && !/<script/i.test(whole)); yes(`${slug}: nothing is fetched`, /default-src 'none'/.test(whole) && !/(src|href)=["']?http|url\(http/i.test(whole.replace(/&[a-z#\d]+;/g, '')))
      }
      const a = all(await load('linear-regression', 'model'), null, stone, await train(await load('linear-regression', 'model'), stone)), free = (credit) => partOf({ ...a, credit }), links = (t) => [...t.matchAll(/<a href="([^"]*)" target="_blank" rel="noopener noreferrer">([^<]*)<\/a>/g)].map((m) => m[1])
      const credit = 'Strength: I-Cheng Yeh, https://archive.ics.uci.edu/dataset/165/concrete+x\nLicence: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/\nCopyright Prof. Yeh, see https://a.org/b.'
      is('a credit has its links', links(free(credit)).join(' '), 'https://archive.ics.uci.edu/dataset/165/concrete+x https://creativecommons.org/licenses/by/4.0/ https://a.org/b'); yes('and its lines', free(credit).includes('<p>Copyright Prof. Yeh, see ')); is('tags of a credit', wrongIn(free(credit).replace(/ href="https:[^"]*" target="_blank" rel="noopener noreferrer"/g, '').replace(/<(\/?)a>/g, '<$1b>')), '')
      yes('a run that was cut says why', partOf({ ...a, ending: 'Its time was up.' }).includes('Its time was up. These are the scores of what it had learned by then.') && !free('').includes('learned by then'))
      yes('no credit, no source', !free('').includes('Source') && !free(null).includes('Source')); const sly = free(`x javascript:alert(1) https://a.org/"onclick="alert(1) ${bad}`); yes('a credit can do nothing else', !/href="(?!https?:)/.test(sly) && !/\sonclick="/.test(sly.replace(/&quot;/g, '')) && sly.includes('&lt;img')); is('and its one link ends at the quote', links(sly).join(), 'https://a.org/')
      is('a formula that is no formula', wrongIn(partOf({ facts: factsOf({ result: { scores: {}, steps: 3 } }), result: { scores: {}, steps: 3 }, page: { title: 'T', math: [{ id: 'model', title: 'M', tex: 'x', say: '', signs: [] }] }, tex: () => '<img src=x onerror=1>' })), '')
      yes('a size in the title stays in one piece', partOf({ ...a, name: 'Digits, 8 × 8, Softmax regression' }).includes('>Digits, 8\u00a0×\u00a08, Softmax regression</h1>'))
      is('file names', ['Penguins, Decision tree', '../../a<b>.html', '', 'Žluťoučký kůň'].map(fileName).join(' '), 'penguins-decision-tree.html a-b-html.html report.html zlutoucky-kun.html')
    },
    'report: formulas in parts': () => {
      is('two beside each other', splitTex('a = b, \\qquad p = \\frac{1}{2}').join(' | '), 'a = b | p = \\frac{1}{2}'); is('not inside braces or an environment', splitTex('\\begin{cases} a \\quad b \\\\ c \\end{cases} \\text{x \\quad y}').length, 1); is('one', splitTex('x\\,y').join(), 'x\\,y')
    },
    'report: every model': async () => {
      let n = 0
      for (const slug of readdirSync(MODELS).filter((s) => !s.startsWith('_')).sort()) {
        const model = await load(slug, 'model'), page = await load(slug, 'page'); if (!model || !page) continue
        let data = null; if (model.needs) for (const id of [page.data?.[0], page.data?.first, ...TRY].map((s) => s?.id ?? s).filter((s) => typeof s === 'string')) { try { const d = await loadSet(id); if (!problemWith(model, d)) { data = d; break } } catch { /* not a table of its own */ } }
        let out; try { out = await train(model, data) } catch { continue } // test 'facts' tells about these
        const text = partOf(all(model, page, data, out)); n++
        is(`${slug}: tags`, wrongIn(text), ''); const raw = /\$|\d %(?! ?[\d(])/.exec(words(text)); yes(`${slug}: the words of its author are written as everywhere else (${raw && words(text).slice(Math.max(0, raw.index - 60), raw.index + 30)})`, !raw); const odd = /NaN|undefined|\[object|Infinity|“”|\bnull\b(?! hypothesis)/.exec(words(text)); yes(`${slug}: nothing odd in its words (${odd && words(text).slice(Math.max(0, odd.index - 60), odd.index + 40)})`, !odd); yes(`${slug}: no odd place in a picture`, !/="[^"]*(NaN|undefined|Infinity)[^"]*"/.test(text)); yes(`${slug}: the formulas are formulas (${/katex-error[^>]*title="([^"]{0,80})/.exec(text)?.[1]})`, !text.includes('katex-error') && !text.includes('&lt;span'))
        yes(`${slug}: a file that is not large (${Math.round(text.length / 1024)} KB)`, text.length < 700000)
      }
      yes(`reports of ${n} models`, n > 50)
    },
  }
}
