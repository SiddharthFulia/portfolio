// A set that lies only where the graphics card is (`only` in data/index.js): there is no table here to look at.
//   <Pictures of={set} onLeave />                         what is known of it, in the place of its rows
//   <CardState set job onCan={({ can, word }) => …} onDigits onFit steady />   under the sentence: how the card is doing and how long the training takes
//        onCan: may it begin?   steady: room for the longest sentence, so that nothing moves below it while a slider is pulled
import { useEffect } from 'react'
import { Button } from '../../../components/ui'
import { setOf } from '../../data/index.js'
import { about, time } from '../flow/fmt.js'
import { LIMITS, placeFor } from '../flow/need.js'
import { useStatus } from '../flow/status.js'
import Credit from '../parts/Credit'
import { speeds } from '../run/speed.js'
import { many, plural } from './facts.js'
import Kinds from './Kinds.jsx'
import { secondsOn } from './measured.js'

export const sizeText = (set) => `${plural(set.rows, 'row')}, ${plural(set.columns, 'column')}, ${plural(set.classes, 'kind')}`

export function Pictures({ of: set, onLeave }) {
  return (
    <>
      <p>{set.about}</p>
      <Kinds of={set.id} />
      <Credit of={set} />
      <div className="mlst-row">
        <p className="ml-small mlst-grow">These are examples. The set itself lies on the computer with the graphics card and is not loaded into this page, so there is no table to look at.</p>
        <Button className="!min-h-[44px]" onClick={onLeave}>Another table</Button>
      </div>
    </>
  )
}

const SMALL = 'digits', lower = (t) => t[0].toLowerCase() + t.slice(1)
const tooLong = (ms, most, left) => `That would take ${about(ms)}, and ${left < most ? `you have ${time(left)} left there for today` : `a training there may take ${time(most)}`}. Fewer rounds or larger batches help.`
export function CardState({ set, job, onCan, onDigits, onFit, steady }) {
  const status = useStatus(), place = placeFor('gpu', job, job.model, status, speeds().gpu), { code, fit, state } = place
  const own = Object.fromEntries((job.model?.params ?? []).filter((p) => !p.ways || p.ways.includes(job.way)).map((p) => [p.id, job.params[p.id]])) // only what this way to train has
  const seconds = secondsOn(set, job.slug, own, job.way), ms = Number.isFinite(seconds) ? 1000 * seconds * job.rows / setOf(set).rows : 0, most = status?.limits?.gpu?.runMs ?? LIMITS.gpu.ms, left = 1000 * (status?.you?.secondsLeft?.gpu ?? Infinity), can = !!status && place.can && ms <= Math.min(most, left)
  const word = !ms || !place.can ? null : can ? `takes ${about(ms)}` : `would take ${about(ms)}, too long` // after the name of the model, wherever Train stands
  useEffect(() => { onCan({ can, word }) }, [can, word]) // eslint-disable-line react-hooks/exhaustive-deps
  const text = !status ? 'Asking how the graphics card is doing.'
    : can ? `The graphics card is ${lower(state.word)}.${state.tone === 'good' ? '' : ' Your training waits for its turn.'}${ms ? ` The training takes ${about(ms)}.` : ''}`
      : place.can ? tooLong(ms, most, left)
        : code === 'GPU_OFF' ? 'The graphics card is off right now, and these pictures lie only there. The PC it sits in is not on all day, so look again later.'
          : code === 'TIME_USED' ? 'Your time on the graphics card is used up for today. Tomorrow there is new time.'
            : code === 'TOO_BIG' || code === 'NO_MODEL' ? place.say : 'The server does not answer right now, and these pictures can’t be reached without it.'
  const away = status && !place.can && code !== 'TOO_BIG' && code !== 'NO_MODEL', digits = setOf(SMALL)
  return (
    <div className="mlst-card" data-tone={can ? state.tone : 'quiet'}>
      <i aria-hidden />
      <p role="status">{text}
        {away && <> <Button variant="bare" className="ml-link" onClick={() => onDigits(SMALL)}>{digits.title.split(',')[0]}</Button>, {many(digits.rows)} small pictures, train in this browser.</>}
        {fit && <> <Button variant="bare" className="ml-link" onClick={() => onFit(fit.rows)}>Take {many(fit.rows)} rows</Button></>}
      </p>
      {steady && <p className="mlst-card-room" aria-hidden>{tooLong(1e7, most, left)}</p>}
    </div>
  )
}
