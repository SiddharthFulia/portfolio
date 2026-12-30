// Idle Miner: dig in a mountain that is cut open, and fill its twelve rooms with people and machines.
//
//   idle-miner/engine.js   the rules, without picture or React
//   idle-miner/board.js    hands, loop, picture and sound around them
//   idle-miner/place.js    the mountain: surface, shaft, rock and hall
//   idle-miner/rooms.js    the twelve rooms and what moves in them
//   idle-miner/people.js   the miners and their picks
//   idle-miner/rules.js    the rules window and the difficulties
//
// This file is the frame around it: numbers, the buttons on the rooms, and the goals.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Coins, Gauge, Mountain, Star, X } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import useWide from '../../components/arcade/useWide'
import { Button } from '../../components/ui'
import makeBoard from './idle-miner/board'
import { ACHIEVEMENTS } from './idle-miner/engine'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './idle-miner/rules'
import './idle-miner/idle-miner.css'

const CONTROLS = [
  { key: 'Press', label: 'Dig, or hold to go on', touch: 'Tap' },
  { key: 'Space', label: 'Dig' },
  { key: '1-9, 0, -, =', label: 'Buy for the twelve rooms' },
]
// A button that was clicked gives the keys back to the mine.
const letGo = (e) => { if (e.detail > 0) e.target.closest('button')?.blur() }

export default function IdleMiner() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('idle-miner'))
  const [custom, setCustom] = useState(() => savedCustom('idle-miner', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [{ gold, cps, total, mult, prestiges, gain, at, way, unlocked }, setPanel] = useState({ gold: '0', cps: '0', total: '0', mult: 1, prestiges: 0, gain: 0, at: '', way: 0, unlocked: {} })
  const [card, setCard] = useState(null) // goals | rise
  const [soundOn, toggleSound] = useSound()
  const wide = useWide()
  const canvasRef = useRef(null), board = useRef(null), host = useRef(null), show = useRef({ panel: setPanel })
  host.current = { cfg, onShow: show.current }

  useEffect(() => {
    board.current = makeBoard(canvasRef.current, host)
    return () => board.current.close()
  }, [])
  useEffect(() => { board.current.hold(card !== null) }, [card])
  const close = useCallback(() => setCard(null), []), askRise = useCallback(() => setCard('rise'), [])

  const got = ACHIEVEMENTS.filter((a) => unlocked[a.id]).length
  const numbers = useMemo(() => [
    { label: 'Mined in all', Icon: Mountain, value: total },
    { label: gain ? 'Prestige' : 'Prestige at', Icon: Star, value: gain ? `+${gain}× ready` : at, bar: way },
  ], [total, gain, at, way])

  return (
    <GameShell
      title="Idle Miner"
      goal="Dig for gold and buy tools that dig for you."
      category="Sim"
      hue="#f0a94a"
      score={gold}
      scoreLabel="Gold"
      best={cps}
      bestLabel="Gold a second"
      trackBest={false}
      level={mult > 1 ? `×${mult}` : undefined}
      levelLabel="Everything counts"
      numbers={numbers}
      status="playing"
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={() => { close(); board.current.begin() }}
      onModeRestart={() => board.current.enter()}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      controls={CONTROLS}
      footer={wide && (
        <div className="tool-group" onClick={letGo}>
          <div className="game-tools" style={{ '--cols': 1 }}>
            <Button variant="accent" disabled={!gain} onClick={askRise}>{gain ? `Start again with ×${mult + gain}` : `Prestige at ${at} mined`}</Button>
            <Button icon={<Star size={17} aria-hidden="true" />} onClick={() => setCard('goals')}>Goals, {got} of {ACHIEVEMENTS.length}</Button>
          </div>
        </div>
      )}
    >
      <div className="stage-board touch-none select-none">
        <canvas ref={canvasRef} data-scenery style={{ ...fillStage, position: 'absolute', inset: 0, cursor: 'pointer' }} role="img" aria-label="The mountain, cut open: twelve rooms, and below them the hall where you dig" />
        <Rooms show={show.current} board={board} />
        <Now show={show.current} board={board} askRise={askRise} />
        {!wide && <Button className="mine-solid mine-star" icon={<Star size={16} aria-hidden="true" />} aria-label={`Goals, ${got} of ${ACHIEVEMENTS.length}`} onClick={(e) => { letGo(e); setCard('goals') }}>{got}</Button>}
        {card === 'goals' && <Goals unlocked={unlocked} got={got} prestiges={prestiges} mult={mult} at={at} gain={gain} onRise={askRise} onClose={close} />}
        {card === 'rise' && <Rise total={total} mult={mult} gain={gain} onGo={() => { close(); board.current.rise() }} onClose={close} />}
      </div>
    </GameShell>
  )
}

// The rooms are pictures on the canvas; what they cost and bring stands under them.
const Rooms = memo(function Rooms({ show, board }) {
  const [rooms, setRooms] = useState([])
  show.rooms = setRooms
  return <div role="group" aria-label="Rooms to buy for">{rooms.map((r) => r && <Room key={r.id} {...r} board={board} />)}</div>
})
const Room = memo(function Room({ id, x, y, w, h, lab, name, long, have, price, adds, can, best, wait, part, board }) {
  return (
    <Button
      variant="bare"
      className="mine-room"
      data-can={can || undefined}
      data-best={best || undefined}
      data-low={lab < 36 || undefined}
      data-slim={w < 120 || undefined}
      style={{ left: x, top: y, width: w, height: h + lab }}
      title={`${long}: each brings ${adds} gold a second`}
      aria-label={`${long}, ${have} owned. The next costs ${price} and brings ${adds} gold a second${can ? '' : `, not enough gold${wait ? `, ready in ${wait}` : ''}`}`}
      onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture?.(e.pointerId); board.current.press(id) }}
      onPointerUp={() => board.current.release()}
      onPointerCancel={() => board.current.release()}
      onClick={(e) => { if (e.detail) letGo(e); else board.current.buyOne(id) }}
    >
      {have > 0 && <span key={have} className="mine-have">{have}</span>}
      <span className="mine-tag" style={{ height: lab }}>
        <b>{name}</b>
        <span className="mine-price"><Coins size={13} aria-hidden="true" />{price}</span>
        <small>{adds} a second</small>
        <small className="mine-wait">{can ? 'Buy' : wait}</small>
        <i style={{ '--at': part }} />
      </span>
    </Button>
  )
})

