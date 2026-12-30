// /codex/game-of-life: Conway's Game of Life as lichen on a slab of slate in the sun.
// Rules and patterns in life/rules.js, picture in life/stone.js, the hand on it and
// the clock in life/board.js. ?s=&g=&r=&w= is a shared grid: cells, size, rule, edges.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Dropdown } from 'antd'
import { Pause, Play, Shapes, Shuffle, StepForward, Trash2 } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import ToolList from '../../components/arcade/ToolList'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { useUpright } from '../../components/arcade/turnBoard'
import useBeside from '../../components/arcade/useBeside'
import useSound from '../../components/arcade/useSound'
import useTasks from '../../components/arcade/useTasks'
import useWide from '../../components/arcade/useWide'
import { Button, Slider } from '../../components/ui'
import '../../components/arcade/tools.css'
import makeBoard from './life/board'
import { DIFFICULTIES, PATTERNS, TASKS, sizeOf } from './life/rules'
import { link } from './life/sound'
import './powder/powder.css'

const RULES = [
  { heading: 'What this is', body: 'John Conway thought of it in 1970. You lay out some cells, and from then on they live by themselves: every generation decides for each cell whether it lives. Here the cells are lichen on a stone. Nobody wins or loses.' },
  { heading: 'Three small tasks', body: 'They count for cells you lay yourself after Clear.\nA shape that never changes: try four cells as a square.\nA shape that blinks for ever: three in a row are enough.\nTen cells or fewer that grow to 100: look among the patterns for one with five cells or with seven.' },
  { heading: 'Controls', body: 'Mouse or finger: press and drag to paint cells. The right mouse button erases.\nKeys: Tab to the stone, arrow keys to move, Enter to set or remove a cell, Shift and an arrow to paint a line.\nPlay and Pause with the button or Space.\nStep goes on by one generation. Clear empties the stone.\nRandom fills it as densely as the preset says, and so does Restart.' },
  { heading: 'Conway\'s rules', body: 'A living cell with 2 or 3 living neighbours stays alive.\nAn empty place with exactly 3 living neighbours comes to life.\nAll others die, alone or crowded out. Experts write it as B3/S23.' },
  { heading: 'Colours', body: 'Yellow: up to 8 generations old.\nOrange: up to about 30.\nPale green: older still, these hardly move any more.\nA stain on the stone: a cell died here not long ago.\nBlue: resting, in the rule called Brian\'s Brain.' },
  { heading: 'Other rules', body: 'Highlife (B36/S23): 6 neighbours give life too, and some shapes copy themselves.\nSeeds (B2/S): every cell lives for one generation, and the whole stone boils over.\nBrian\'s Brain: a cell that died rests for one generation, which makes waves that travel.' },
  { heading: 'Patterns', body: 'Pick a pattern, and white rings show where it will stand. Press on the stone to lay it. The glider walks, the glider gun fires gliders for ever, and seven cells of the acorn grow for more than 5,000 generations.' },
  { heading: 'Sharing', body: 'The button for the link puts the whole stone into the address: every cell, the size, the rule and whether the edges are joined. Whoever opens it starts from the same picture.' },
  { heading: 'Difficulty', body: 'These are only starting points.\nEasy: 40 by 25 cells, few of them alive.\nMedium: 80 by 50.\nHard: 120 by 75, crowded, the Highlife rule and closed edges.\nCustom sets the density, the rule, the size and the edges.' },
]

const CUSTOM_SCHEMA = {
  initialDensity: { label: 'Initial density', min: 0.05, max: 0.80, step: 0.05, default: 0.30 },
  ruleVariant:    { label: 'Conway / Highlife / Seeds / Brain',      min: 0,   max: 3,   step: 1,  default: 0 },
  gridScale:      { label: 'Grid scale',      min: 0.5, max: 2.0, step: 0.1, default: 1.0 },
  wrapToroidal:   { label: 'Edges are joined',      min: 0,   max: 1,   step: 1,  default: 1 },
}

const NAMES = Object.keys(PATTERNS)
// A pattern as it lies on the stone; small ones are not blown up.
function PatternArt({ name }) {
  const cells = PATTERNS[name], xs = cells.map(([x]) => x), ys = cells.map(([, y]) => y), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1, W = Math.max(w, 13), H = Math.max(h, 6)
  return <svg className="life-art" viewBox={`${x0 - (W - w) / 2} ${y0 - (H - h) / 2} ${W} ${H}`} aria-hidden="true">{cells.map(([x, y]) => <circle key={`${x}/${y}`} cx={x + 0.5} cy={y + 0.5} r="0.47" />)}</svg>
}
const fingers = window.matchMedia('(pointer: coarse)')

