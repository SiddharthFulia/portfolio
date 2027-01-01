// The parts of a model's page that show a run as well: the differential equation with its
// field, and the ways to train beside each other.
import { useRef } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { Button } from '../../../components/ui'
import { View } from '../../stage'
import { Mark } from '../../stage/marks.jsx'
import { readable } from '../../core/fit.js'
import Said, { plain } from './Said'
import { shown } from '../parts/Param'
import { useRead } from '../run/training'
import { Curves } from './Compare'
import { valueOf } from './curves'
import Formula from './Formula'
import { cell } from './rows'
import { Signs } from './Texts'
import { useNear, usePlaysIn } from './useWayRuns'

const nothing = { subscribe: () => () => {}, frames: [], count: 0, at: 0, state: 'idle', places: [] }
const hasView = (run, id) => run.frames.some((f) => f.views?.[id]) // some models draw it only in a later phase
const whole = (v) => v && Object.values(v).every((x) => x !== null) && (!v.arrows || v.arrows.dx.some(Boolean) || v.arrows.dy.some(Boolean))
/** The first frame in which the picture has all its parts: who scrolls on before that would stand before an empty one. */
const begins = (run, id) => { const i = run.frames.findIndex((f) => whole(f.views?.[id])); return i < 0 ? Math.max(0, run.frames.findIndex((f) => f.views?.[id])) : i }

function Field({ page, t, ways, names, ours }) {
  const id = page.flow.view, box = useRef(null), { runs, all, want } = ways
  const own = useRead(t, (r) => (r.count ? hasView(r, id) : null))
  useRead(t, (r) => [r.count, r.at]); useRead(all ?? nothing, (r) => [r.count, r.at])
  const i = own ? -1 : runs.findIndex((r) => hasView(r, id))
  useNear(box, () => { if (!own) want() })
  usePlaysIn(box, own ? null : all)
  // The run above rests while it is out of sight. Whoever has seen less than a tenth of it gets its last frame.
  const run = own ? t : runs[i], at = !own ? all?.places[i] ?? 0 : t.at < (t.count - 1) / 10 ? t.count - 1 : t.at
  const way = own ? null : ours[i]?.label
  return (
    <figure ref={box} className="mlm-field">
      <div>{run && run.count > 0 && <View id={id} frames={run.frames} at={Math.min(Math.max(at, begins(run, id)), run.count - 1)} names={names} />}</div>
      {run && run.count > 0 && <figcaption className="ml-small">{way ? `Drawn from a run with ${way.charAt(0).toLowerCase()}${way.slice(1)} on the same data.` : 'Drawn from the run above, and it moves with it.'}</figcaption>}
    </figure>
  )
}

export function Flow({ page, model, t, ways, names }) {
  const { flow } = page
  return (
    <div className="mlm-flow" data-field={flow.view ? '' : undefined}>
      {flow.tex && <Formula className="mlm-formula">{flow.tex}</Formula>}
      <div>
        <p className="mlm-flow-say"><Said>{flow.say}</Said></p>
        <Signs of={flow.signs} />
      </div>
      {flow.view && <Field page={page} t={t} ways={ways} names={names} ours={model.ways} />}
    </div>
  )
}

function Way({ way, text, run, all, i, now, view, names, loss, of, onTake }) {
  const at = useRead(all ?? nothing, (x) => x.places[i] ?? 0), [count, result, learns] = useRead(run, (r) => [r.count, r.result, r.state === 'running']), newest = learns ? run.frames[count - 1] : null
  return (
    <article className="mlm-way" aria-label={way.label} style={cell(of, i)}>
      <h3 className="text-h3"><Mark i={i} /> {way.label}</h3>
      <div className="mlm-way-view">{count > 0 && <View id={view.id ?? view} small frames={run.frames} at={Math.min(at, count - 1)} names={names} />}</div>
      <p>{plain(text?.say ?? way.say)}</p>
      {text && <dl><div><dt>Good</dt><dd><Said>{text.good}</Said></dd></div><div><dt>Bad</dt><dd><Said>{text.bad}</Said></dd></div></dl>}
      <p className="mlm-way-here ml-num" data-learns={learns || undefined}>{result ? `${readable(result.steps)} ${result.steps === 1 ? 'round' : 'rounds'}${Number.isFinite(result.values?.[loss]) ? `, ${loss} ${shown(+result.values[loss].toPrecision(3))}` : ''}` : newest ? `Learning, round ${readable(newest.step)}${newest.of ? ` of ${readable(newest.of)}` : ''}` : '\u00a0'}</p>
      <Button className="!min-h-[44px]" disabled={now} icon={<Play size={16} aria-hidden />} onClick={onTake}>{now ? 'On the stage now' : 'Train this way'}</Button>
    </article>
  )
}

export function WaysOf({ page, model, ways, names, setup, onTake }) {
  const box = useRef(null), { runs, all, want } = ways
  useNear(box, want); usePlaysIn(box, all)
  const loss = useRead(all ?? nothing, (x) => (x.count ? valueOf(runs) : null)) ?? 'loss' // asked again with every frame: some models have no loss at the start
  const playing = useRead(all ?? nothing, (x) => !!x.playing), over = useRead(all ?? nothing, (x) => x.count > 0 && x.at >= x.count - 1)
  return (
    <div ref={box} className="mlm-wayset">
      <p className="ml-lead">Each way has trained on the same data, with the same settings and the same random numbers as the run above.</p>
      <div className="ml-panel mlm-way-curves">
        <div className="mlm-way-plot">{all && <Curves runs={runs} all={all} labels={model.ways.map((w) => w.label)} />}</div>
        {playing && !over
          ? <Button className="!min-h-[44px]" icon={<Pause size={16} aria-hidden />} onClick={() => all.pause()}>Pause</Button>
          : <Button className="!min-h-[44px]" icon={over ? <RotateCcw size={16} aria-hidden /> : <Play size={16} aria-hidden />} disabled={!all} onClick={() => all.play()}>{over ? 'Play again' : 'Play'}</Button>}
      </div>
      <div className="mlm-rows mlm-way-row">
        {model.ways.map((w, i) => <Way key={w.id} i={i} way={w} text={page.ways?.[w.id]} run={runs[i]} all={all} now={setup.way === w.id} view={page.stage.views[0]} names={names} loss={loss} of={model.ways.length} onTake={() => onTake(w.id)} />)}
      </div>
    </div>
  )
}
