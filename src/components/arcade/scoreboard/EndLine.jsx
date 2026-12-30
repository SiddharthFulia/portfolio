// On the end card (GameOverlay.jsx), under its buttons: the offer to put the
// score on the board, what became of it, and the way to the scoreboard.
import { useContext } from 'react'
import { Trophy } from 'lucide-react'
import { Button } from '../../ui'
import { nameOf } from './boards'
import { switchOn } from './mine'
import Portrait from './Portrait'
import { EndContext } from './useScoreboard'

const says = ({ busy, error, figure, number, week, all }) => {
  if (busy) return 'Putting it on the board'
  if (error) return error
  return `${nameOf(figure)} ${number} is number ${week.place.toLocaleString()} this week${all.place === week.place ? ' and' : ','} ${all.place === week.place ? '' : `number ${all.place.toLocaleString()} `}of all time.`
}

// The game listens for keys on the window: a press of these buttons is not for it.
const keep = (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation() }

export default function EndLine() {
  const end = useContext(EndContext)
  if (!end) return null
  const { offer, answer, figure, send, setOpen } = end
  const name = nameOf(figure)
  return (
    <div className="board-end" onKeyDown={keep}>
      {offer && (
        <>
          <Button className="board-offer" onClick={() => { switchOn(true); send() }}>
            <Portrait id={figure} size={30} />
            Put it on the board as {name}
          </Button>
          <p className="board-sent">Sends the name {name}, your score, the difficulty and the length of the round.</p>
        </>
      )}
      <p role="status" className="board-said">
        {answer && says(answer)}
        {answer?.away && <Button variant="subtle" size="small" onClick={send}>Try again</Button>}
      </p>
      <Button variant="subtle" className="board-see" icon={<Trophy size={16} />} onClick={() => setOpen(true)}>See the scoreboard</Button>
    </div>
  )
}
