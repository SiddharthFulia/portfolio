// The parts of the other folders, each fetched when it is needed. A part that is not there yet leaves its place empty.
import { Component, lazy, Suspense } from 'react'
import { SCORES } from '../../core/metrics.js'
import { num } from '../../stage/fmt.js'
import { percent } from '../parts/percent'

const FILES = import.meta.glob(['../analysis/index.js', '../flow/index.js', '../../stage/index.{js,jsx}'])
const of = (path, name, Instead = () => null) => {
  const open = Object.entries(FILES).find(([file]) => file.startsWith(path))?.[1]
  return open ? lazy(() => open().then((m) => ({ default: m[name] ?? Instead }))) : Instead
}
export const flow = () => { const open = FILES['../flow/index.js']; return open ? open() : Promise.resolve({}) }
export const analysis = () => { const open = FILES['../analysis/index.js']; return open ? open() : Promise.resolve({}) }

export const Look = of('../analysis/', 'Look')
export const Analysis = of('../analysis/', 'Analysis')
// until the drawn scores are there: the numbers alone
const Numbers = ({ result }) => {
  const [seen, held] = [result.scores.train ?? {}, result.scores.test]
  return <dl className="mlst-numbers">{Object.entries(held ?? seen).filter(([k, v]) => SCORES[k] && Number.isFinite(v)).slice(0, 4).map(([k, v]) => <div key={k}><dt className="ml-small">{SCORES[k].label}</dt><dd className="ml-num">{SCORES[k].form === 'percent' ? percent(v) : num(v)}</dd></div>)}</dl>
}
export const Scores = of('../analysis/', 'Scores', Numbers)
export const SideBySide = of('../analysis/', 'SideBySide')
export const NotKept = of('../flow/', 'NotKept')
export const Report = of('../analysis/', 'Report')
export const Where = of('../flow/', 'Where')
export const Flow = of('../flow/', 'Flow')
export const Waiting = of('../flow/', 'Waiting')
export const Log = of('../flow/', 'Log')
export const Trouble = of('../flow/', 'Trouble', ({ of: e, actions }) => e && <div className="mlst-trouble" role="alert"><strong>{e.title ?? 'That did not work'}</strong><p>{e.message}</p>{actions}</div>)
export const Saved = of('../flow/', 'Saved')
export const MakeLarge = of('../flow/', 'MakeLarge')
export const SampleFiles = of('../flow/', 'SampleFiles')
export const Stage = of('../../stage/index', 'Stage')

/** When a part can't be fetched or breaks, the table and the trained model stay: only its place says so. */
class Hold extends Component {
  state = { lost: false }
  static getDerivedStateFromError() { return { lost: true } }
  componentDidCatch(e) { console.error('ml/studio:', e) }
  render() { return this.state.lost ? <p className="ml-small mlst-lost" role="status">This part could not be shown. Everything else on the page still works.</p> : this.props.children }
}
export const Soon = ({ high = 120, children }) => <Hold><Suspense fallback={<div className="mlst-soon" style={{ minHeight: high }} aria-hidden />}>{children}</Suspense></Hold>
