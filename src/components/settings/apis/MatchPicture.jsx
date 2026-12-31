// How a match reaches every player, to look at: the keys of one player, the server's dial with a tick
// for each step of a second, and the screens of all. Moves in drawMatch.js.
import { useEffect, useRef } from 'react'
import { LIMITS, TPS } from '../../play/shared/protocol.js'
import { useCalm } from '../../effects/calm'
import { drawMatch } from './drawMatch'

const ARROWS = { up: 'M12 18V6m-5 5 5-5 5 5', left: 'M18 12H6m5-5-5 5 5 5', down: 'M12 6v12m-5-5 5 5 5-5', right: 'M6 12h12m-5-5 5 5-5 5' }

export default function MatchPicture({ rooms, flow }) {
  const stage = useRef(null), picture = useRef(null), calm = useCalm()
  const said = (id) => { const n = Number(flow.find((s) => s.id === id)?.number); return Number.isFinite(n) && n > 0 ? n : null }
  const ticks = rooms?.ticks || said('steps') || TPS, most = said('pictures') || TPS / 2, rate = rooms?.rate || most, presses = said('input') || LIMITS.inputs, going = !!rooms?.live
  useEffect(() => { picture.current = drawMatch(stage.current); return () => picture.current.stop() }, [])
  useEffect(() => { picture.current.tell({ ticks, rate, going, calm }) }, [ticks, rate, going, calm])
  return (
    <div ref={stage} className="ag-stage" data-going={going || undefined} role="img" aria-label={`A player presses a key. Only the press goes to the server, ${presses} times a second at most. The server counts ${ticks} steps a second and plays the match at each of them. Every player gets a picture of it ${rate} times a second.`}>
      <canvas aria-hidden />
      <div aria-hidden className="ag-keys" data-at="keys">
        {Object.entries(ARROWS).map(([key, d]) => <span key={key} data-key={key}><svg viewBox="0 0 24 24"><path d={d} /></svg></span>)}
      </div>
      <p aria-hidden className="ag-way ag-way-in"><b>{presses}</b><span>presses a second <br />at most</span></p>
      <div aria-hidden className="ag-dial" data-at="dial"><b>{ticks}</b><span>steps a second</span></div>
      <p aria-hidden className="ag-way ag-way-out"><b>{rate}</b><span>pictures a second <br />to each player</span></p>
      <div aria-hidden className="ag-screens">{[0, 1, 2, 3].map((i) => <i key={i} data-at="screen" />)}</div>
    </div>
  )
}
