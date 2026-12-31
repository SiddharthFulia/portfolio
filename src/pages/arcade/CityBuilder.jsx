// City Builder: roads, homes, shops, industry and wind turbines in a river valley.
//
//   city-builder/engine.js    the rules, without picture or React
//   city-builder/board.js     hands, loop, picture and sound around them
//   city-builder/land.js      the valley, the streets, the hours of the day
//   city-builder/houses.js    what stands there   movers.js, traffic.js  who moves, and why
//   city-builder/rules.js     the rules window and the difficulties
//
// This file is the frame around it: panel, tools, tax, and the words at the map.
import { useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../components/arcade/GameShell'
import ToolList, { ToolArt } from '../../components/arcade/ToolList'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import useWide from '../../components/arcade/useWide'
import { Button, Slider } from '../../components/ui'
import makeBoard from './city-builder/board'
import { HOMES, SHOPS, TOOLS, WORKS } from './city-builder/engine'
import { drawBlades, drawHouse, drawTurbine } from './city-builder/houses'
import { drawRoad } from './city-builder/land'
import { drawDigger } from './city-builder/movers'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './city-builder/rules'
import './city-builder/city-builder.css'

const PICTURES = {
  clear: drawDigger,
  road: (g) => drawRoad(g, [0, 1, 0, 1]),
  power: (g) => { g.translate(-0.5, 6); g.scale(0.66, 0.66); drawTurbine(g); drawBlades(g, 0.5) },
  homes: (g) => { g.translate(0, 1.5); drawHouse(g, HOMES, 2, 0) },
  shops: (g) => { g.translate(0, 1.5); drawHouse(g, SHOPS, 2, 0) },
  works: (g) => { g.translate(0, 5); g.scale(0.72, 0.72); drawHouse(g, WORKS, 3, 0) },
}
const HINTS = {
  clear: 'Tears down what stands there',
  road: 'Every building needs a road beside it',
  power: 'Power for all that is joined to it, up to 14 tiles away',
  homes: 'People move in when there are shops and industry',
  shops: 'Grow with the homes, and homes grow with them',
  works: 'Grows with the homes, and homes grow with it',
}
const CONTROLS = [
  { key: '1-6', label: 'Pick a tool' },
  { key: 'Drag', label: 'Build along the way' },
  { key: 'Hold', label: 'Look closer', only: 'touch' },
  { key: '← ↑ ↓ →', label: 'Move over the map' },
  { key: 'Enter', label: 'Build, hold to go on', touch: 'Tap' },
  { key: '- +', label: 'Tax' },
  { key: 'Space', label: 'Pause' },
]
const dollars = (n) => `${n < 0 ? '−' : ''}$${Math.abs(n).toLocaleString()}`
const net = (n) => `${n > 0 ? '+' : ''}${dollars(n)}`
const BEST_KEY = 'sid-city-best'
const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }
// A button that was clicked gives the keys back to the map.
const letGo = (e) => { if (e.detail > 0) e.target.closest('button')?.blur() }

export default function CityBuilder() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('city-builder'))
  const [custom, setCustom] = useState(() => savedCustom('city-builder', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('playing') // playing | paused | over
  const [ui, setUi] = useState({ people: 0, most: 0, funds: cfg.startFunds, year: 1, net: 0, income: 0, upkeep: 0, tool: 'road', tax: 7, want: [0, 0, 0], name: 'Open land', next: null, advice: null, tip: null, undo: false })
  const [best, setBest] = useState(readBest)
  const [soundOn, toggleSound] = useSound()
  const wide = useWide()
  const canvasRef = useRef(null), board = useRef(null), host = useRef(null)
  host.current = { cfg, mode: difficulty, onMode: setStatus, onShow: setUi }

  useEffect(() => {
    board.current = makeBoard(canvasRef.current, host)
    return () => board.current.close()
  }, [])
  const { people } = ui, over = status === 'over'
  useEffect(() => {
    if (people <= best) return
    setBest(people)
    try { localStorage.setItem(BEST_KEY, String(people)) } catch { /* private window */ }
  }, [people, best])

  const numbers = useMemo(() => [
    { label: 'Cash', value: dollars(ui.funds), low: ui.funds < 0 },
    { label: 'Year', value: ui.year },
    { label: ui.name, value: ui.next ? `${ui.next.name} at ${ui.next.at.toLocaleString()}` : 'Reached', bar: ui.next ? ui.next.part : 1 },
  ], [ui.funds, ui.year, ui.name, ui.next])

  const { tip } = ui
  return (
    <GameShell
      title="City Builder"
      goal="Lay roads, place homes and shops, and grow a metropolis."
      category="Strategy"
      hue="#f0a04b"
      score={people}
      best={best}
      scoreLabel="People"
      bestLabel="Most people"
      numbers={numbers}
      status={status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={() => board.current.begin()}
      onModeRestart={() => board.current.enter()}
      onPause={() => board.current.toggle()}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      controls={CONTROLS}
      end={{
        title: 'Bankrupt',
        text: `The money ran out in year ${ui.year}${ui.net < 0 ? `: roads and turbines cost ${dollars(ui.upkeep)} every 6 seconds, and the taxes brought ${dollars(ui.income)}` : ''}. ${ui.most ? `${ui.most.toLocaleString()} people lived here at the most.` : 'Nobody lived here yet.'}`,
        action: 'Build a new city',
      }}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board touch-none">
          <canvas ref={canvasRef} data-scenery style={{ ...fillStage, position: 'absolute', inset: 0, cursor: 'crosshair' }} role="img" aria-label="The map of the city. The arrow keys move over it, Enter builds." />
          {ui.advice && !(tip?.touch && tip.up !== wide) && <p className="board-note" role="status">{ui.advice}</p>}
          {ui.undo && <Button className="city-undo" onClick={() => board.current.back()}>Back to the city before</Button>}
          {tip && !over && (
            <p className="city-tip" data-up={tip.up || undefined} data-bad={tip.bad || undefined} data-touch={tip.touch || undefined} style={{ '--x': `${tip.x}px`, '--y': `${tip.y}px` }}>
              <b>{tip.title}</b>{tip.text && <span>{tip.text}</span>}
            </p>
          )}
        </div>
        <div className="tool-dock city-dock" onClick={letGo}>
          <ToolList
            label="Tools"
            cols={6}
            pairs
            items={TOOLS.map(({ id, name, cost }, i) => ({
              id,
              name,
              hint: HINTS[id],
              art: <ToolArt draw={PICTURES[id]} view={23} size={wide ? 42 : 32} />,
              price: <>${cost}{i > 2 && <span className="city-want" role="img" aria-label={['not wanted now', 'a little wanted', 'wanted', 'much wanted'][ui.want[i - 3]]}>{[1, 2, 3].map((n) => <i key={n} data-on={n <= ui.want[i - 3] || undefined} />)}</span>}</>,
              poor: ui.funds < cost && id !== 'clear',
              on: ui.tool === id,
              onPick: () => board.current.pick(id),
            }))}
          />
          <div className="city-tax">
            <p><span>Tax <b>{ui.tax} %</b></span><span><b data-minus={ui.net < 0 || undefined} data-plus={ui.net > 0 || undefined}>{net(ui.net)}</b> every 6 s</span></p>
            <Slider min={0} max={20} value={ui.tax} onChange={(v) => board.current.tax(v)} aria-label="Tax rate" />
            <p><small>{ui.tax < 7 ? 'The city grows faster, and earns less' : ui.tax > 7 ? 'The city grows more slowly' : 'Above 7 % the city grows more slowly'}</small></p>
          </div>
        </div>
      </div>
    </GameShell>
  )
}
