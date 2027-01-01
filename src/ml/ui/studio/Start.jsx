// The empty studio: drop a file, paste a table, or take a sample. The drawing shows the rows of the sample under the pointer.
import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, ClipboardPaste, FileUp, X } from 'lucide-react'
import { Input } from 'antd'
import { Button } from '../../../components/ui'
import { still } from '../../../components/redesign/motion'
import { sets, setOf } from '../../data/index.js'
import { many, sizeOf } from './facts.js'
import Living from './Living'
import Rich from '../parts/Rich'
import { MakeLarge, SampleFiles, Soon } from './others'

const FIRST = [
  ['penguins', 'Which species is it?'],
  ['breast-cancer', 'For learning, no medical advice'],
  ['curve', 'Predict a number'],
  ['blobs', 'Find the groups'],
  ['moons', 'A border that bends'],
].filter(([id]) => setOf(id))
const TASKS = [['classification', 'Predict a category'], ['regression', 'Predict a number'], ['clustering', 'Find groups'], ['reduction', 'Make fewer columns'], ['anomaly', 'Find unusual rows']]
const kindOf = (set) => (set.task === 'pictures' ? 'classification' : set.task)

const Sample = ({ id, line, onTake, onLook, small }) => {
  const set = setOf(id)
  return (
    <li>
      <Button variant="bare" className="mlst-sample" onClick={() => onTake(id)} onPointerEnter={() => !set.only && onLook?.(id)} onFocus={() => !set.only && onLook?.(id)}>
        <span><b>{set.title}</b><span>{line ?? <Rich>{set.about}</Rich>}</span></span>
        <span className="ml-num">{many(set.rows)} × {set.columns}</span>
        {!small && <ArrowRight size={18} aria-hidden />}
      </Button>
    </li>
  )
}

