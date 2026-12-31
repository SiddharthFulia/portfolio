// The games for several, all of them: those that all play at once and those turn by turn.
//
//   <GameWall />
//     games={ids}        only these     onPick, waits: see GameTile
//
// It asks the rooms who waits (useWaiting.js). Pass `waits` where a page knows it already.
import { useRef } from 'react'
import { SHELF } from '../games'
import { GAMES } from '../shared/games/list.js'
import GameTile from './GameTile'
import useWaiting from './useWaiting'

const KINDS = [{ kind: 'live', title: 'All at once' }, { kind: 'turns', title: 'Turn by turn' }]
// On a broad window rows of two broad tiles stand over rows of three, so that no
// number of games leaves a hole: 4 is 2 + 2, 5 is 2 + 3, 6 is 3 + 3, 7 is 2 + 2 + 3.
const broad = (n) => [0, 4, 2][n % 3]

export default function GameWall({ games = SHELF, waits: known, onPick, as: Heading = 'h2', className = 'text-h2' }) {
  const box = useRef(null), waits = useWaiting(box, known), tile = Heading === 'h2' ? 'h3' : 'h4'
  return (
    <div className="space-y-12">
      {KINDS.map(({ kind, title }, i) => {
        const list = games.filter((id) => GAMES[id].kind === kind)
        return list.length > 0 && (
          <section key={kind} aria-label={title}>
            <Heading className={`${className} text-ink-1`}>{title}</Heading>
            <ul ref={i ? undefined : box} className="gt-wall">
              {list.map((id, at) => <li key={id} data-stay={`play-${id}`}><GameTile id={id} wide={at < broad(list.length)} waits={waits[id]} onPick={onPick} as={tile} /></li>)}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
