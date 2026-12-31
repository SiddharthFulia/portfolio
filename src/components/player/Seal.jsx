// Somebody at a glance: their figure, or the first letter of their name.
//   <Seal me={who} size={28} />
import Portrait from '../arcade/scoreboard/Portrait'
import './chip.css'

export default function Seal({ me, size = 28 }) {
  return (
    <span className="seal" data-member={me.kind === 'player' || undefined} style={{ '--s': `${size}px` }} aria-hidden="true">
      {me.figure ? <Portrait id={me.figure} size={size} /> : <i>{me.name[0]}</i>}
    </span>
  )
}
