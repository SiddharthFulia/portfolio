// A set that lies only where the graphics card is (`only` in data/index.js): there is no table here to look at.
//   <Pictures of={set} onLeave />                         what is known of it, in the place of its rows
//   <CardState job onCan={(can) => …} onDigits onFit />   how the card is doing, under the sentence. onCan: may a training begin?
import { useEffect } from 'react'
import { Button } from '../../../components/ui'
import { setOf } from '../../data/index.js'
import { placeFor } from '../flow/need.js'
import { useStatus } from '../flow/status.js'
import Credit from '../parts/Credit'
import { speeds } from '../run/speed.js'
import { many, plural } from './facts.js'
import Kinds from './Kinds.jsx'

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
export function CardState({ job, onCan, onDigits, onFit }) {
  const status = useStatus(), place = placeFor('gpu', job, job.model, status, speeds().gpu), can = !!status && place.can, { code, fit, state } = place
  useEffect(() => { onCan(can) }, [can]) // eslint-disable-line react-hooks/exhaustive-deps
  const text = !status ? 'Asking how the graphics card is doing.'
    : can ? `The graphics card is ${lower(state.word)}.${state.tone === 'good' ? '' : ' Your training waits for its turn.'}`
      : code === 'GPU_OFF' ? 'The graphics card is off right now, and these pictures lie only there. The PC it sits in is not on all day, so look again later.'
        : code === 'TIME_USED' ? 'Your time on the graphics card is used up for today. Tomorrow there is new time.'
          : code === 'TOO_BIG' || code === 'NO_MODEL' ? place.say : 'The server does not answer right now, and these pictures can’t be reached without it.'
  const away = status && !can && code !== 'TOO_BIG' && code !== 'NO_MODEL', digits = setOf(SMALL)
  return (
    <p className="mlst-card" role="status" data-tone={can ? state.tone : 'quiet'}>
      <i aria-hidden />
      <span>{text}
        {away && <> <Button variant="bare" className="ml-link" onClick={() => onDigits(SMALL)}>{digits.title.split(',')[0]}</Button>, {many(digits.rows)} small pictures, train in this browser.</>}
        {fit && <> <Button variant="bare" className="ml-link" onClick={() => onFit(fit.rows)}>Take {many(fit.rows)} rows</Button></>}
      </span>
    </p>
  )
}
