// Tower Defense: beetles come out of the ground and want into the castle.
//
//   tower-defense/engine.js   the rules, without picture or React
//   tower-defense/board.js    hands, loop, picture and sound around them
//   tower-defense/forest.js   the clearing, the castle, the hours of the day
//   tower-defense/towers.js   the four towers   bugs.js  who comes up the road
//   tower-defense/rules.js    the rules window and the difficulties
//
// This file is the frame around it: panel, towers to pick, the card of a tower.
import { useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../components/arcade/GameShell'
import ToolList, { ToolArt } from '../../components/arcade/ToolList'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { fillStage } from '../../components/arcade/stageCanvas'
import useSound from '../../components/arcade/useSound'
import useWide from '../../components/arcade/useWide'
import { Button } from '../../components/ui'
import makeBoard from './tower-defense/board'
import { bugPicture } from './tower-defense/bugs'
import { KINDS, LIVES, TOWERS } from './tower-defense/engine'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './tower-defense/rules'
import { towerPicture } from './tower-defense/towers'
import './tower-defense/tower-defense.css'

const TYPES = Object.keys(TOWERS)
const TOWER_PICTURES = Object.fromEntries(TYPES.map((k) => [k, towerPicture(k)]))
const BUG_PICTURES = Object.fromEntries(Object.entries(KINDS).map(([k, { size }]) => [k, bugPicture(k, size)]))
const BUG_NAMES = { grunt: ['red beetle', 'red beetles'], runner: ['runner', 'runners'], tank: ['woodlouse', 'woodlice'], shielded: ['scarab', 'scarabs'], boss: ['stag beetle', 'stag beetles'] }
const CONTROLS = [
  { key: '1-4', label: 'Pick a tower' },
  { key: '← ↑ ↓ →', label: 'Move over the map' },
  { key: 'Enter', label: 'Build, open', touch: 'Tap' },
  { key: 'Hold', label: 'See the reach', only: 'touch' },
  { key: 'U', label: 'Improve' },
  { key: 'S', label: 'Sell' },
  { key: 'Space', label: 'Next wave' },
  { key: 'F', label: 'Twice as fast' },
]
// What a stage is good for, as a part of the best there is.
const perSecond = ({ dmg, fire, chain = 1 }) => (dmg * chain) / fire
const MOST = { hit: Math.max(...TYPES.map((k) => perSecond(TOWERS[k].tiers[2]))), reach: 4.4 }
const worth = (type, tier) => {
  const t = TOWERS[type].tiers[Math.min(2, tier)]
  return [['Damage', Math.sqrt(perSecond(t) / MOST.hit)], ['Reach', t.range / MOST.reach], ...(t.slow ? [['Slows', 1 - t.slow]] : t.splash ? [['Blast', t.splash / 2.2]] : [])]
}
const BEST_KEY = 'sid-td-best'
// A button that was clicked gives the keys back to the board.
const letGo = (e) => { if (e.detail > 0) e.target.closest('button')?.blur() }
const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }

function TowerCard({ card, gold, board }) {
  const { type, tier, x, y, up, cost, back } = card, { name, accent } = TOWERS[type], next = tier < 2 ? worth(type, tier + 1) : null
  return (
    <div className="td-card" role="group" aria-label={`${name} tower, stage ${tier + 1} of 3`} data-up={up || undefined} style={{ '--x': `${x}px`, '--y': `${y}px`, '--tone': accent }}>
      <h2>{name}<span className="td-stage" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} data-on={i <= tier || undefined} />)}</span></h2>
      <dl>
        {worth(type, tier).map(([label, part], i) => (
          <div key={label}><dt>{label}</dt><dd><i style={{ transform: `scaleX(${next ? next[i][1] : 0})` }} /><i style={{ transform: `scaleX(${part})` }} /></dd></div>
        ))}
      </dl>
      <div className="td-do">
        {next
          ? <Button variant="success" disabled={gold < cost} onClick={() => board.current.upgrade()}>Improve <span className="td-gold">{cost}</span></Button>
          : <Button disabled>Best stage</Button>}
        <Button onClick={() => board.current.sell()}>Sell <span className="td-gold">{back}</span></Button>
      </div>
    </div>
  )
}

