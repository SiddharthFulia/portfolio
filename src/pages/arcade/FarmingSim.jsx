// Farming Sim: six by six beds between a lane and a meadow, four seasons, seven crops.
//
//   farming-sim/engine.js   the rules, without picture or React
//   farming-sim/board.js    hands, loop, picture and sound around them
//   farming-sim/land.js     the place, the beds, the hours and the seasons
//   farming-sim/crops.js    what grows there     movers.js   tractor, hens, tools
//   farming-sim/rules.js    the rules window and the difficulties
//
// This file is the frame around it: panel, seeds, trailer, and the words at the field.
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Cloud, CloudRain, Flower2, Leaf, Snowflake, Sun } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import ToolList, { ToolArt } from '../../components/arcade/ToolList'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import useWide from '../../components/arcade/useWide'
import { Button } from '../../components/ui'
import makeBoard from './farming-sim/board'
import { drawFruit } from './farming-sim/crops'
import { CROP_IDS, CROPS, NAMES, SEASON_DAYS, SEASONS } from './farming-sim/engine'
import { drawTool } from './farming-sim/movers'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './farming-sim/rules'
import './farming-sim/farming-sim.css'

const PICTURES = { ...Object.fromEntries(CROP_IDS.map((id) => [id, (g) => drawFruit(g, id)])), clear: (g) => { g.translate(-1, 8.6); g.scale(0.56, 0.56); drawTool(g, 'clear') } }
const SEASON_ICON = { spring: Flower2, summer: Sun, autumn: Leaf, winter: Snowflake }
const CONTROLS = [
  { key: '1-7', label: 'Pick a seed' },
  { key: 'Press', label: 'Give a bed what it needs', touch: 'Tap' },
  { key: 'Hold', label: 'Go on, also over many beds' },
  { key: '← ↑ ↓ →', label: 'Move over the beds' },
  { key: 'Enter', label: 'Work, hold to go on' },
  { key: 'X', label: 'Clear a bed' },
  { key: 'S', label: 'Sell' },
  { key: 'P', label: 'Pause' },
]
const weatherOf = (id, season) => ({ sun: ['Sunny', Sun], cloud: ['Cloudy', Cloud], rain: season === 'winter' ? ['Snow', Snowflake] : ['Rain', CloudRain] })[id]
const nameOf = (id) => SEASONS.find((s) => s.id === id).name
// The next season in which a crop grows.
const nextIn = (crop, season) => { const now = SEASONS.findIndex((s) => s.id === season); return [1, 2, 3].map((n) => SEASONS[(now + n) % 4].id).find((id) => crop.seasons.includes(id)) }
// A button that was clicked gives the keys back to the field.
const letGo = (e) => { if (e.detail > 0) e.target.closest('button')?.blur() }

