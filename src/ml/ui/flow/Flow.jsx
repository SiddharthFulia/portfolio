// A large file on its way through a model: pieces come out of the file, one after the other lies
// in the slot while the model learns from it, and is let go. Draws nothing for a run without pieces.
//
//   <Flow run={t} />      also has Pause and Go on, and asks for the same file again after the page was closed
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { still } from '../../../components/redesign/motion'
import useMedia from '../../../hooks/useMedia'
import useSeen from '../../../hooks/useSeen'
import { useRead } from '../run/training.js'
import { about, many, size } from './fmt.js'
import Rest from './Rest.jsx'
import { UNKEPT } from './words.js'
import { makeRiver } from './river.js'
import './flow.css'

const PHASE = { survey: 'Looking through the file', measure: 'Measuring every column', train: 'Training', score: 'Checking on rows it has not seen' }

function Number({ name, value, more }) {
  return <div><dt>{name}</dt><dd className="ml-num">{value}{more && <i> {more}</i>}</dd></div>
}

export default function Flow({ run: t }) {
  const [flow, remote, state, count] = useRead(t, (x) => [x.flow, x.remote, x.state, x.count])
  const waits = remote && ['queued', 'paused'].includes(remote.status)
  if (!flow && remote?.status !== 'paused' && !remote?.file) return null
  return (
    <section className="ml-panel mlf-flow" aria-label="The file on its way through the model">
      {flow && <Picture t={t} flow={flow} remote={remote} state={state} count={count} quiet={Boolean(waits)} />}
      {remote?.unkept && state === 'running' && <p className="mlf-unkept" role="status">{UNKEPT}</p>}
      <Rest run={t} />
    </section>
  )
}

function Picture({ t, flow, remote, state, count, quiet }) {
  const box = useRef(null), river = useRef(null), seen = useSeen(box), calm = useMedia('(prefers-reduced-motion: reduce)') || still()
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const r = river.current = makeRiver(box.current), ro = new ResizeObserver(r.size), look = new MutationObserver(r.paint)
    ro.observe(box.current); look.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    r.size()
    return () => { ro.disconnect(); look.disconnect(); r.end() }
  }, [])
  useEffect(() => { river.current.look(seen, calm) }, [seen, calm])
  const gone = Boolean(remote?.file) // the page was closed meanwhile: no piece is here any more
  useEffect(() => { river.current.set(gone ? { ...flow, piecesNow: [] } : flow) }, [flow, gone])
  useEffect(() => { river.current.rest(quiet || state !== 'running') }, [quiet, state])
  useEffect(() => { const list = []; for (const f of t.frames) if (f.values?.loss !== undefined) list.push(f.values.loss); river.current.loss(list) }, [t, count])

  const { phase, pass, passes, rows, rowsAll, rowsPerSecond, bytes, bytesAll, msLeft, memory, pieces, piece } = flow
  const ended = { done: 'Every row was used', stopped: 'Stopped here', failed: 'It came this far' }[state]
  const working = state === 'running' && !quiet, learns = working && !['reading', 'sending'].includes(remote?.status), hand = (flow.piecesNow ?? []).filter((p) => p.state !== 'released').reduce((n, p) => n + p.bytes, 0), held = gone ? 0 : memory ?? hand
  const hold = async () => { setBusy(true); try { await t.hold() } catch { /* it has just ended or paused by itself */ } setBusy(false) }
  return (
    <>
      <header>
        <div>
          <h3 className="text-h3">{ended ?? (quiet ? 'Read so far' : PHASE[phase] ?? 'Training')}</h3>
          <p className="ml-small">{passes > 1 && phase === 'train' ? `Pass ${pass + 1} of ${passes}. ` : ''}{working && msLeft ? `${about(msLeft).replace(/^./, (c) => c.toUpperCase())} left.` : ''}</p>
        </div>
        {learns && <Button variant="secondary" loading={busy} onClick={hold}>Pause</Button>}
      </header>
      <canvas ref={box} className="mlf-river" role="img" aria-label={`Piece ${piece} of ${pieces ?? 'the file'}, pass ${pass + 1} of ${passes ?? 1}. ${size(held)} of ${size(bytesAll)} are in memory.`} />
      <dl className="mlf-numbers">
        <Number name="Rows per second" value={quiet ? '0' : rowsPerSecond ? many(rowsPerSecond) : '–'} />
        <Number name="Rows this pass" value={many(rows)} more={rowsAll ? `of ${many(rowsAll)}` : null} />
        <Number name="Read this pass" value={size(bytes)} more={`of ${size(bytesAll)}`} />
        <Number name="In memory now" value={held ? size(held) : 'nothing'} />
      </dl>
      {held > 0 && <div className="mlf-same">
        <span className="mlf-same-bar" aria-hidden="true"><b style={{ transform: `scaleX(${Math.max(0.004, Math.min(1, held / Math.max(1, bytesAll)))})` }} /></span>
        <p className="ml-small">The whole line is the file, {size(bytesAll)}. The bright part is what is in memory now. It does not grow, however large the file is.</p>
      </div>}
    </>
  )
}
