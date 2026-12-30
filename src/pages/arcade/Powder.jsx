// /codex/powder: a glass tank on a window sill, and ten materials that act on each
// other. Rules in powder/rules.js, picture in powder/picture.js, the hand that pours
// and the clock in powder/board.js.
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import ToolList from '../../components/arcade/ToolList'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { useUpright } from '../../components/arcade/turnBoard'
import useBeside from '../../components/arcade/useBeside'
import useSound from '../../components/arcade/useSound'
import useTasks from '../../components/arcade/useTasks'
import useWide from '../../components/arcade/useWide'
import { Button, Slider } from '../../components/ui'
import makeBoard from './powder/board'
import { EMPTY, MATERIALS, SAND, TASKS } from './powder/rules'
import * as sound from './powder/sound'
import './powder/powder.css'

const RULES = [
  { heading: 'What this is', body: 'A tank of 160 by 100 grains. Each holds one material, and about 31 times a second every grain looks at its neighbours and falls, flows, burns or grows. Easy runs at half that speed, Hard at twice.' },
  { heading: 'Three small tasks', body: 'Put out a fire: pour fire, then water on it, or hold the fire over the pond.\nMake it rain: fire and water give steam. It rises, and after a while it falls as drops.\nBurn oil on water: pour oil on the pond, let it spread, then light it. With five materials there is no oil, so two tasks are left.' },
  { heading: 'Controls', body: 'Press and hold to pour, drag to draw. The right mouse button takes away.\nKeys: Tab to the tank, arrow keys to move the hand, hold Enter to pour, hold Delete to take away.\nSpace pauses, and you can go on pouring while it does. R sets up the first scene again.' },
  { heading: 'Materials', body: 'Sand piles up and sinks in water.\nWater runs down and to the sides.\nFire rises, dies away and lights what burns.\nSteam rises and turns to drops again.\nPlant grows where it has water beside it.\nSalt sinks and dissolves in water.\nWall stays for ever.\nPowder burns at once.\nOil floats on water and burns.\nWood stays where it is and burns slowly.' },
  { heading: 'What happens when they meet', body: 'Fire and water make steam.\nSteam under a lid drips down again.\nFire runs through powder in a moment, through oil quickly and through wood slowly.\nWater puts out burning wood.' },
  { heading: 'Saving', body: 'Save 1 and Save 2 keep two pictures in this browser. Load brings them back.' },
  { heading: 'Difficulty', body: 'These are only starting points.\nEasy: a large brush, all materials, half speed.\nMedium: all materials at normal speed.\nHard: a small brush, five materials, strong gravity, double speed.\nCustom sets each of them.' },
]

const DIFFICULTIES = {
  Easy:   { brushSize: 8, gravity: 1.0, paletteWidth: 10, simSpeed: 0.5 },
  Medium: { brushSize: 4, gravity: 1.0, paletteWidth: 10, simSpeed: 1.0 },
  Hard:   { brushSize: 2, gravity: 1.5, paletteWidth: 5,  simSpeed: 2.0 },
}
const CUSTOM_SCHEMA = {
  brushSize:    { label: 'Brush size', min: 1,   max: 12,  step: 1,   default: 4 },
  gravity:      { label: 'Gravity',    min: 0.3, max: 2.0, step: 0.1, default: 1.0 },
  paletteWidth: { label: 'Materials',  min: 3,   max: 10,  step: 1,   default: 10 },
  simSpeed:     { label: 'Speed',      min: 0.3, max: 3.0, step: 0.1, default: 1.0 },
}
const SIZES = [1, 2, 4, 8, 12]
const slotKey = (n) => `sid-powder-slot-${n}`
const fingers = window.matchMedia('(pointer: coarse)')

