// Beside the curve of a run that sends nothing else: how much it gets right, round by round, and how far it is.
//   <Rounds run={run} plan={planOfRounds(job)} left="About 20 s left." />
// Its room is there from the start, so that nothing moves when the first number comes.
import { useSaid } from '../../stage/read.js'
import { useRead } from '../run/training.js'
import { time } from '../flow/fmt.js'
import { many } from './facts.js'
import { barsOf, roundsAt } from './turns.js'

export default function Rounds({ run, plan, left }) {
  const [state, ms] = useRead(run, (t) => [t.state, t.remote?.ms]), at = useSaid(run), now = roundsAt(plan, run.frames, at), { rounds, over } = now
  const share = now.shares.findLast((v) => v !== null) ?? null, said = share === null ? null : `${(100 * share).toFixed(plan.of === 'aside' ? 1 : 0)}%`, where = plan.of === 'aside' ? `right on ${many(plan.aside)} pictures kept aside` : 'right on the pictures it learns from'
  const first = `${where}. The first number comes after round 1`, later = (r) => `${where}, ${plan.of === 'aside' ? 'after' : 'on average in'} round ${r}`
  const ends = state !== 'running' && at >= run.count - 1
  return (
    <div className="mlst-rounds" data-of={plan.of ?? 'none'}>
      {plan.of && <p className="mlst-rounds-share" aria-hidden><b>{said ?? '–'}</b><span><i>{first}</i><i>{later(rounds)}</i><span>{over > 0 ? later(over) : first}</span></span></p>}
      <div className="mlst-rounds-bars" aria-hidden>{barsOf(now).map(({ share: v, done }, i) => <i key={i} data-done={done >= 1 || undefined} style={{ '--v': plan.of ? v ?? 0 : done }} />)}</div>
      <p className="ml-small mlst-rounds-foot"><span>{ends && over >= rounds ? `All ${rounds} rounds are done.` : `Round ${now.now} of ${many(rounds)}`}</span><span>{state === 'running' ? left : ends && ms > 0 ? `It took ${time(ms)}.` : ''}</span></p>
      <p className="sr-only" aria-live={state === 'running' ? 'polite' : 'off'}>{over > 0 ? `Round ${over} of ${rounds} is over.${said ? ` ${said} ${where}.` : ''}` : ''}</p>
    </div>
  )
}
