// A run as one page: over everything else, as it will be printed, with two ways to take it along.
//
//   <Report model={{ slug, model, page }} data={data} run={run} result={run.result} names={{ classes, target, columns }} name="Penguins, Decision tree" onClose={() => …} />
//     the props of <Analysis>, and name, which is the heading, the title of the PDF and the name of the file
//     credit  who made the table and its licence, as creditOf of src/ml/data gives it; '' for a table of the visitor. Left out, it is looked up by data.id
// The page stands in a frame of its own, in which nothing runs. What the model looks at is asked while the page is already there.
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Download, Printer, X } from 'lucide-react'
import { still } from '../../../components/redesign/motion'
import { Button } from '../../../components/ui'
import { saveBlob } from '../../../lib/saveFile'
import * as A from '../../core/analysis.js'
import { takeRows } from '../../core/data.js'
import { endingOf } from '../studio/ending.js'
import { factsOf } from './facts.js'
import { opens } from './fewer.js'
import { openOf } from './open.js'
import { asMeasured } from './Groups.jsx'
import { ground, lost, photoOf, shuffled, twinsOf } from './Influence.jsx'
import { mainCurve } from './Learning.jsx'
import { fileName, partOf, reportOf } from './report.js'
import * as S from './say.js'
import { drawnOf } from './drawn.jsx'
import { typeface } from './typeface.js'
import './analysis.css'

export default function Report({ model, data: table, run, result, names = null, task = null, name = '', credit = null, onClose }) {
  const sheet = useRef(null), frame = useRef(null), text = useRef(''), ready = useRef(false), id = useId()
  const f = useMemo(() => factsOf({ model: model?.model, asked: task, data: table, result, names }), [model, table, result, names, task]), { data } = f
  const [page, setPage] = useState(''), [busy, setBusy] = useState('Putting the page together'), [failed, setFailed] = useState(false), [turn, setTurn] = useState(0)

  useLayoutEffect(() => {
    const el = sheet.current, { style } = document.documentElement, before = style.overflow
    el.showModal(); el.focus(); style.overflow = 'hidden'
    return () => { style.overflow = before }
  }, [])
  const close = useCallback(() => {
    const el = sheet.current, done = () => { el?.close(); onClose?.() }
    if (!el || still()) { done(); return }
    el.dataset.closing = ''; setTimeout(done, 170)
  }, [onClose])

  useEffect(() => {
    let on = true
    ready.current = false; setFailed(false); setBusy('Putting the page together')
    const show = (all) => {
      if (!on) return
      text.current = reportOf(all)
      const main = ready.current && frame.current?.contentDocument?.querySelector('main')
      if (main) main.innerHTML = partOf(all); else setPage(text.current) // what is read already stays where it is
    }
    const go = async () => {
      const [katex, font, drawn, made] = await Promise.all([import('katex').then((m) => m.default, () => null), typeface(), (f.kind !== 'other' && f.at?.y) || f.kind === 'groups' ? null : drawnOf({ page: model?.page, frames: run?.frames, names: f.truth && { classes: f.truth } }).catch(() => null), credit ?? import('../../data/index.js').then((m) => m.creditOf?.(data?.id) ?? '', () => '')]) // a licence that asks for its name gets it, also when a page forgets to hand it on
      const all = {
        facts: f, model: model?.model, page: model?.page, data, result, run, name, font, drawn, credit: made, ending: endingOf({ state: run?.state, result }), from: window.location.host ? `${window.location.host}/ml` : '', curve: mainCurve(run, result, f.kind, model?.model, { page: model?.page, asked: f.asked }),
        date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), tex: katex && ((t, block) => katex.renderToString(t, { throwOnError: false, displayMode: block, strict: 'ignore', output: 'mathml' })),
      }
      if (f.kind === 'groups' && f.at && data?.X && f.groups.groups.length > 1) {
        all.groups = { s: await A.drive(A.silhouetteOf(asMeasured(f), f.at.n, data.d, f.at.p), { stop: () => !on }), means: A.groupMeans(f.at.rows && f.at.n < data.n ? takeRows(data.X, data.d, f.at.rows) : data.X, f.at.n, data.d, f.at.p) }
      }
      show(all)
      if (on && opens(f, run)) { setBusy('Working out the pictures'); all.open = await openOf(f, run, () => !on); show(all) }
      if (on && f.at?.y && f.at.n > 1 && f.at.rows && data?.X && data.d > 1 && f.k !== 1 && (f.kind === 'class' || f.kind === 'number') && typeof run?.predict === 'function') {
        setBusy('Asking the model what it looks at')
        const G = ground(f), m = await A.drive(shuffled(f, run, G), { stop: () => !on }).catch(() => null), photo = m && photoOf(f, G)
        if (m?.columns?.length) { all.looks = { m, unit: lost(f), photo, words: photo ? S.pixels(m, photo) : S.importance(m, f, f.k ? 'class' : 'number', twinsOf(m, G)) }; show(all) }
      }
    }
    go().catch((e) => { if (on) { console.error(e); setFailed(true) } }).finally(() => { if (on) setBusy('') })
    return () => { on = false }
  }, [f, model, data, run, result, name, credit, turn])

  // A key pressed inside the page belongs to the frame, so Escape is heard there as well.
  const shown = () => { ready.current = true; frame.current.contentDocument?.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close() } }) }
  const print = () => { const w = frame.current?.contentWindow; w?.focus(); w?.print() }
  const save = () => saveBlob(new Blob([text.current], { type: 'text/html;charset=utf-8' }), fileName(name))
  return createPortal(
    <dialog ref={sheet} className="mla-sheet" tabIndex={-1} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); close() }}>
      <header>
        <div><h2 id={id}>Report</h2><p className="ml-small" role="status">{busy}</p></div>
        <div className="mla-sheet-acts">
          <Button variant="primary" className="!min-h-[44px]" icon={<Printer size={17} aria-hidden />} disabled={!page} onClick={print}>Print or save as PDF</Button>
          <Button className="!min-h-[44px]" icon={<Download size={17} aria-hidden />} disabled={!page} onClick={save}>Save as one file</Button>
        </div>
        <Button variant="subtle" className="mla-sheet-x !min-h-[44px] !min-w-[44px]" icon={<X size={20} aria-hidden />} aria-label="Close the report" onClick={close} />
      </header>
      <div className="mla-sheet-page">
        {failed ? <div className="mla-sheet-gone"><p>The page could not be put together.</p><Button className="!min-h-[44px]" onClick={() => setTurn((t) => t + 1)}>Try again</Button></div>
          : page && <iframe ref={frame} title={`Report: ${name || 'the run'}`} sandbox="allow-same-origin allow-modals allow-popups allow-popups-to-escape-sandbox" srcDoc={page} onLoad={shown} />}
      </div>
    </dialog>, document.body)
}