// What there is to do at this moment, or what just happened.
const Now = memo(function Now({ show, board, askRise }) {
  const [{ say, star, rise, undo }, setWords] = useState({})
  show.words = setWords
  return (
    <div className="mine-top">
      {undo ? <Button className="mine-solid" onClick={() => board.current.undo()}>Back to the mine before</Button> : rise > 0 && <Button variant="bare" className="mine-rise" onClick={(e) => { letGo(e); askRise() }}>New mountain, ×{rise}</Button>}
      {say && <p className="mine-say" role="status">{star && <Star size={17} fill="currentColor" aria-hidden="true" />}{say}</p>}
    </div>
  )
})

const Card = ({ label, onClose, children }) => {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return <section className="mine-card" aria-label={label}>{children}</section>
}
const Goals = memo(function Goals({ unlocked, got, prestiges, mult, at, gain, onRise, onClose }) {
  return (
    <Card label="Goals" onClose={onClose}>
      <header>
        <h2>Goals</h2>
        <span>{got} of {ACHIEVEMENTS.length}</span>
        <Button autoFocus aria-label="Close the goals" icon={<X size={18} aria-hidden="true" />} onClick={onClose} />
      </header>
      <ul>
        {ACHIEVEMENTS.map((a) => (
          <li key={a.id} data-got={unlocked[a.id] ? '' : undefined}>
            <Star size={26} fill={unlocked[a.id] ? 'currentColor' : 'none'} aria-label={unlocked[a.id] ? 'Reached' : 'Open'} />
            <b>{a.name}</b><span>{a.desc}</span>
          </li>
        ))}
      </ul>
      <div className="mine-next">
        <Gauge size={26} aria-hidden="true" />
        <p>{gain ? `A new mountain is ready: everything would count ×${mult + gain}.` : `With ${at} mined in all you can start again in a new mountain, where everything counts ×${mult + 1}.`}{prestiges > 0 && ` You have done it ${prestiges === 1 ? 'once' : `${prestiges} times`}.`}</p>
        {gain > 0 && <Button variant="primary" onClick={onRise}>Start again with ×{mult + gain}</Button>}
      </div>
    </Card>
  )
})
const Rise = ({ total, mult, gain, onGo, onClose }) => (
  <Card label="Start again in a new mountain" onClose={onClose}>
    <div className="mine-ask">
      <p>This mountain gave you {total} gold in all.</p>
      <h2>Everything counts ×{mult + gain}</h2>
      <p>Gold, people and machines stay behind. What you dig and what they dig counts ×{mult + gain} instead of ×{mult}, for good.</p>
      <div><Button autoFocus size="large" variant="primary" onClick={onGo}>To the new mountain</Button><Button size="large" onClick={onClose}>Stay here</Button></div>
    </div>
  </Card>
)
