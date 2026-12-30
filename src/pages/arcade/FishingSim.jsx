// Fishing Sim: cast, strike and reel in, in a fjord with four waters and ten kinds of fish.
//
//   fishing-sim/engine.js   the rules, without picture or React
//   fishing-sim/board.js    hands, loop, picture and sound around them
//   fishing-sim/place.js    the fjord, the boat, the lures, the hours
//   fishing-sim/fish.js     the ten kinds and how they swim
//   fishing-sim/rules.js    the rules window and the difficulties
//
// This file is the frame around it: panel, lures, catch book, and what to do now.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Fish, Waves, X } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import ToolList, { ToolArt } from '../../components/arcade/ToolList'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import useWide from '../../components/arcade/useWide'
import { Button } from '../../components/ui'
import makeBoard, { weightOf } from './fishing-sim/board'
import { LURES, SPECIES, ZONES } from './fishing-sim/engine'
import { drawFish, HIGH, LONG } from './fishing-sim/fish'
import { drawLure } from './fishing-sim/place'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './fishing-sim/rules'
import './fishing-sim/fishing.css'

const TAKES = { basic: 'Minnow, perch', spinner: 'Also bass, trout, catfish', jig: 'Also tuna, swordfish, grouper', deep: 'Also shark, anglerfish' }
const LURE_ART = Object.fromEntries(LURES.map((l) => [l.id, (g) => { g.translate(0, -4); drawLure(g, l.id) }]))
const CONTROLS = [
  { key: 'Hold', label: 'Aim, let go to cast' },
  { key: 'Press', label: 'Strike when one bites', touch: 'Tap' },
  { key: '← / →', label: 'Turn the reel, one after the other' },
  { key: 'Space', label: 'Aim, cast and strike' },
  { key: '↑', label: 'Pull the lure back in' },
  { key: '1-4', label: 'Lure' },
  { key: 'P', label: 'Pause' },
]
// A button that was clicked gives the keys back to the water.
const letGo = (e) => { if (e.detail > 0) e.target.closest('button')?.blur() }

