// Row Rush on the page: the looms are drawn in scene.js, over them the names, whom one
// sends to, and how it stands.
//
// It is a game of its own, and looks like one. The well is nine wide, there are nine
// pieces, two of them with three cells. The well is a loom from our hall, a piece is woven
// cloth with a pattern, a full row is pulled out as a ribbon, and what others send is grey
// wool. Nobody needs the colours to tell the pieces apart. Practice is on pale linen, so
// that nobody takes it for the match.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Bot } from 'lucide-react'
import useSound from '../../../arcade/useSound'
import makeScene from './scene'
import makeSteer from './steer'
import * as sounds from './sounds'
import './row-rush.css'

const COLORS = ['#ffb02e', '#ff4f86', '#2fd3e6', '#9a78ff', '#4fdc8b', '#ff7440']
const nth = (n) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function View({ live, room, me }) {
  const area = useRef(null), canvas = useRef(null)
  const [hud, setHud] = useState(null), [plan, setPlan] = useState(null), [lost, setLost] = useState(false)
  useSound()
  useEffect(() => {
    const steer = me < 0 ? null : makeSteer(area.current, { rules: () => live.rules, cell: () => scene.cell() })
    // Pressed before the start doesn't count, held over it does.
    const want = steer && ((now, well, begun) => { const wish = steer.read(now, well); live.input = begun ? wish : live.rules.input.neutral })
    const scene = makeScene(canvas.current, { live, me, colors: COLORS, onPlan: setPlan, onHud: setHud, want })
    if (!scene) setLost(true)
    return () => { steer?.dispose(); scene?.dispose() }
  }, [live, me])
  const who = useMemo(() => Array.from({ length: live.seats }, (_, i) => ({ name: `Seat ${i + 1}`, ...room.seats[i] })), [live]) // eslint-disable-line react-hooks/exhaustive-deps -- who leaves keeps the name on the loom
  const names = who.map((s) => s.name), own = hud?.own, won = hud?.left === 1 && own && !own.place
  useEffect(() => { if (won) sounds.won() }, [won])

  if (lost) return <p className="rush-lost">Your browser stopped drawing the looms. Reload the page, or try another browser.</p>
  const at = (x, y, more) => ({ transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)`, ...more })
  const o = plan?.own, c = o?.c ?? 0
  const over = (x, y, more) => (plan.low ? more : at(x, y, more)) // over the rim, or all in one column
  return (
    <div className="row-rush" ref={area} data-low={plan?.low || undefined}>
      <canvas ref={canvas} role="img" aria-label="The looms of everybody" />
      {plan && hud && plan.others.map(({ seat, x, y, c: s, name }) => {
        const p = hud.others[seat]
        return (
          <div key={seat} className="rush-other" style={at(x - s * 0.6, y, { width: s * 10.2, height: s * 18, '--of': COLORS[seat] })} data-aimed={(own?.aim === seat && !own.place) || undefined}>
            {p.place > 0 && <b className="rush-place" style={{ fontSize: Math.max(15, s * 2.6) }}>{nth(p.place)}</b>}
            <span className="rush-name" style={{ top: s * 18.95, maxWidth: name }}>{who[seat].bot ? <Bot size={12} aria-label="Computer" /> : null}<span>{who[seat].bot && name < 96 ? names[seat].match(/\d+$/)?.[0] ?? 1 : names[seat]}</span></span>
          </div>
        )
      })}
      {o && own && (
        <div className="rush-words" style={plan.low ? at(plan.next.x, plan.next.y + plan.next.h + 10, { width: plan.next.w }) : undefined}>
          {own.place > 0
            ? <p className="rush-sign" style={over(o.x + 4.5 * c, Math.max(56, o.y - 1.02 * c))} data-new={own.sweep || undefined}><b>{nth(own.place)} of {live.seats}</b><span>{own.sweep ? 'Your cloth is full' : 'Practice'}</span></p>
            : won ? <p className="rush-sign" style={over(o.x + 4.5 * c, Math.max(56, o.y - 1.02 * c))} data-new><b>You win</b><span>The last loom</span></p>
            : own.aim >= 0 && <p className="rush-to" data-covered={own.covered.to || undefined} style={over(o.x - 0.5 * c, o.y - 0.98 * c, { '--of': COLORS[own.aim], maxWidth: plan.low ? 'none' : 4 * c })}><span>You send to</span><b key={own.aim}>{names[own.aim]}</b></p>}
          <p className="rush-rows" data-covered={own.covered.rows || undefined} style={over(o.x + 9.5 * c, o.y - 0.98 * c)}><b key={own.rows}>{own.rows}</b> {own.rows === 1 ? 'row' : 'rows'}</p>
          <p className="rush-time" style={over(plan.next.x + plan.next.w / 2, o.y + 18 * c)}>{clock(hud.time)}</p>
        </div>
      )}
      {me < 0 && hud && <p className="rush-clock">{clock(hud.time)}</p>}
      {o && hud?.wool && !own.place && <p className="rush-wool" style={{ ...at(o.x + 4.5 * c, o.y + 18.5 * c), '--of': COLORS[hud.wool.from] }}>{hud.wool.rows} {hud.wool.rows === 1 ? 'row' : 'rows'} from <b>{names[hud.wool.from]}</b></p>}
      {own && !own.place && (hud.time < 9 || own.first) && <p className="rush-hint" style={plan?.hint}>Fill whole rows. <span className="for-keys">Arrows move, up turns, space drops.</span><span className="for-touch">Pull to move, tap to turn, flick down to drop.</span> Two at once go to somebody else.</p>}
      {hud?.rises && <p className="rush-hint" style={plan?.hint}>From now on the ground comes up.</p>}
      <p className="sr-only" aria-live="polite">{own?.place > 0 ? `You are ${nth(own.place)} of ${live.seats}` : own ? (hud.left > 1 ? `${hud.left} are still in` : 'You are the last one in') : ''}</p>
    </div>
  )
}
