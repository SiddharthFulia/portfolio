// Mini RTS: two castles in a canyon, gold and wood between them.
//
//   mini-rts/engine.js   the rules, without picture or React
//   mini-rts/board.js    hands, loop, picture and sound around them
//   mini-rts/canyon.js   the place     folk.js  the people     houses.js  what they build
//   mini-rts/rules.js    the rules window and the difficulties
//
// This file is the frame around it: panel, what to build and train, the words on the map.
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Coins, Hourglass, TreePine, Users } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import ToolList, { ToolArt } from '../../components/arcade/ToolList'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import useWide from '../../components/arcade/useWide'
import makeBoard, { clock, DOES, NAMES } from './mini-rts/board'
import { BUILDINGS, UNITS } from './mini-rts/engine'
import { clearedIn } from '../../lib/player/times'
import { drawFolk } from './mini-rts/folk'
import { drawHouse } from './mini-rts/houses'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './mini-rts/rules'
import './mini-rts/mini-rts.css'

const HOUSES = ['farm', 'barracks', 'tower'], FOLK = ['peasant', 'sword', 'archer', 'cavalry']
const VIEW = { farm: 50, barracks: 48, tower: 84, peasant: 32, sword: 32, archer: 32, cavalry: 44 }
const house = (id, y) => (g) => { g.translate(id === 'farm' ? 0 : -1, y); drawHouse(g, id, 'player') }
const one = (id, x, y) => (g) => { g.translate(x, y); drawFolk(g, id, 'player') }
const few = (list) => (g) => list.forEach(([id, x, y]) => { g.save(); g.translate(x, y); drawFolk(g, id, 'player'); g.restore() })
const PICTURES = {
  farm: house('farm', 2), barracks: house('barracks', 1), tower: house('tower', 20),
  peasant: one('peasant', -2, 13), sword: one('sword', -3, 14), archer: one('archer', -2, 13), cavalry: one('cavalry', -4, 20),
  peasants: few([['peasant', -9, 11], ['peasant', 5, 15]]), soldiers: few([['archer', -9, 11], ['sword', 4, 15]]),
}
const CONTROLS = [
  { key: 'Drag', label: 'Pick your people' },
  { key: 'Right-click', label: 'Send them', touch: 'Tap' },
  { key: '1-4', label: 'Train, hold for more' },
  { key: 'B V T', label: 'Farm, barracks, tower' },
  { key: 'Q W E', label: 'Peasants, soldiers, all' },
  { key: '← ↑ ↓ →', label: 'Move the mark, Enter sends' },
]
const BEST_KEY = 'sid-rts-best'
const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }
// A button that was clicked gives the keys back to the map.
const letGo = (e) => { if (e.detail > 0) e.target.closest('button')?.blur() }