export default function FishingSim() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('fishing-sim'))
  const [custom, setCustom] = useState(() => savedCustom('fishing-sim', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('playing') // playing | paused
  const [{ xp, casts, book, lure }, setPanel] = useState({ xp: 0, casts: 0, book: {}, lure: 'basic' })
  const [reading, setReading] = useState(false)
  const [soundOn, toggleSound] = useSound()
  const wide = useWide()
  const canvasRef = useRef(null), board = useRef(null), host = useRef(null), show = useRef({ panel: setPanel })
  host.current = { cfg, onMode: setStatus, onShow: show.current }

  useEffect(() => {
    board.current = makeBoard(canvasRef.current, host)
    return () => board.current.close()
  }, [])
  useEffect(() => { board.current.hold(reading) }, [reading])
  const closeBook = useCallback(() => setReading(false), [])

  const caught = SPECIES.filter((s) => book[s.id]).length, open = ZONES.filter((z) => xp >= z.xp).length, next = ZONES[open], from = ZONES[open - 1].xp
  const numbers = useMemo(() => [
    { label: next ? `${next.name} at` : 'Waters open', Icon: Waves, value: next ? `${next.xp} XP` : '4 of 4', bar: next ? (xp - from) / (next.xp - from) : 1 },
    { label: 'Kinds caught', Icon: Fish, value: `${caught} of ${SPECIES.length}`, bar: caught / SPECIES.length },
  ], [next, from, xp, caught])
  const lures = (
    <ToolList
      label="Lures"
      cols={5}
      items={[
        ...LURES.map((l) => ({
          id: l.id, name: l.name, art: <ToolArt draw={LURE_ART[l.id]} view={30} size={wide ? 34 : 28} />,
          note: TAKES[l.id], hint: `${l.name}. ${TAKES[l.id]}`,
          price: xp >= l.xp ? null : `${l.xp} XP`, disabled: xp < l.xp, on: lure === l.id, onPick: () => board.current.lure(l.id),
        })),
        ...(wide ? [] : [{ id: 'book', name: 'Book', art: <BookOpen size={22} aria-hidden="true" />, badge: caught || null, onPick: () => setReading(true) }]),
      ]}
    />
  )

  return (
    <GameShell
      title="Fishing Sim"
      goal="Cast, strike and reel in. Fill the catch book."
      category="Sim"
      hue="#5cc2b4"
      score={xp}
      scoreLabel="XP"
      best={casts}
      bestLabel="Casts"
      trackBest={false}
      numbers={numbers}
      status={status}
      pauseKey="P"
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={() => { closeBook(); board.current.begin() }}
      onModeRestart={() => board.current.enter()}
      onPause={() => board.current.toggle()}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      controls={CONTROLS}
      footer={wide && (
        <div className="tool-group fj-lures" onClick={letGo}>
          {lures}
          <div className="game-tools" style={{ '--cols': 1 }}>
            <Button icon={<BookOpen size={17} aria-hidden="true" />} onClick={() => setReading(true)}>Catch book</Button>
          </div>
        </div>
      )}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board touch-none select-none">
          <canvas ref={canvasRef} data-scenery style={{ ...fillStage, position: 'absolute', inset: 0, cursor: 'pointer' }} role="img" aria-label="The fjord, with the boat on it and four waters below" />
          <Now show={show.current} board={board} />
          {reading && <CatchBook book={book} casts={casts} caught={caught} onClose={closeBook} />}
        </div>
        {!wide && <div className="tool-dock fj-dock" onClick={letGo}>{lures}</div>}
      </div>
    </GameShell>
  )
}

// What there is to do at this moment.
const Now = memo(function Now({ show, board }) {
  const [{ say, bad, back, strike, reel, got, undo }, setWords] = useState({})
  show.words = setWords
  const turn = (side) => ({ onPointerDown: (e) => { e.currentTarget.setPointerCapture?.(e.pointerId); board.current.down(side) }, onPointerUp: () => board.current.up(), onPointerCancel: () => board.current.up(), onClick: (e) => { if (!e.detail) { board.current.down(side); board.current.up() } else letGo(e) } })
  return (
    <>
      {undo && <Button className="fj-solid fj-top" onClick={() => board.current.undo()}>Back to the log before</Button>}
      {(say || back) && !reel && (
        <div className="fj-say">
          {say && <p role="status" data-bad={bad || undefined}>{say}</p>}
          {back && <Button className="fj-solid" onClick={(e) => { letGo(e); board.current.back() }}>Pull it in</Button>}
        </div>
      )}
      {strike && <Button variant="bare" className="fj-strike" onPointerDown={() => board.current.down('L')}>Strike</Button>}
      {reel && (
        <div className="fj-reel">
          <Button variant="bare" className="fj-turn" data-now={reel.side === 'L' || undefined} aria-label="Turn left" {...turn('L')}><ArrowLeft size={40} aria-hidden="true" /></Button>
          <div className="fj-line" data-hot={reel.tension > 80 || undefined}>
            <p><span>Pull on the line</span><b>{reel.tension} %</b></p>
            <div className="fj-pull" style={{ '--at': `${reel.tension}%` }} />
            <p><span>To the boat</span><b>{reel.distance} m</b></p>
            <div className="fj-way" style={{ '--at': `${100 - reel.distance}%` }} />
          </div>
          <Button variant="bare" className="fj-turn" data-now={reel.side === 'R' || undefined} aria-label="Turn right" {...turn('R')}><ArrowRight size={40} aria-hidden="true" /></Button>
        </div>
      )}
      {got && (
        <div className="fj-got" role="status">
          <h2>{got.name}</h2>
          <p><b>{got.weight}</b>{got.full ? ', and the catch book is full' : got.first ? ', the first of its kind' : got.heaviest ? ', your heaviest so far' : ''}, +{got.xp} XP</p>
          {got.opened.length > 0 && <p className="fj-new">New: {got.opened.join(', ')}</p>}
        </div>
      )}
    </>
  )
})

const CatchBook = memo(function CatchBook({ book, casts, caught, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <section className="fj-book" aria-label="Catch book">
      <header>
        <h2>Catch book</h2>
        <span>{caught} of {SPECIES.length} kinds in {casts} {casts === 1 ? 'cast' : 'casts'}</span>
        <Button autoFocus aria-label="Close the catch book" icon={<X size={18} aria-hidden="true" />} onClick={onClose} />
      </header>
      <div className="fj-cards">
        {SPECIES.map((s) => {
          const had = book[s.id], zone = ZONES.find((z) => z.id === s.zone)
          return (
            <div key={s.id} className="fj-card" data-new={had ? undefined : ''}>
              <FishPicture id={s.id} known={Boolean(had)} />
              <b>{had ? s.name : 'Not caught yet'}</b>
              <span>{had ? `${had.count} caught, heaviest ${weightOf(had.best)}` : `${zone.name}, with ${LURES[s.bait - 1].name}${s.bait < LURES.length ? ' or better' : ''}`}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
})

// A fish as it is, or only its shape.
const FishPicture = memo(function FishPicture({ id, known }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'), k = Math.min(380 / (LONG[id] + 22), 210 / (HIGH[id] + 6))
    c.width = 400; c.height = 220
    g.translate(200, 110); g.scale(k, k); drawFish(g, id)
    if (known) return
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#3d7f88'; g.fillRect(0, 0, 400, 220)
  }, [id, known])
  return <canvas ref={ref} width={400} height={220} aria-hidden="true" />
})