export default function Powder() {
  const wide = useWide()
  const beside = useBeside()
  const upright = useUpright()
  const [material, setMaterial] = useState(SAND)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('powder'))
  const [customValues, setCustomValues] = useState(() => savedCustom('powder', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const [brush, setBrush] = useState(cfg.brushSize)
  useEffect(() => { setBrush(cfg.brushSize) }, [cfg])
  const [running, setRunning] = useState(true)
  const [soundOn, toggleSound] = useSound()
  const [note, setNote] = useState('')
  const [samples, setSamples] = useState(null) // a small picture of every material
  const palette = MATERIALS.slice(0, cfg.paletteWidth)
  const list = useMemo(() => TASKS.filter((t) => t.from <= cfg.paletteWidth), [cfg.paletteWidth])
  const tasks = useTasks('powder', list, 'Pour sand, water, oil and fire together and watch.')

  const canvas = useRef(null), board = useRef(null), host = useRef({})
  host.current = { material, brush, running, upright, speed: cfg.simSpeed, gravity: cfg.gravity, touch: fingers.matches, onTask: tasks.solve }
  useEffect(() => {
    const b = board.current = makeBoard(canvas.current, host)
    setSamples(b.samples())
    return () => b.close()
  }, [])
  useEffect(() => { board.current.turn(upright) }, [upright])
  useEffect(() => { board.current.redraw() }, [material, brush])
  useEffect(() => {
    if (!note) return undefined
    const t = setTimeout(() => setNote(''), 1500)
    return () => clearTimeout(t)
  }, [note])

  const save = (n) => {
    try { localStorage.setItem(slotKey(n), board.current.text()); setNote(`Saved in ${n}`); sound.save() } catch { setNote('This browser does not allow saving') }
  }
  const load = (n) => {
    let text = null
    try { text = localStorage.getItem(slotKey(n)) } catch { /* private window */ }
    if (!text) { setNote(`Nothing saved in ${n} yet`); return }
    try { board.current.load(text); setNote(`Loaded ${n}`); sound.load() } catch { setNote(`Save ${n} cannot be read`) }
  }

  const art = (m) => <span className="pw-swatch" style={samples ? { backgroundImage: `url(${samples[m.id]})` } : { '--c': `rgb(${m.base})` }} data-picture={samples ? '' : undefined} />
  const materials = (
    <ToolList
      label="Materials" cols={wide ? 3 : 6} pairs
      items={[
        ...palette.map((m) => ({ id: m.id, name: m.name, art: art(m), on: material === m.id, onPick: () => setMaterial(m.id) })),
        { id: 'eraser', name: 'Eraser', art: <span className="pw-swatch" data-none />, on: material === EMPTY, onPick: () => setMaterial(EMPTY) },
        ...(wide ? [{ id: 'clear', name: 'Clear all', art: <Trash2 size={20} aria-hidden="true" />, onPick: () => board.current.clear() }] : []),
        ...(wide ? [] : [{ id: 'brush', name: `Brush ${brush}`, hint: 'Size of the brush', art: <span className="pw-brush"><i style={{ width: 4 + brush * 1.6, height: 4 + brush * 1.6 }} /></span>, onPick: () => setBrush(SIZES.find((n) => n > brush) ?? SIZES[0]) }]),
      ]}
    />
  )
  const pictures = (
    <>
      <div className="game-tools pw-saves" style={{ '--cols': wide ? 4 : 2 }}>
        {[1, 2].map((n) => (
          <Fragment key={n}>
            <Button onClick={() => save(n)}>Save {n}</Button>
            <Button onClick={() => load(n)}>Load {n}</Button>
          </Fragment>
        ))}
      </div>
      {!wide && <div className="game-tools" style={{ '--cols': 1 }}><Button variant="danger" onClick={() => board.current.clear()}>Clear all</Button></div>}
    </>
  )

  const all = wide && (
    <>
      {materials}
      <div className="tool-slider">
        <div><span>Brush</span><b>{brush}</b></div>
        <Slider min={1} max={12} value={brush} onChange={setBrush} accent="amber" ariaLabelForHandle="Size of the brush" />
      </div>
      {pictures}
    </>
  )

  return (
    <GameShell
      title="Powder Game"
      goal={tasks.goal}
      numbers={[tasks.row]}
      category="Sim"
      score={null}
      trackBest={false}
      pausedCover={false}
      status={running ? 'playing' : 'paused'}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onPause={() => setRunning((r) => !r)}
      onRestart={() => board.current.restart()}
      onModeRestart={() => {
        // A preset changes the brush and the speed and keeps the picture, but not a
        // material that it does not have.
        if (!palette.some((m) => m.id === material) && material !== EMPTY) setMaterial(SAND)
      }}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: 'Hold', label: 'Pour' },
        { key: 'Right button', label: 'Take away' },
        { key: 'Arrows, Enter', label: 'Pour with the keys' },
        { key: 'Space', label: 'Pause (you can go on pouring)' },
      ]}
      footer={!beside && <div className="tool-group tool-tiles">{all || pictures}</div>}
    >
      <div className="stage-col tool-stage" data-beside={beside || undefined}>
        <div className="stage-board">
          <canvas
            ref={canvas}
            data-scenery=""
            tabIndex={0}
            role="application"
            aria-label="A tank of grains. Arrow keys move the hand, hold Enter to pour, hold Delete to take away."
            className="stage-whole outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300"
          />
          {(note || tasks.note) && <p className="board-note" role="status">{note || tasks.note}</p>}
        </div>
        {(!wide || beside) && <div className="tool-dock">{all || materials}</div>}
      </div>
    </GameShell>
  )
}
