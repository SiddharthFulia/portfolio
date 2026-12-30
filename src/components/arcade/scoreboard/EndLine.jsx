// At the end of a round: the offer to put the result on the board, what became
// of it, and the way to the scoreboard.
//   EndLine  under the buttons of the end card (GameOverlay.jsx)
//   EndChip  one button for the games that say their result beside the board; the
//            offer then stands in the window it opens
import { useContext } from 'react'
import { Trophy } from 'lucide-react'
import { Button } from '../../ui'
import { nameOf, pickOf } from './boards'
import { switchOn } from './mine'
import Portrait from './Portrait'
import { EndContext } from './useScoreboard'
import './scoreboard.css'

const says = ({ busy, error, figure, number, week, all }) => {
  if (busy) return 'Putting it on the board'
  if (error) return error
  return `${nameOf(figure)} ${number} is number ${week.place.toLocaleString()} this week${all.place === week.place ? ' and' : `, number ${all.place.toLocaleString()}`} of all time.`
}

// The game listens for keys on the window: a press of these buttons is not for it.
const keep = (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation() }

/** The offer with the sentence about what is sent, then what came of it. */
export function Offer({ end: { board, offer, answer, figure, send } }) {
  const name = nameOf(figure)
  return (
    <>
      {offer && (
        <>
          <Button className="board-offer" onClick={() => { switchOn(true); send() }}>
            <Portrait id={figure} size={30} />
            Put it on the board as {name}
          </Button>
          <p className="board-sent">Sends the name {name}, your result, the {pickOf(board)} and the length of the round.</p>
        </>
      )}
      <p role="status" className="board-said">
        {answer && says(answer)}
        {answer?.away && <Button variant="subtle" size="small" onClick={send}>Try again</Button>}
      </p>
    </>
  )
}

export default function EndLine() {
  const end = useContext(EndContext)
  if (!end) return null
  return (
    <div className="board-end" onKeyDown={keep}>
      <Offer end={end} />
      <Button variant="subtle" className="board-see" icon={<Trophy size={16} />} onClick={() => end.setOpen(true)}>See the scoreboard</Button>
    </div>
  )
}

export function EndChip({ className = '' }) {
  const end = useContext(EndContext)
  if (!end) return null
  const { offer, answer, setOpen } = end
  return (
    <Button className={`board-chip ${className}`} icon={<Trophy size={16} />} onKeyDown={keep} onClick={() => setOpen(true)}>
      {offer ? 'Put it on the board' : answer?.week ? `Number ${answer.week.place.toLocaleString()} this week` : 'Scoreboard'}
    </Button>
  )
}
