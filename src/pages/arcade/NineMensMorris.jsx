// Nine Men's Morris: nine stones each on three nested squares, against the
// computer.
//
// nine-mens-morris/engine.js is the game without a picture; the computer's search
// runs beside the page (think.worker.js). nine-mens-morris/scene.js draws the
// cloister, the flagstone and the stones, paint.js works out their material.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import BoardTable, { BoardText, BoardTool, BoardTools } from '../../components/arcade/BoardTable'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import Desk from '../../components/arcade/tabletop/Desk'
import { calm } from '../../components/arcade/tabletop/kit'
import makeThinker from '../../components/arcade/thinker'
import useLater from '../../components/arcade/useLater'
import useSound from '../../components/arcade/useSound'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { Button } from '../../components/ui'
import { AI, DRAW_AFTER, EMPTY, HUMAN, MILLS, MILLS_AT_NODE, NODE_POS, applyAction, applyRemoval, checkTerminal, initialState, isMillFormed, legalActions, nameOf, pickAiMove, removableNodes, wordsFor } from './nine-mens-morris/engine'
import makeScene, { BOX } from './nine-mens-morris/scene'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './nine-mens-morris/rules'
import * as sounds from './nine-mens-morris/sounds'
import './nine-mens-morris/board.css'

const CONTROLS = [
  { key: 'Click', label: 'Lay a stone, or take one and choose a point' },
  { key: '← ↑ → ↓', label: 'Choose a point', touch: false },
  { key: 'Space', label: 'Lay, take, put down', touch: false },
  { key: 'R', label: 'New game' },
]

const ANSWER_MS = 290 // no stone of the computer starts sooner
const WORDS = { [EMPTY]: 'free', [HUMAN]: 'yours', [AI]: 'computer' }
const ORANGE = { '--hi': '#ffc08a', '--mid': '#ef6a26', '--low': '#a42a0e', '--edge': '#571205' }
const BLUE = { '--hi': '#8fb0ff', '--mid': '#2a52cc', '--low': '#101f63', '--edge': '#070d30' }
const ROWS = Array.from({ length: 7 }, (_, y) => Array.from({ length: 7 }, (_, x) => NODE_POS.findIndex(([a, b]) => a === x && b === y)))

const newGame = (id, cfg) => ({ id, state: initialState(cfg), does: null, step: 0, last: null, idle: 0, mills: { human: 0, ai: 0 } })
const sideOf = (who) => (who === HUMAN ? 'human' : 'ai')