export default function FarmingSim() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('farming-sim'))
  const [custom, setCustom] = useState(() => savedCustom('farming-sim', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('playing') // playing | paused
  const [{ gold, season, day, weather, rank }, setPanel] = useState({ gold: cfg.startFunds, season: 'spring', day: 1, weather: 'sun', rank: 0 })
  const [soundOn, toggleSound] = useSound()
  const canvasRef = useRef(null), board = useRef(null), host = useRef(null), show = useRef({ panel: setPanel })
  host.current = { cfg, onMode: setStatus, onShow: show.current }

  useEffect(() => {
    board.current = makeBoard(canvasRef.current, host)
    return () => board.current.close()
  }, [])

  const [sky, SkyIcon] = weatherOf(weather, season)
  const next = NAMES[rank + 1], part = next ? Math.floor((gold / next[0]) * 50) / 50 : 1
  const numbers = useMemo(() => [
    { label: NAMES[rank][1], value: next ? `${next[1]} at ${next[0].toLocaleString()}` : 'Reached', bar: part },
    { label: nameOf(season), Icon: SEASON_ICON[season], value: `Day ${day} of ${SEASON_DAYS}`, bar: day / SEASON_DAYS },
    { label: 'Weather', value: sky, Icon: SkyIcon },
  ], [season, day, sky, SkyIcon, rank, next, part])

  return (
    <GameShell
      title="Farming Sim"
      goal="Hoe, water, plant and harvest: make the garden an estate."
      category="Sim"
      hue="#e9b44c"
      score={gold}
      scoreLabel="Gold"
      bestLabel="Most gold"
      numbers={numbers}
      status={status}
      pauseKey="P"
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
    >
      <div className="stage-col tool-stage">
        <div className="stage-board touch-none">
          <canvas ref={canvasRef} data-scenery style={{ ...fillStage, position: 'absolute', inset: 0, cursor: 'pointer' }} role="img" aria-label="The field, six rows of six beds. The arrow keys move over it, Enter works the bed." />
          <Words show={show.current} board={board} playing={status === 'playing'} />
        </div>
        <Dock show={show.current} board={board} kinds={cfg.cropCount} />
      </div>
    </GameShell>
  )
}

// What stands at the field: advice, what a bed will do, and the two offers.
const Words = memo(function Words({ show, board, playing }) {
  const [{ advice, tip, undo, winter }, setWords] = useState({})
  const wide = useWide()
  show.words = setWords
  return (
    <>
      {advice && !(tip?.touch && !wide) && <p className="board-note" role="status">{advice}</p>}
      {undo && <Button className="farm-top" onClick={() => board.current.back()}>Back to the farm before</Button>}
      {winter && !undo && playing && <Button className="farm-top" onClick={(e) => { letGo(e); board.current.sleep() }}>Sleep until spring</Button>}
      {tip && (
        <p className="farm-tip" data-up={tip.up || undefined} data-bad={tip.bad || undefined} data-touch={tip.touch || undefined} style={{ '--x': `${tip.x}px`, '--y': `${tip.y}px` }}>
          <b>{tip.title}</b>{tip.text && <span>{tip.text}</span>}
        </p>
      )}
    </>
  )
})

// The seeds, what the picked one brings, and the trailer.
const Dock = memo(function Dock({ show, board, kinds }) {
  const [{ season, purse, seed, seeds, basket, worth }, setDock] = useState({ season: 'spring', purse: 0, seed: 'tomato', seeds: {}, basket: [], worth: 0 })
  const wide = useWide()
  show.dock = setDock
  const list = CROP_IDS.filter((id, i) => i < kinds || seeds[id] > 0)
  return (
    <div className="tool-dock farm-dock" onClick={letGo}>
      <ToolList
        label="Seeds"
        cols={list.length + 1}
        pairs
        items={[...list, 'clear'].map((id) => {
          const c = CROPS[id], grows = !c || c.seasons.includes(season)
          return {
            id,
            name: c?.name ?? 'Clear',
            hint: c ? `${c.name}: ${c.seed} gold, sells for ${c.sell} after ${c.time} hours. Grows in ${c.seasons.join(' and ')}` : 'Turns a bed back into grass',
            art: <ToolArt draw={PICTURES[id]} view={27} size={wide ? 36 : 28} />,
            badge: seeds[id] > 0 ? seeds[id] : null,
            price: !c ? null : grows ? <span className="farm-gold">{c.seed}</span> : nameOf(nextIn(c, season)).slice(0, wide ? 9 : 3),
            poor: !grows || (c && purse < c.seed && !(seeds[id] > 0)),
            on: seed === id,
            onPick: () => board.current.pick(id),
          }
        })}
      />
      {wide && <p className="farm-about">{about(CROPS[seed], seeds[seed])}</p>}
      <div className="farm-side farm-foot">
        {wide ? (
          <p className="farm-load">{basket.length ? basket.map(([id, n]) => <span key={id}><ToolArt draw={PICTURES[id]} view={27} size={24} />{n}</span>) : 'The trailer is empty'}</p>
        ) : <p className="farm-about">{about(CROPS[seed])}</p>}
        <Button variant="primary" block className="farm-sell" disabled={!worth} onClick={() => board.current.sell()}>{worth ? <>Sell all <span className="farm-gold">{worth}</span></> : 'Nothing to sell'}</Button>
      </div>
    </div>
  )
})

const about = (crop, left) => (crop
  ? <><b>{crop.name}</b> sells for {crop.sell} after {crop.time} hours, grows in {crop.seasons.join(' and ')}{left > 0 && `, ${left} ${left === 1 ? 'seed' : 'seeds'} in the bag`}</>
  : <><b>Clear</b> turns a bed back into grass</>)