export default function GameOfLife() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('game-of-life'))
  const [customValues, setCustomValues] = useState(() => savedCustom('game-of-life', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  // A link brings its own size, rule and edges; otherwise the preset decides.
  const shared = useMemo(() => {
    const p = new URLSearchParams(window.location.search)
    if (!p.get('s')) return null
    return {
      s: p.get('s').replace(/ /g, '+'), // older links left the "+" unescaped
      scale: Math.min(2, Math.max(0.5, Number(p.get('g')) || 1)),
      rule: Number(p.get('r')) || 0,
      joined: p.has('w') ? p.get('w') === '1' : null, // older links do not say
    }
  }, [])
  const [scale, setScale] = useState(shared ? shared.scale : cfg.gridScale)
  const [rule, setRule] = useState(shared ? shared.rule : cfg.ruleVariant)
  const [joined, setJoined] = useState(shared?.joined ?? !!cfg.wrapToroidal)
  const [cols, rows] = sizeOf(scale)

  const wide = useWide()
  const beside = useBeside()
  const upright = useUpright() // an upright phone shows the grid on its side
  const [running, setRunning] = useState(false)
  const [now, setNow] = useState({ gen: 0, count: 0 })
  const [speed, setSpeed] = useState(10) // generations a second
  const [soundOn, toggleSound] = useSound()
  const [armed, setArmed] = useState(null)
  const [copied, setCopied] = useState('')
  const tasks = useTasks('game-of-life', TASKS, 'Paint cells and watch what they grow into.')

  const canvas = useRef(null), board = useRef(null), host = useRef({}), preset = useRef(cfg)
  host.current = { rule, joined, speed, running, armed, upright, touch: fingers.matches, onCount: setNow, onLaid: () => setArmed(null), onTask: tasks.solve }
  preset.current = cfg
  useEffect(() => {
    const b = board.current = makeBoard(canvas.current, host, scale)
    if (shared) b.load(shared.s); else b.scatter(preset.current.initialDensity)
    return () => b.close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { board.current.redraw() }, [upright])

  // A new preset, or Restart: a fresh stone of that size, as densely grown as it says.
  const reseed = () => {
    const { gridScale, ruleVariant, wrapToroidal, initialDensity } = preset.current
    setScale(gridScale)
    setRule(ruleVariant)
    setJoined(!!wrapToroidal)
    board.current.resize(gridScale)
    board.current.scatter(initialDensity)
  }
  const copyLink = async () => {
    // base64 has "+" and "/", which must be escaped to survive in an address
    const query = `?s=${encodeURIComponent(board.current.text())}&g=${scale}&r=${rule}&w=${joined ? 1 : 0}`
    history.replaceState(history.state, '', query)
    link()
    let words = 'Link copied'
    try { await navigator.clipboard.writeText(window.location.href) } catch { words = 'Copy it from the address bar' }
    setCopied(words)
    setTimeout(() => setCopied(''), 2400)
  }

  const run = (
    <div className="game-tools" data-list style={{ '--cols': wide ? 2 : 5 }}>
      <Button variant="primary" icon={wide && (running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />)} onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Play'}</Button>
      <Button icon={wide && <StepForward size={16} aria-hidden="true" />} onClick={() => board.current.step()} disabled={running}>Step</Button>
      <Button icon={wide && <Shuffle size={16} aria-hidden="true" />} onClick={() => board.current.scatter(cfg.initialDensity)}>{wide ? 'Random' : 'Mix'}</Button>
      <Button icon={wide && <Trash2 size={16} aria-hidden="true" />} onClick={() => board.current.clear()}>Clear</Button>
      {!wide && (
        <Dropdown trigger={['click']} placement="top" rootClassName="life-menu" menu={{ items: NAMES.map((p) => ({ key: p, label: p, icon: <PatternArt name={p} /> })), onClick: ({ key }) => setArmed(key) }}>
          <Button className="!w-full" aria-label="Patterns" icon={<Shapes size={18} aria-hidden="true" />} />
        </Dropdown>
      )}
    </div>
  )
  const more = (
    <>
      {wide && <ToolList label="Patterns" cols={3} items={NAMES.map((p) => ({ id: p, name: p.replace('tadec', 'ta\u00addec').replace('ntom', 'n\u00adtom'), art: <PatternArt name={p} />, on: p === armed, onPick: () => setArmed(p === armed ? null : p) }))} />}
      <div className="tool-slider">
        <div><span>Speed</span><b>{speed} a second</b></div>
        <Slider min={1} max={30} value={speed} onChange={setSpeed} accent="amber" ariaLabelForHandle="Generations a second" />
        <label className="flex min-h-11 cursor-pointer items-center gap-2 lg:min-h-0 lg:pb-1">
          <input type="checkbox" checked={joined} onChange={(e) => setJoined(e.target.checked)} className="accent-amber-500" />
          <span>The edges are joined</span>
        </label>
      </div>
      <div className="game-tools" style={{ '--cols': 1 }}><Button onClick={copyLink}>{copied || 'Copy a link to this'}</Button></div>
    </>
  )

  return (
    <GameShell
      title="Game of Life"
      goal={tasks.goal}
      numbers={[tasks.row]}
      category="Sim"
      score={now.gen}
      best={now.count}
      scoreLabel="Generation"
      bestLabel="Living cells"
      trackBest={false}
      pausedCover={false}
      status={running ? 'playing' : 'paused'}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onPause={() => setRunning((r) => !r)}
      onRestart={reseed}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: 'Drag', label: 'Paint cells' },
        { key: 'Right button', label: 'Erase' },
        { key: 'Arrows, Enter', label: 'Paint with the keys' },
        { key: 'Space', label: 'Play or pause' },
      ]}
      footer={!beside && <div className="tool-group tool-tiles">{wide && run}{more}</div>}
    >
      <div className="stage-col tool-stage" data-beside={beside || undefined}>
        <div className="stage-board">
          <canvas
            ref={canvas}
            data-scenery=""
            tabIndex={0}
            role="application"
            aria-label={`A stone with ${cols} by ${rows} cells, ${now.count} of them alive. Arrow keys move, Enter sets or removes a cell.`}
            className="stage-whole outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300"
          />
          {armed && (
            <p className="board-note" style={{ pointerEvents: 'auto' }}>
              {armed}: pick a place
              <Button variant="subtle" className="!ml-2" onClick={() => setArmed(null)}>Cancel</Button>
            </p>
          )}
          {!armed && tasks.note && <p className="board-note" role="status">{tasks.note}</p>}
        </div>
        {(!wide || beside) && <div className="tool-dock">{run}{beside && more}</div>}
      </div>
    </GameShell>
  )
}