export default function TowerDefense() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('tower-defense'))
  const [custom, setCustom] = useState(() => savedCustom('tower-defense', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? custom : DIFFICULTIES[difficulty]
  const [status, setStatus] = useState('ready') // ready | playing | paused | won | over
  const [ui, setUi] = useState({ gold: cfg.startGold, lives: LIVES, wave: 0, on: false, wait: 0, early: 0, next: {}, type: 'arrow', card: null, fast: 1, towers: 0, costs: [0, 0, 0, 0], won: false, beaten: 0, star: null })
  const [best, setBest] = useState(readBest)
  const [soundOn, toggleSound] = useSound()
  const wide = useWide()
  const canvasRef = useRef(null), board = useRef(null), host = useRef(null)
  host.current = { cfg, onMode: setStatus, onShow: setUi }

  useEffect(() => {
    board.current = makeBoard(canvasRef.current, host)
    return () => board.current.close()
  }, [])
  // The best wave of a round that is over or won; the frame keeps the running one itself.
  const { wave } = ui, over = status === 'over', won = status === 'won', { goal } = cfg
  useEffect(() => {
    if (!(over || won) || wave <= best) return
    setBest(wave)
    try { localStorage.setItem(BEST_KEY, String(wave)) } catch { /* private window */ }
  }, [over, won, wave, best])

  const toBoss = (10 - ((ui.on ? wave : wave + 1) % 10)) % 10
  const numbers = useMemo(() => [
    { label: 'Gold', value: ui.gold.toLocaleString() },
    { label: 'Lives', value: ui.lives, bar: ui.lives / LIVES, low: ui.lives <= 5 },
    { label: 'Stag beetle', value: toBoss ? `in ${toBoss} wave${toBoss === 1 ? '' : 's'}` : ui.on ? 'now' : 'next' },
  ], [ui.gold, ui.lives, toBoss, ui.on])

  const kinds = Object.entries(ui.next)
  const dock = (
    <div className="tool-dock td-dock" onClick={letGo}>
      <ToolList
        label="Towers"
        items={TYPES.map((id, i) => ({
          id,
          name: TOWERS[id].name,
          note: TOWERS[id].does,
          hint: TOWERS[id].does,
          art: <ToolArt draw={TOWER_PICTURES[id]} view={48} size={wide ? 44 : 36} />,
          price: <span className="td-gold">{ui.costs[i]}</span>,
          poor: ui.gold < ui.costs[i],
          on: id === ui.type,
          onPick: () => board.current.pick(id),
        }))}
      />
      <div className="td-wave">
        <div className="td-next">
          <small>{ui.on ? 'After that' : ui.won ? `Wave ${wave + 1}` : `Wave ${wave + 1} of ${goal}`}</small>
          {kinds.map(([kind, n]) => <span key={kind} title={BUG_NAMES[kind][1]} aria-label={`${n} ${BUG_NAMES[kind][n === 1 ? 0 : 1]}`}><ToolArt draw={BUG_PICTURES[kind]} view={KINDS[kind].size * 3.7} size={30} />{n}</span>)}
        </div>
        <Button variant="primary" className="td-call" data-first={(!wave && ui.towers > 0) || undefined} onClick={() => board.current.call()} disabled={ui.on || over}>
          {ui.on ? `Wave ${wave} is on` : ui.wait > 0 ? <>Start now, +{ui.early} gold<br />or in {ui.wait} s</> : `Start wave ${wave + 1}`}
        </Button>
        <Button className="td-fast" aria-pressed={ui.fast > 1} aria-label="Twice as fast" title="Twice as fast (F)" onClick={() => board.current.speed()}>2×</Button>
      </div>
    </div>
  )

  const end = won ? {
    title: `${goal} waves held`,
    text: `The castle stands with ${ui.lives} of ${LIVES} lives, ${ui.beaten} beetles are beaten. You can go on, and every wave is tougher than the last.`,
    action: 'Go on', onAction: () => board.current.goOn(), other: 'New game', onOther: () => board.current.begin(),
  } : {
    title: 'They are in the castle',
    text: [!ui.won && `You held ${wave - 1} of ${goal} waves`, `${ui.beaten} beetle${ui.beaten === 1 ? '' : 's'} beaten`, ui.star && `your best tower: ${TOWERS[ui.star.type].name}, ${ui.star.dealt.toLocaleString()} damage`].filter(Boolean).join(', ') + '.',
    action: 'Defend again',
  }

  return (
    <GameShell
      title="Tower Defense"
      goal={`Build towers beside the road and hold the castle for ${goal} waves.`}
      category="Strategy"
      hue="#f0854f"
      score={wave}
      best={best}
      scoreLabel="Wave"
      bestLabel="Best wave"
      numbers={numbers}
      status={status}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={() => board.current.begin()}
      pauseKey="P"
      onPause={() => board.current.toggle()}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={custom}
      onCustomChange={setCustom}
      controls={CONTROLS}
      end={end}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board touch-none">
          <canvas ref={canvasRef} data-scenery style={{ ...fillStage, position: 'absolute', inset: 0 }} role="img" aria-label="The clearing with the road to the castle. The arrow keys move over it, Enter builds." />
          {ui.card && !over && <TowerCard card={ui.card} gold={ui.gold} board={board} />}
          {!wave && !over && !ui.card && <p className="board-note">{ui.towers ? 'Build more, or start the wave' : 'Pick a tower, then a place beside the road'}</p>}
        </div>
        {dock}
      </div>
    </GameShell>
  )
}