export default function NineMensMorris() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('nine-mens-morris'))
  const [customValues, setCustomValues] = useState(() => savedCustom('nine-mens-morris', CUSTOM_SCHEMA))
  const cfg = useMemo(() => (difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty] || DIFFICULTIES.Medium), [difficulty, customValues])
  const depth = Math.max(1, Math.min(7, Math.round(cfg.aiDepth || 4))), slips = cfg.slips ?? 0

  const [game, setGame] = useState(() => newGame(1, cfg))
  const [pick, setPick] = useState(-1)
  const [begun, setBegun] = useState(false)
  const [soundOn, toggleSound] = useSound()
  const scene = useRef(null), thinker = useRef(null)
  const { state, last, idle } = game
  const { board, turn, winner, mustRemove, placed, onBoard } = state
  const mine = turn === HUMAN && !winner
  const placing = state.phase === 'placing'
  const actions = useMemo(() => (mine && !mustRemove ? legalActions(state, HUMAN) : []), [state, mine, mustRemove])
  const free = useMemo(() => {
    if (!mine) return []
    if (mustRemove) return removableNodes(board, AI)
    return actions.filter((a) => placing || a.from === pick).map((a) => a.to)
  }, [mine, mustRemove, board, actions, placing, pick])
  const movable = useMemo(() => [...new Set(actions.map((a) => a.from))], [actions])
  const flying = mine && !placing && state.flying && onBoard.human === 3
  const ended = useLater(Boolean(winner), 1500)

  useEffect(() => {
    const t = makeThinker(() => new Worker(new URL('./nine-mens-morris/think.worker.js', import.meta.url), { type: 'module' }), pickAiMove)
    thinker.current = t
    t.wake()
    return () => t.close()
  }, [])

  const go = useCallback((who, act, pulled) => {
    setPick(-1)
    setGame((g) => {
      const next = act.type === 'remove' ? applyRemoval(g.state, act.node, who) : applyAction(g.state, act, who)
      const node = act.type === 'remove' ? act.node : act.to
      const mill = next.mustRemove ? MILLS_AT_NODE[node].filter((mi) => isMillFormed(next.board, mi, who)) : []
      const does = { type: act.type, node, from: act.from ?? null, side: who, mill, pulled }
      return { ...g, state: next, step: g.step + 1, does, idle: act.type === 'move' && !mill.length ? g.idle + 1 : 0, last: act.type === 'remove' ? g.last : does, mills: mill.length ? { ...g.mills, [sideOf(who)]: g.mills[sideOf(who)] + 1 } : g.mills }
    })
  }, [])
  const start = useCallback(() => { setPick(-1); setGame((g) => newGame(g.id + 1, cfg)) }, [cfg])

  useEffect(() => {
    const w = winner ? null : checkTerminal(state) ?? (idle >= DRAW_AFTER ? 'draw' : null)
    if (w) setGame((g) => ({ ...g, state: { ...g.state, winner: w } }))
  }, [state, winner, idle])

  // The computer thinks while your stone is still on its way.
  useEffect(() => {
    if (winner || turn !== AI || idle >= DRAW_AFTER || checkTerminal(state)) return undefined
    const began = performance.now()
    let off = false, timer = 0
    thinker.current.ask([state, depth, slips, Math.random()], (i) => scene.current?.think(i)).then((act) => {
      if (off) return
      if (!act) { setGame((g) => ({ ...g, state: { ...g.state, winner: 'human' } })); return }
      scene.current?.think(act.to ?? act.node)
      timer = setTimeout(() => go(AI, act), Math.max(calm.matches ? 0 : scene.current?.left ?? 0, ANSWER_MS - (performance.now() - began), 0))
    })
    return () => { off = true; clearTimeout(timer); thinker.current?.drop(); scene.current?.think(null) }
  }, [state, turn, winner, idle, depth, slips, go])

  useEffect(() => {
    if (!winner) return undefined
    const t = setTimeout(winner === 'human' ? sounds.won : winner === 'ai' ? sounds.lost : sounds.drawn, 1000)
    return () => clearTimeout(t)
  }, [winner])

  const refuse = (i) => { sounds.cannot(); scene.current?.no(i) }
  const press = (i) => {
    if (!mine || mustRemove || placing || i < 0 || board[i] !== HUMAN) return
    if (!movable.includes(i)) { refuse(i); return }
    if (i !== pick) { sounds.lift(); setPick(i) }
  }
  const release = (i, dragged) => {
    if (ended) { start(); return }
    if (!mine || i < 0) return
    if (mustRemove) { if (free.includes(i)) go(HUMAN, { type: 'remove', node: i }); else if (board[i] === AI) refuse(i); return }
    if (placing) { if (free.includes(i)) { setBegun(true); go(HUMAN, { type: 'place', to: i }) } else refuse(i); return }
    if (pick < 0 || i === pick) return
    if (free.includes(i)) go(HUMAN, { type: 'move', from: pick, to: i }, dragged)
    else if (board[i] === EMPTY) { sounds.cannot(); if (!dragged) setPick(-1) }
  }

  const standing = useMemo(() => MILLS.flatMap((_, mi) => [HUMAN, AI].filter((who) => isMillFormed(board, mi, who)).map((who) => [mi, who])), [board])
  const shown = useMemo(() => ({
    game: game.id, step: game.step, board, does: game.does, mills: standing, mine, placing, free, movable, pick, take: Boolean(mustRemove), last,
    over: winner ? { winner: winner === 'human' ? HUMAN : winner === 'ai' ? AI : 0 } : null,
  }), [game.id, game.step, game.does, board, standing, mine, placing, free, movable, pick, mustRemove, last, winner])

  const toLay = { human: 9 - placed.human, ai: 9 - placed.ai }
  const all = { human: onBoard.human + toLay.human, ai: onBoard.ai + toLay.ai }
  const title = winner === 'human' ? 'You win' : winner === 'ai' ? 'The computer wins' : 'A draw'
  const text = winner ? wordsFor(state, game.mills) : ''
  const does = game.does
  const who = does?.side === HUMAN ? 'You' : 'Computer'
  const told = !does ? 'New game.' : does.type === 'remove' ? `${who}: stone taken from ${nameOf(does.node)}.` : `${who}: ${does.from === null ? '' : `${nameOf(does.from)} to `}${nameOf(does.node)}${does.mill.length ? ', a mill' : ''}.`
  const todo = mustRemove ? 'A mill, take a blue stone' : placing ? 'Lay a stone' : pick >= 0 ? 'Choose a point' : flying ? 'Go to any free point' : 'Move a stone'
  const says = winner ? `${told} ${title}. ${text}` : mine ? `${told} ${todo}.` : told

  const act = useRef(start)
  act.current = start
  const rail = useMemo(() => <BoardTools at="rail" cols={1}><Button onClick={() => act.current()}>New game</Button></BoardTools>, [])
  const thumb = useMemo(() => (
    <BoardTools at="board" cols={1} end={ended}>{ended ? <Button variant="primary" onClick={() => act.current()}>Play again</Button> : <BoardTool Icon={RotateCcw} onClick={() => act.current()}>New game</BoardTool>}</BoardTools>
  ), [ended])
  const numbers = useMemo(() => [
    { label: 'Your stones', value: all.human },
    { label: 'Computer', value: all.ai },
  ], [all.human, all.ai])

  return (
    <GameShell
      title="Nine Men's Morris"
      goal="Three in a row take a stone. Leave the computer with two."
      category="Board"
      hue="#ffab5c"
      score={null}
      trackBest={false}
      status={ended ? (winner === 'human' ? 'won' : 'over') : 'playing'}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={start}
      ownEndScreen
      numbers={numbers}
      controls={CONTROLS}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      mobile={thumb}
      footer={rail}
    >
      <BoardTable
        look="linear-gradient(160deg, #c79a6a, #5f4552)"
        says={says}
        theirs={{ name: 'Computer', disc: BLUE, count: all.ai, active: !mine && !winner, note: !mine && !winner ? (mustRemove ? 'A mill, it takes one' : 'Thinking') : 'Blue stones' }}
        mine={{ name: 'You', disc: ORANGE, count: all.human, active: mine, note: mine ? todo : 'Orange stones' }}
        end={ended ? { won: winner === 'human', title, text, action: 'Play again', onAction: start } : null}
      >
        <Desk
          className="mm-board" box={BOX} spots={NODE_POS} reach={0.62} start={17} scene={scene} make={makeScene} state={shown}
          can={(i) => free.includes(i) || movable.includes(i)}
          near={(i) => (free.includes(i) ? 0.8 : 1)}
          onDown={press} onUp={release}
          label="Board of Nine Men's Morris, 24 points on three nested squares"
          name={(i) => `${nameOf(i)}, ${WORDS[board[i]]}${free.includes(i) ? (mustRemove ? ', you can take it' : ', you can go here') : movable.includes(i) ? ', can move' : ''}`}
        >
          <BoardText label="The board, from the top row down" rows={7} cols={7} cell={(r, c) => (ROWS[r][c] < 0 ? '' : WORDS[board[ROWS[r][c]]])} />
        </Desk>
      </BoardTable>
      {!begun && mine && !last && <StartHint low tap="Tap a shining point" keys="Click a shining point" />}
    </GameShell>
  )
}
