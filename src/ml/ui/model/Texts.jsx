// The parts of a model's page that are words and formulas.
import { useMemo, useState } from 'react'
import { ArrowUpRight, Check, ChevronsDown, Download, RotateCcw, StepForward, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import { saveBlob } from '../../../lib/saveFile'
import { setOf } from '../../data/index.js'
import { MODELS } from '../../list.js'
import { familyOf } from '../../families.js'
import Code, { CopyCode } from '../parts/Code'
import Level from '../parts/Level'
import { shown } from '../parts/Param'
import Tex from '../parts/Tex'
import { readable } from '../../core/fit.js'
import { useRead } from '../run/training'
import Formula from './Formula'
import { cell } from './rows'
import Said, { Paragraphs, plain } from './Said'

const ToRun = ({ onClick, children }) => <Button variant="bare" className="mlm-show" onClick={onClick}>{children}<ArrowUpRight size={16} aria-hidden /></Button>

/** Which formulas and phases are at work in the run on show, and where first. */
export function useFirsts(t) {
  const [count, state] = useRead(t, (r) => [r.state === 'running' ? 0 : r.count, r.state])
  return useMemo(() => {
    const eq = new Map(), phase = new Map()
    if (count) t.frames.forEach((f, i) => { if (f.eq && !eq.has(f.eq)) eq.set(f.eq, i); if (!phase.has(f.phase)) phase.set(f.phase, i) })
    return { eq, phase }
  }, [t, count, state])
}

export function Idea({ page }) {
  const [first, ...rest] = page.idea
  return (
    <div className="mlm-idea">
      <p className="mlm-first-words"><Said>{first}</Said></p>
      <div className="ml-prose"><Paragraphs of={rest} /></div>
      {page.also?.length > 0 && <p className="ml-small">Also called {page.also.map((a, i) => <span key={a}>{i > 0 && (i === page.also.length - 1 ? ' and ' : ', ')}<b>{a}</b></span>)}.</p>}
    </div>
  )
}

export function Steps({ page, way, firsts, onShow }) {
  const phases = page.phases.filter((p) => !p.ways || p.ways.includes(way)), math = new Map(page.math.map((m) => [m.id, m]))
  return (
    <ol className="mlm-steps">
      {phases.map((p) => (
        <li key={p.id}>
          <div className="mlm-step-name"><h3 className="text-h3">{p.title}</h3>{firsts.phase.has(p.id) && <ToRun onClick={() => onShow(firsts.phase.get(p.id))}><span>See it<span className="sr-only">: {p.title}</span></span></ToRun>}</div>
          <div>
            <p><Said>{p.say}</Said></p>
            {p.eq?.length > 0 && <p className="mlm-uses">{p.eq.map((e) => <a key={e} href={`#math-${e}`}>{math.get(e)?.title}</a>)}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

export const Signs = ({ of }) => (of?.length ? <dl className="mlm-signs">{of.map(([sign, means]) => <div key={sign}><dt><Tex>{sign}</Tex></dt><dd><Said>{means}</Said></dd></div>)}</dl> : null)

export function Maths({ page, upTo, firsts, onShow }) {
  return (
    <div className="mlm-math">
      {page.math.slice(0, upTo).map((m) => (
        <article key={m.id} id={`math-${m.id}`} tabIndex={-1} aria-label={m.title}>
          <div className="mlm-math-top"><h3 className="text-h3">{m.title}</h3>{firsts.eq.has(m.id) && <ToRun onClick={() => onShow(firsts.eq.get(m.id))}><span>See it at work<span className="sr-only">: {m.title}</span></span></ToRun>}</div>
          <p><Said>{m.say}</Said></p>
          <div className="mlm-math-body"><Formula className="mlm-formula">{m.tex}</Formula><Signs of={m.signs} /></div>
        </article>
      ))}
    </div>
  )
}

/** The derivation: one line more with each press, so that there is time to follow. */
export function Derive({ page }) {
  const all = page.derive, [n, setN] = useState(1), over = n >= all.length
  return (
    <div className="mlm-derive">
      <ol aria-live="polite">{all.slice(0, n).map((s, i) => <li key={i} data-new={(n > 1 && i === n - 1) || undefined}><Formula>{s.tex}</Formula><p><Said>{s.say}</Said></p></li>)}</ol>
      <div className="mlm-derive-go">
        {over
          ? <Button size="large" icon={<RotateCcw size={17} />} onClick={() => setN(1)}>Start over</Button>
          : <><Button size="large" icon={<StepForward size={17} />} onClick={() => setN(n + 1)}>Next step</Button><Button size="large" variant="subtle" icon={<ChevronsDown size={17} />} onClick={() => setN(all.length)}>Show all</Button></>}
        <span className="ml-num ml-small" aria-live="off">{n} of {all.length}</span>
      </div>
    </div>
  )
}

export function Cost({ page, t }) {
  const result = useRead(t, (r) => r.result), { train, predict, memory, say } = page.cost, more = page.large?.gpu ? setOf(page.large.gpu) : null
  return (
    <>
      <dl className="mlm-cost">{[['Training', train], ['One new row', predict], ['Memory', memory]].map(([name, o]) => <div key={name}><dt>{name}</dt><dd><Tex>{o}</Tex></dd></div>)}</dl>
      <p className="ml-lead"><Said>{say}</Said></p>
      {result && result.n.train > 0 && <p className="ml-small mlm-measured">Measured in the run above: {readable(result.n.train)} rows, {readable(result.steps)} {result.steps === 1 ? 'round' : 'rounds'}, <span className="ml-num">{result.ms < 10 ? result.ms.toFixed(1) : readable(Math.round(result.ms))} ms</span> with all its pictures.</p>}
      {more && <p className="ml-small mlm-measured">On the graphics card it can learn from {readable(more.rows)} {more.task === 'pictures' ? 'pictures' : 'rows'}: <Link className="ml-link" to={`/ml/studio?set=${more.id}&model=${page.slug}`}>Train it on {more.title}</Link></p>}
    </>
  )
}

export function Fits({ page }) {
  const list = (items, good) => <ul data-good={good || undefined}>{items.map((x) => <li key={x}>{good ? <Check size={19} aria-hidden /> : <X size={19} aria-hidden />}<span><Said>{x}</Said></span></li>)}</ul>
  return (
    <div className="mlm-fits">
      <div><h3 className="text-h3">Good for</h3>{list(page.good, true)}</div>
      <div><h3 className="text-h3">Not good for</h3>{list(page.bad)}</div>
    </div>
  )
}

export const Mistakes = ({ page }) => <ul className="mlm-mistakes">{page.mistakes.map((m) => <li key={m}><Said>{m}</Said></li>)}</ul>

const libraryOf = (code) => code.libraryName ?? (/\bimport torch|from torch\b/.test(code.library) ? 'PyTorch' : /sklearn/.test(code.library) ? 'scikit-learn' : 'With a library')
// What the tests have compared between this code and the model of the page.
const SAME = {
  exact: 'With the same data it gives the same numbers as the model on this page.',
  labels: 'With the same data it puts the rows into the same groups as the model on this page.',
  sign: 'With the same data it gives the same numbers as the model on this page, up to the sign.',
  score: 'With the same data it reaches the same score as the model on this page.',
}
export function CodeOf({ page, model }) {
  const { code } = page, [kind, setKind] = useState('numpy'), text = code[kind].replace(/^\n+|\s+$/g, '')
  const way = model.ways.length > 1 && model.ways.find((w) => w.id === code.way)?.label
  const uses = Object.entries(code.params ?? {}).map(([id, v]) => { const p = model.params.find((x) => x.id === id); return p && `${p.label} ${p.kind === 'switch' ? (v ? 'on' : 'off') : p.kind === 'choice' ? p.choices.find(([c]) => c === v)?.[1] : shown(v)}` }).filter(Boolean)
  return (
    <div className="mlm-code">
      <div className="mlm-code-top">
        <CategoryRail kind="tabs" label="Code" panelId="code-panel" value={kind} onChange={setKind} options={[{ key: 'numpy', label: 'From scratch' }, { key: 'library', label: libraryOf(code) }]} />
        <div className="mlm-code-acts">
          <CopyCode key={kind} code={`${text}\n`} />
          <Button className="!min-h-[44px]" icon={<Download size={17} />} onClick={() => saveBlob(new Blob([`${text}\n`], { type: 'text/x-python' }), `${page.slug.replaceAll('-', '_')}${kind === 'library' ? '_library' : ''}.py`)}>Download</Button>
        </div>
      </div>
      <div id="code-panel" role="tabpanel" aria-label={kind === 'numpy' ? 'From scratch' : libraryOf(code)}><Code code={text} label={`${page.title} in Python`} /></div>
      <p className="ml-small">{(way || uses.length > 0) && <>Written for: {[way, ...uses].filter(Boolean).join(', ')}. </>}{SAME[code.same ?? 'exact']}</p>
    </div>
  )
}

export function Related({ page }) {
  const all = page.related.map((s) => MODELS.find((m) => m.slug === s)).filter(Boolean)
  return <ul className="mlm-rows mlm-related">{all.map((m, i) => <li key={m.slug} style={cell(all.length, i)}><Link to={`/ml/${m.slug}`} className="ml-card" style={{ '--hue': `var(--ml-${familyOf(m.slug, m.family).tone})` }}><b className="text-h3">{m.title}</b><span>{plain(m.about)}</span><Level level={m.level} /></Link></li>)}</ul>
}

export const Sources = ({ page }) => <ul className="mlm-sources">{page.sources.map((s) => <li key={s.url}><a className="ml-link" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}<span className="sr-only"> (opens in a new tab)</span></a> <span className="ml-small">{new URL(s.url).hostname.replace(/^www\./, '')}</span></li>)}</ul>