export default function Start({ plan, dragging, saved, children }) {
  const { read, take, makeLarge, stage, source, progress } = plan, pick = useRef(null), field = useId()
  const [look, setLook] = useState(FIRST[0][0]), [side, setSide] = useState(null), [text, setText] = useState('')
  const reading = stage === 'reading', wide = side === 'samples' || side === 'large' || side === 'saved'
  const part = useRef(null)
  useEffect(() => { if (wide) part.current?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }) }, [side]) // eslint-disable-line react-hooks/exhaustive-deps
  const share = progress?.bytes ? Math.min(1, progress.read / progress.bytes) : null

  return (
    <>
      <div className="mlst-start" data-wide={wide || undefined}>
        <div className="ml-panel mlst-drop" data-over={dragging || undefined} data-side={side === 'paste' ? 'paste' : undefined}>
          {reading ? (
            <div className="mlst-reading" role="status">
              <h2 className="text-panel">Reading {source?.name}</h2>
              <div className="mlst-bar"><i style={{ scale: `${share ?? 0.3} 1` }} /></div>
              {progress && <p className="ml-small ml-num">{sizeOf(progress.read)} of {sizeOf(progress.bytes)}{progress.rows > 0 && ` · ${many(progress.rows)} rows`}</p>}
              <Button onClick={plan.leave} className="!min-h-[44px]">Stop</Button>
            </div>
          ) : side === 'paste' ? (
            <form className="mlst-paste" onSubmit={(e) => { e.preventDefault(); if (text.trim()) read(text) }}>
              <label htmlFor={field} className="text-panel">Paste your table</label>
              <Input.TextArea id={field} autoFocus value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} placeholder={'size, rooms, price\n54, 2, 210000\n71, 3, 265000\n…'} />
              <div className="mlst-row">
                <Button variant="primary" htmlType="submit" disabled={!text.trim()} className="!min-h-[48px]">Read this table</Button>
                <Button onClick={() => setSide(null)} className="!min-h-[48px]">Back</Button>
                <p className="ml-small">Names of the columns in the first line. Copied cells of a sheet work too.</p>
              </div>
            </form>
          ) : (
            <>
              <div className="mlst-words">
                <h2 className="text-h3">{dragging ? 'Let go to read it' : 'Drop a table here'}</h2>
                <p className="ml-small">CSV, Excel, JSON, Parquet or NumPy, also packed as .gz or .zip, of any size. While you train in this browser, your rows stay on this device.</p>
                <div className="mlst-row">
                  <Button variant="primary" size="large" icon={<FileUp size={18} />} className="!min-h-[48px]" onClick={() => pick.current.click()}>Choose a file</Button>
                  <Button size="large" icon={<ClipboardPaste size={18} />} className="!min-h-[48px]" onClick={() => setSide('paste')}>Paste a table</Button>
                </div>
                <input ref={pick} type="file" hidden accept=".csv,.tsv,.txt,.tab,.dat,.data,.json,.jsonl,.ndjson,.geojson,.xlsx,.xlsm,.parquet,.pq,.npy,.npz,.gz,.zip,text/*,application/json" onChange={(e) => { const [f] = e.target.files; e.target.value = ''; if (f) read(f) }} />
              </div>
              <Living id={look} task={kindOf(setOf(look))} label={`Rows of the sample “${setOf(look).title}” become points, and a model finds ${setOf(look).classes ? 'the border between the kinds' : 'the line through them'}.`} />
            </>
          )}
        </div>

        {!wide && (
          <div className="mlst-samples">
            <h2 className="text-h3">Or start with a sample</h2>
            <ul>{FIRST.map(([id, line]) => <Sample key={id} id={id} line={line} onTake={take} onLook={setLook} />)}</ul>
            <div className="mlst-row">
              <Button variant="subtle" className="!min-h-[44px] !px-2" onClick={() => setSide('samples')}>All {sets.filter((s) => TASKS.some(([t]) => t === kindOf(s))).length} samples</Button>
              <Button variant="subtle" className="!min-h-[44px] !px-2" onClick={() => setSide('large')}>Make a large one</Button>
              <Button variant="subtle" className="!min-h-[44px] !px-2" onClick={() => setSide('saved')}>Saved work</Button>
            </div>
          </div>
        )}
      </div>

      {side === 'samples' && (
        <section ref={part} className="mlst-all" aria-labelledby={`${field}-all`}>
          <header><h2 id={`${field}-all`} className="text-h3">All samples</h2><Button aria-label="Close the samples" className="!min-h-[44px] !min-w-[44px]" icon={<X size={18} />} onClick={() => setSide(null)} /></header>
          <div className="mlst-tasks">{TASKS.map(([task, title]) => {
            const mine = sets.filter((s) => kindOf(s) === task)
            return mine.length > 0 && <div key={task}><h3>{title}</h3><ul>{mine.map((s) => <Sample key={s.id} id={s.id} onTake={take} onLook={setLook} small />)}</ul></div>
          })}</div>
          <Soon high={0}><div className="mlst-files"><h3>As files, to try the reading</h3><SampleFiles onFile={(f) => read(f)} /></div></Soon>
        </section>
      )}
      {side === 'large' && (
        <section ref={part} className="mlst-all" aria-labelledby={`${field}-large`}>
          <header><h2 id={`${field}-large`} className="text-h3">Make a large table</h2><Button aria-label="Close" className="!min-h-[44px] !min-w-[44px]" icon={<X size={18} />} onClick={() => setSide(null)} /></header>
          <p className="ml-small">Good for seeing how a model copes with more rows than fit into memory.</p>
          <Soon high={320}><MakeLarge onStart={makeLarge} /></Soon>
        </section>
      )}
      {side === 'saved' && (
        <section ref={part} className="mlst-all" aria-labelledby={`${field}-saved`}>
          <header><h2 id={`${field}-saved`} className="text-h3">Saved work</h2><Button aria-label="Close" className="!min-h-[44px] !min-w-[44px]" icon={<X size={18} />} onClick={() => setSide(null)} /></header>
          {saved}
        </section>
      )}
      {children}
      {!wide && (
        <ol className="mlst-path" aria-label="What happens then">
          <li><b>Choose what to predict</b><span>We suggest a column, you decide.</span></li>
          <li><b>Take a model</b><span>The ones that suit your table come first.</span></li>
          <li><b>Watch it learn</b><span>Every step, with its numbers.</span></li>
          <li><b>Use it</b><span>Type in values, or give it a second table.</span></li>
        </ol>
      )}
    </>
  )
}