export default function MiniRts() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('mini-rts'))
  const [custom, setCustom] = useState(() => savedCustom('mini-rts', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('playing') // playing | paused | won | over
  const [{ gold, wood, used, cap, time }, setPanel] = useState({ gold: cfg.startGold, wood: Math.round(cfg.startGold * 0.5), used: 2, cap: 6, time: 0 })
  const [end, setEnd] = useState(null)
  const [best, setBest] = useState(readBest)
  const [record, setRecord] = useState(null) // for the end card, when the best score was beaten
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), board = useRef(null), host = useRef(null), show = useRef({ panel: setPanel, end: setEnd })
  // The scoreboard says the time of a victory, so it is only kept here.
  host.current = { cfg, onMode: setStatus, onShow: show.current, onWon: (ms) => clearedIn('mini-rts', difficulty, null, ms, { quiet: true }).text }

  useEffect(() => {
    board.current = makeBoard(canvasRef.current, host)
    return () => board.current.close()
  }, [])
  const over = status === 'won' || status === 'over'
  useEffect(() => {
    if (!over) { setRecord(null); return }
    if (!end?.won || end.score <= best) return
    setRecord({ label: 'New best score', was: best ? best.toLocaleString() : null })
    setBest(end.score)
    try { localStorage.setItem(BEST_KEY, String(end.score)) } catch { /* private window */ }
  }, [over, end]) // eslint-disable-line react-hooks/exhaustive-deps

  const numbers = useMemo(() => [
    { label: 'Wood', value: wood.toLocaleString(), Icon: TreePine },
    { label: 'People', value: `${used} of ${cap}`, Icon: Users, bar: used / cap, low: used >= cap },
    { label: 'Time', value: clock(time), Icon: Hourglass },
  ], [wood, used, cap, time])

  return (
    <GameShell
      title="Mini RTS"
      goal="Train soldiers and tear down the red castle."
      category="Strategy"
      hue="#35b9ae"
      score={gold}
      scoreLabel="Gold"
      best={best}
      bestLabel="Best score"
      trackBest={false}
      newBest={record}
      numbers={numbers}
      status={status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={() => board.current.begin()}
      onPause={() => board.current.toggle()}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      controls={CONTROLS}
      overlay={over && end ? (
        <GameOverlay won={end.won} title={end.won ? 'The red castle has fallen' : 'Your castle has fallen'} text={end.text} stats={[...(end.won ? [['Score', end.score.toLocaleString()]] : []), ['Time', end.time], ['Best score', best.toLocaleString()]]} action="New battle" onAction={() => board.current.begin()} />
      ) : null}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board touch-none">
          <canvas ref={canvasRef} data-scenery style={{ ...fillStage, position: 'absolute', inset: 0 }} role="img" aria-label="The canyon with both castles. The arrow keys move a mark, Enter sends your people there." />
          <Words show={show.current} />
        </div>
        <Dock show={show.current} board={board} />
      </div>
    </GameShell>
  )
}

// Advice, warnings, and what is under the mouse.
const Words = memo(function Words({ show }) {
  const [{ note, tip }, setWords] = useState({})
  const wide = useWide()
  show.words = setWords
  return (
    <>
      {note && <p className="board-note rts-note" data-bad={note.bad || undefined} role="status">{note.order ? `${wide ? 'Right-click' : 'Tap'} ${note.order}` : note.text}</p>}
      {tip && <p className="rts-tip" data-bad={tip.bad || undefined} data-low={tip.y < 76 || undefined} style={{ '--x': `${tip.x}px`, '--y': `${tip.y}px` }}><b>{tip.title}</b><span>{tip.text}</span></p>}
    </>
  )
})

const Price = ({ g, w, no }) => (
  <>
    <span data-no={no === 'gold' || undefined}><Coins size={13} aria-label="Gold" />{g}</span>
    {w > 0 && <span className="rts-wood" data-no={no === 'wood' || undefined}><TreePine size={13} aria-label="Wood" />{w}</span>}
  </>
)

// What one can build and train, and buttons for all peasants and all soldiers.
const Dock = memo(function Dock({ show, board }) {
  const [{ no, queue, tool, peasants, army, free, all }, setDock] = useState({ no: {}, queue: {}, tool: null, peasants: 2, army: 0, free: 2, all: 'p' })
  const wide = useWide()
  show.dock = setDock
  const size = wide ? 40 : 28
  const thing = (id, cost, more) => ({ id, name: NAMES[id], hint: DOES[id], art: <ToolArt draw={PICTURES[id]} view={VIEW[id]} size={size} />, price: <Price {...cost} no={no[id]} />, poor: Boolean(no[id]), ...more })
  return (
    <div className="tool-dock rts-dock" onClick={letGo}>
      <ToolList label="Build" cols={3} items={HOUSES.map((id) => thing(id, BUILDINGS[id].cost, { on: tool === id, onPick: () => board.current.pick(id) }))} />
      <ToolList label="Train" cols={4} pairs items={FOLK.map((id) => thing(id, UNITS[id].cost, { badge: queue[id] || null, onPick: () => board.current.train(id) }))} />
      <ToolList
        label="Pick"
        cols={2}
        items={[
          { id: 'peasants', name: 'Peasants', hint: 'Picks those with nothing to do, then all of them', art: <ToolArt draw={PICTURES.peasants} view={42} size={size} />, price: free ? <span className="rts-idle">{free} idle</span> : peasants, on: all.includes('p'), onPick: () => board.current.choose('peasants') },
          { id: 'soldiers', name: 'Soldiers', hint: 'Picks all of them', art: <ToolArt draw={PICTURES.soldiers} view={42} size={size} />, price: army, on: all.includes('s'), poor: !army, onPick: () => board.current.choose('soldiers') },
        ]}
      />
    </div>
  )
})
