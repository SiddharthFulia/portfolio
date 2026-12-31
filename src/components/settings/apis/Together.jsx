// "With other people": how a match gets to every player, with the live figures at their places.
import CountRoll from '../../redesign/ui/CountRoll'
import { Button, ButtonLink } from '../../ui'
import MatchPicture from './MatchPicture'
import { count, endpoints, number, percent } from './guide'

// Parts of one processor core: from here on the server sends fewer pictures, and from there on it opens
// no more rooms for live games (services/rooms/README.md, 2).
const FEWER = 0.3, NO_MORE = 0.45, END = 0.7 // END: as far as the meter goes

const isNumber = (v) => typeof v === 'number' && Number.isFinite(v)

export default function Together({ section, flow, live, onOpen }) {
  const rooms = live.data?.rooms, known = live.state === 'here' || live.state === 'away'
  const playing = !!rooms?.players, full = Math.max(...flow.filter((s) => s.id === 'pictures').map((s) => Number(s.number) || 0), 64)
  const now = !known ? '' : !rooms ? 'The rooms are switched off or just starting.' : playing ? `${count(rooms.players, 'person', 'people')} in ${count(rooms.rooms, 'room', 'rooms')} right now.` : 'Nobody is playing right now. This is how it goes when somebody does.'
  return (
    <section className="ag-panel ag-people" aria-label="With other people">
      <header className="ag-top">
        <div className="ag-words">
          <h2 className="text-panel font-semibold">{section?.title ?? 'With other people'}</h2>
          <p>{section?.about || 'Games that people play with each other. The server plays every match itself and sends each player what it looks like.'}{now && <> <b>{now}</b></>}</p>
        </div>
        <ButtonLink to="/settings?tab=rooms" className="!min-h-[44px]">All rooms</ButtonLink>
      </header>

      <MatchPicture rooms={rooms} flow={flow} />

      <div className="ag-trio">
        <div>
          <h3>A player presses a key</h3>
          <p>Only the press goes out. No page decides where anybody is or who wins.</p>
          {rooms && <p className="ag-live"><b><CountRoll value={rooms.players ?? 0} /></b><span>{rooms.players === 1 ? 'person plays' : 'people play'}<br />over {count(rooms.connections ?? 0, 'open line', 'open lines')}</span></p>}
        </div>
        <div>
          <h3>The server plays the match</h3>
          <p>The ring is one second, shown slowly. At each tick it works out the whole match, for every room.</p>
          {rooms && isNumber(rooms.load) && (
            <>
              <p className="ag-live"><b>{percent(rooms.load).replace(' %', '')}<small> %</small></b><span>of one processor core{isNumber(rooms.late99) && <><br />99 % of steps at most {Math.max(0.1, rooms.late99).toFixed(1)} ms late</>}</span></p>
              <div className="ag-load" data-hot={rooms.load >= NO_MORE ? 'full' : rooms.load >= FEWER ? 'warm' : undefined}>
                <i style={{ width: `${Math.min(100, Math.max(1, (rooms.load / END) * 100))}%` }} />
                <span style={{ left: `${(FEWER / END) * 100}%` }}>{percent(FEWER)}<em>fewer pictures</em></span>
                <span style={{ left: `${(NO_MORE / END) * 100}%` }}>{percent(NO_MORE)}<em>no new rooms</em></span>
              </div>
            </>
          )}
        </div>
        <div>
          <h3>Every player gets the picture</h3>
          <p>Each tall tick sends one. It holds only what has changed, and the player who pressed gets it too.</p>
          {rooms && <p className="ag-live"><b><CountRoll value={rooms.live ?? 0} /></b><span>{rooms.live === 1 ? 'room gets' : 'rooms get'} pictures{rooms.rate && rooms.rate < full ? <><br />{rooms.rate} a second, because the server is busy</> : <><br />at a chessboard only the moves travel</>}</span></p>}
        </div>
      </div>

      {flow.length > 0 && (
        <div className="ag-flow">
          <h3>One match, step by step</h3>
          <ol>
            {flow.map((s) => (
              <li key={s.id ?? s.title}>
                <p className="ag-figure"><b>{typeof s.number === 'number' ? number(s.number) : s.number}</b> {s.unit}</p>
                <h4>{s.title}</h4>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
      {section && <Button className="!min-h-[44px] ag-more" onClick={() => onOpen(section.id)}>{endpoints(section.rows) === 1 ? 'The endpoint for this' : `The ${endpoints(section.rows)} endpoints for this`}</Button>}
    </section>
  )
}
