// How the training went, and whether more rows would help. The second one trains the model again on smaller parts, only when asked for.
import { useMemo, useRef } from 'react'
import * as A from '../../core/analysis.js'
import { startRun } from '../../core/client.js'
import { Button } from '../../../components/ui'
import View from '../../stage/View.jsx'
import { atOnce, curvesOf, curveWords, heldOf, pointsOf } from './facts.js'
import * as S from './say.js'
import { Chapter, Working } from './parts.jsx'
import { useWork } from './use.js'

const ROUNDS = ['rounds', 'steps', 'epochs', 'turns', 'trees', 'episodes']
/** The curve that is worth showing, or null: { steps, loss, held, more, and its words, curveWords() }. None for a way that learns nothing step by step. words: { page, asked } for a model without an answer. */
export function mainCurve(run, result, kind = 'other', model = null, { page = null, asked = null } = {}) {
  const slug = run?.job?.slug ?? result.slug ?? model?.slug
  if (atOnce(slug, result.way)) return null
  const { steps, values } = curvesOf(result.curves ?? run?.frames), words = curveWords(values, { slug, kind, page, asked }), { id } = words, held = id === 'loss' ? heldOf(values) : null
  const real = id ? values[id].filter(Number.isFinite) : [], moves = real.filter((v, i) => i && v !== real[i - 1]).length, falls = real.some((v) => v < real[0])
  const own = id && asked && !held && kind !== 'class' && kind !== 'number' ? pointsOf(steps, values[id], { forest: words.forest, trees: result.params?.trees }) : { steps, loss: values[id] }
  return moves > 2 && (falls || kind === 'class' || kind === 'number') ? { ...words, ...own, held: held ? values[held] : null, more: !model?.params || model.params.some((p) => ROUNDS.includes(p.id) && (!p.ways || p.ways.includes(result.way))) } : null
}
export const curveSays = (curve, settled = null) => (curve.forest ? S.settling(curve) : S.curves({ ...curve, settled: settled ?? A.settledAt(curve.loss), best: curve.held ? A.bestStep(curve.held) : -1 }))
export function Curve({ curve, settled = null }) {
  const { steps, loss, held, title, over, label, note, x } = curve, best = held ? A.bestStep(held) : -1
  const view = useMemo(() => ({ title: over, x: steps, whole: true, lines: [{ label: held ? 'Rows it learns from' : label, y: loss, tone: 'main' }, ...(held ? [{ label: 'Held-out rows', y: held, tone: 'a' }] : [])], ...(best >= 0 && best < steps.length - 1 ? { mark: [steps[best], held[best]] } : {}), axes: { x } }), [steps, loss, held, best, over, label, x])
  return <Chapter title={title} say={curveSays(curve, settled)} note={note}><View id="series" view={view} head high="auto" /></Chapter>
}

/** Can the same model be trained again here, on fewer rows? Only one that answers (f.c, f.r): others have rows with a known answer too, and nothing to measure them by. */
export const canTrainAgain = (f, run) => !!((f.c || f.r) && f.data?.X && f.held && f.at?.y && f.k !== 1 && f.result.rows?.train?.length >= 20 && f.task !== 'sequence' && (!f.result.stream || f.result.stream.sampled) && run?.job?.slug && (run.job.where ?? 'browser') === 'browser' && f.data.n <= 20000)

export function MoreRows({ f, run }) {
  const live = useRef(null), { result, data, k } = f, train = result.rows.train, test = result.rows.test, { slug, params, way, seed } = run.job
  const w = useWork(() => A.learningCurve({ rows: train, sizes: A.rowSteps(train.length, { from: Math.min(Math.max(10, 3 * k, 2 * data.d), Math.ceil(train.length / 4)), steps: 6 }), repeats: train.length > 2000 ? 2 : 3, seed: seed ?? 1, by: k ? data.y : null,
    train: async ({ rows }) => {
      const r = live.current = startRun(slug, { data, params, way, seed, look: false, rows: { train: Int32Array.from(rows), test: Int32Array.from(test) } }, {})
      try { const out = await r.result; const id = k ? 'accuracy' : 'mae'; return out && { train: out.scores.train[id], test: out.scores.test?.[id] } } catch { return null } finally { r.drop() }
    } }), result, { auto: false })
  const stop = () => { live.current?.stop(); w.stop() }, points = w.value?.points ?? w.now?.points ?? [], good = points.filter((p) => Number.isFinite(p.test))
  const view = useMemo(() => (good.length > 1 ? { title: k ? 'Accuracy' : 'Mean error', x: good.map((p) => p.size), whole: true, lines: [{ label: 'New rows', y: good.map((p) => p.test), tone: 'a' }, { label: 'Rows it learned from', y: good.map((p) => p.train), tone: 'main', dash: true }], band: { low: good.map((p) => p.test - p.testSd), high: good.map((p) => p.test + p.testSd), tone: 'a' }, axes: { x: 'Rows\u00a0to learn\u00a0from' } } : null), [w.value, w.now, k]) // eslint-disable-line react-hooks/exhaustive-deps
  const acc = f.c?.accuracy, noise = k ? Math.sqrt((acc * (1 - acc)) / f.at.n) : f.r.sd / Math.sqrt(f.at.n), busy = w.state === 'working'
  const say = w.value ? (good.length > 1 ? S.learning(good, { form: k ? 'percent' : 'number', up: k > 0, noise, score: k ? 'accuracy' : 'mean error', target: f.target }) : 'The model could not learn from the smaller parts, so there is no curve.') : 'Trains the same model on a few rows, then on more and more, and measures each on the same held-out rows. The curve shows whether it was still getting better.'
  return (
    <Chapter title="Would more rows help?" say={say} aside={!busy && <Button className="mla-start !min-h-[44px]" onClick={w.start}>{w.value ? 'Run it again' : 'Find out'}</Button>}>
      {busy && <Working of={w} onStop={stop}>{w.now?.of ? `Training ${w.now.done} of ${w.now.of}` : 'Training on the smallest part'}</Working>}
      {view && <View id="series" view={view} head high="auto" />}
    </Chapter>
  )
}
