// Chinese Checkers: ten marbles each across a star of 121 holes, against the
// computer or a second player on the same screen.
//
// chinese-checkers/engine.js is the game without a picture; the computer's search
// runs beside the page (think.worker.js). chinese-checkers/scene.js draws the
// night, the star and the marbles, paint.js works out their material.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import BoardTable, { BoardText, BoardTools } from '../../components/arcade/BoardTable'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import Desk from '../../components/arcade/tabletop/Desk'
import { calm } from '../../components/arcade/tabletop/kit'
import makeThinker from '../../components/arcade/thinker'
import useLater from '../../components/arcade/useLater'
import useSound from '../../components/arcade/useSound'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { Button } from '../../components/ui'
import { AI, EMPTY, HUMAN, ROWS, applyMove, homeCount, initialState, nameOf, pickAiMove, reachableFrom, wordsFor } from './chinese-checkers/engine'
import { SPACING, nearestHole } from './chinese-checkers/nearest'
import makeScene, { BOX, SPOTS } from './chinese-checkers/scene'
import * as sounds from './chinese-checkers/sounds'
import './chinese-checkers.css'

const RULES = [
  { heading: 'Goal', body: 'Bring all ten of your marbles into the point of the star across from you, before the other side has done the same. You play the blue marbles at the bottom and begin; your goal is the point at the top.' },
  { heading: 'A step', body: 'Move a marble into a free hole right beside it. Click the marble and then a shining hole, or pull it there.' },
  { heading: 'Jumps', body: 'Or jump over a marble next to it, yours or not, into the free hole straight behind. From there the marble may jump on in the same move, as often as it can. Holes you reach with a step shine white, holes you reach with jumps shine gold. No marble is ever taken.' },
  { heading: 'Marbles left behind', body: 'If the other side leaves marbles standing in your goal, fill the holes around them: the goal counts when it is full and more than half of its marbles are yours.' },
  { heading: 'Home is home', body: 'A marble that has come into its goal may still move inside it, but not leave it. Every marble that comes home lights a star beside the board.' },
  { heading: 'Two players', body: 'With "2 players" you share the screen: blue moves first, then red.' },
  { heading: 'How the computer plays', body: 'It looks at every move of every marble and counts how much nearer it brings the marble, and what a jump is worth. From Medium on it also counts your best answer. The comet flies to the hole it is looking at.' },
  { heading: 'Difficulty', body: 'Easy takes one of its three best moves. Medium weighs its 6 best against your best answer, Hard 12 and Master 18. Hard and Master like long rows of jumps, and the holes have four tones: jumps always end on the tone they started from. Custom lets you set all of it.' },
]

const DIFFICULTIES = {
  Easy:   { aiLookahead: 1, chainStyle: 0, hexColorMode: false },
  Medium: { aiLookahead: 2, chainStyle: 0, hexColorMode: false },
  Hard:   { aiLookahead: 3, chainStyle: 1, hexColorMode: true  },
  Master: { aiLookahead: 4, chainStyle: 1, hexColorMode: true  },
}

const MODES = [...Object.keys(DIFFICULTIES), 'Custom']

const CUSTOM_SCHEMA = {
  aiLookahead:  { label: 'How good it is',            min: 1, max: 4, step: 1, default: 2 },
  chainStyle:   { label: 'It likes long jumps',       min: 0, max: 1, step: 1, default: 1 },
  hexColorMode: { label: 'Holes in four tones',       min: 0, max: 1, step: 1, default: 0 },
}

const CONTROLS = [
  { key: 'Click', label: 'Take a marble, then a shining hole' },
  { key: '← ↑ → ↓', label: 'Choose a hole', touch: false },
  { key: 'Space', label: 'Take or put down', touch: false },
  { key: 'R', label: 'New game' },
]

const ANSWER_MS = 330 // no marble of the computer starts sooner
const BLUE = { '--hi': '#d8f4ff', '--mid': '#45b4f2', '--low': '#0f4aa0', '--edge': '#06215a' }
const RED = { '--hi': '#ffd9d2', '--mid': '#f0465c', '--low': '#8c0a28', '--edge': '#460414' }
const COLS = 13

const newGame = (id) => ({ id, state: initialState(), step: 0, move: null, moves: [] })

export default function ChineseCheckers() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('chinese-checkers', 'Medium', MODES))
  const [customValues, setCustomValues] = useState(() => savedCustom('chinese-checkers', CUSTOM_SCHEMA))
  const cfg = useMemo(() => (difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty] || DIFFICULTIES.Medium), [difficulty, customValues])
  const depth = Math.max(1, Math.min(4, Math.round(cfg.aiLookahead || 2)))
  const chains = Boolean(cfg.chainStyle), tints = Boolean(cfg.hexColorMode)

  const [game, setGame] = useState(() => newGame(1))
  const [vsAI, setVsAI] = useState(true)
  const [pick, setPick] = useState(-1)
  const [begun, setBegun] = useState(false)
  const [soundOn, toggleSound] = useSound()
  const scene = useRef(null), thinker = useRef(null)
  const { state, moves } = game
  const { board, turn, winner } = state
  const mine = !winner && (!vsAI || turn === HUMAN)
  const goals = useMemo(() => new Map(mine && pick >= 0 ? reachableFrom(board, pick).map((m) => [m.to, m]).reverse() : []), [mine, pick, board])
  const movable = useMemo(() => new Set(mine ? board.reduce((l, v, i) => (v === turn && reachableFrom(board, i).length ? [...l, i] : l), []) : []), [mine, board, turn])
  const home = useMemo(() => ({ [HUMAN]: homeCount(board, HUMAN), [AI]: homeCount(board, AI) }), [board])
  const ended = useLater(Boolean(winner), 1700)

  useEffect(() => {
    const t = makeThinker(() => new Worker(new URL('./chinese-checkers/think.worker.js', import.meta.url), { type: 'module' }), pickAiMove)
    thinker.current = t
    t.wake()
    return () => t.close()
  }, [])

  const go = useCallback((from, m, pulled) => {
    setPick(-1)
    setGame((g) => {
      const side = g.state.board[from], move = { side, path: m.path, hops: m.isJump ? m.path.length - 1 : 0, pulled }
      return { ...g, state: applyMove(g.state, from, m.to, m.path), step: g.step + 1, move, moves: [...g.moves, { side, hops: move.hops }] }
    })
  }, [])
  const start = useCallback(() => { setPick(-1); setGame((g) => newGame(g.id + 1)) }, [])

  // The computer thinks while your marble is still on its way.
  useEffect(() => {
    if (!vsAI || winner || turn !== AI) return undefined
    const began = performance.now()
    let off = false, timer = 0
    thinker.current.ask([state, AI, depth, chains], (m) => scene.current?.think(m)).then((best) => {
      if (off || !best) return
      scene.current?.think({ from: best.from, to: best.move.to })
      timer = setTimeout(() => go(best.from, best.move), Math.max(calm.matches ? 0 : scene.current?.left ?? 0, ANSWER_MS - (performance.now() - began), 0))
    })
    return () => { off = true; clearTimeout(timer); thinker.current?.drop(); scene.current?.think(null) }
  }, [state, turn, winner, vsAI, depth, chains, go])

  const youWon = winner && (winner === 'human' || !vsAI)
  useEffect(() => {
    if (!winner) return undefined
    const t = setTimeout(youWon ? sounds.won : sounds.lost, 1000)
    return () => clearTimeout(t)
  }, [winner, youWon])

  // What a press can mean: a marble that can move, or a hole it can reach. On a
  // phone the holes are close together, so the nearest of those is taken.
  const holes = useMemo(() => SPOTS.map(([x, y], i) => ({ x: x * SPACING, y: y * SPACING, use: !mine ? null : goals.has(i) ? 'land' : movable.has(i) ? 'move' : board[i] === turn ? 'stuck' : null })), [mine, goals, movable, board, turn])
  const find = (x, y) => nearestHole(holes, x * SPACING, y * SPACING)

  const press = (i) => {
    if (!mine || i < 0 || board[i] !== turn) return
    if (!movable.has(i)) { sounds.cannot(); scene.current?.no(i); return }
    if (i !== pick) { sounds.lift(); setPick(i) }
  }
  const release = (i, dragged) => {
    if (ended) { start(); return }
    if (!mine || pick < 0 || i < 0 || i === pick) return
    if (goals.has(i)) { setBegun(true); go(pick, goals.get(i), dragged) } else if (board[i] === EMPTY) sounds.cannot()
  }

  const shown = useMemo(() => ({
    game: game.id, step: game.step, board, move: game.move, mine, turn, pick, goals, movable, home, tints, begun: begun || game.step > 0, computer: vsAI,
    over: winner ? { winner: winner === 'human' ? HUMAN : AI } : null,
  }), [game.id, game.step, game.move, board, mine, turn, pick, goals, movable, home, tints, begun, vsAI, winner])

  const names = vsAI ? { [HUMAN]: 'You', [AI]: 'Computer' } : { [HUMAN]: 'Blue', [AI]: 'Red' }
  const title = !winner ? '' : vsAI ? (winner === 'human' ? 'You win' : 'The computer wins') : `${winner === 'human' ? 'Blue' : 'Red'} wins`
  const text = winner ? wordsFor(moves, ...(winner === 'human' ? [HUMAN, home[HUMAN], home[AI]] : [AI, home[AI], home[HUMAN]])) : ''
  const move = game.move
  const told = !move ? 'New game.' : `${names[move.side]}: ${nameOf(move.path[0])} to ${nameOf(move.path.at(-1)).toLowerCase()}${move.hops ? `, ${move.hops} ${move.hops === 1 ? 'jump' : 'jumps'}` : ''}.`
  const todo = pick >= 0 ? 'Choose a shining hole' : 'Your move'
  const says = winner ? `${told} ${title}. ${text}` : `${told}${mine ? (vsAI ? ' Your move.' : ` ${names[turn]} moves.`) : ''}`
  const words = { [EMPTY]: 'free', [HUMAN]: vsAI ? 'yours' : 'blue', [AI]: vsAI ? 'computer' : 'red' }

  const act = useRef({})
  act.current = { start, players: (k) => { setVsAI(k === 'ai'); start() } }
  const players = useMemo(() => (
    <CategoryRail
      small label="Players" cell={52} className="cc-players"
      value={vsAI ? 'ai' : 'two'} onChange={(k) => act.current.players(k)}
      options={[{ key: 'ai', label: 'Computer' }, { key: 'two', label: '2 players' }]}
    />
  ), [vsAI])
  const rail = useMemo(() => (
    <>
      <BoardTools at="rail" cols={1}><Button onClick={() => act.current.start()}>New game</Button></BoardTools>
      <div className="rail-set"><p aria-hidden="true">Players</p>{players}</div>
    </>
  ), [players])
  const thumb = useMemo(() => (
    <BoardTools at="board" cols={ended ? 1 : 3} end={ended}>
      {ended ? <Button variant="primary" onClick={() => act.current.start()}>Play again</Button> : <><Button onClick={() => act.current.start()}>New game</Button>{players}</>}
    </BoardTools>
  ), [ended, players])
  const numbers = useMemo(() => [{ label: `${names[HUMAN]} home`, value: `${home[HUMAN]}/10` }, { label: `${names[AI]} home`, value: `${home[AI]}/10` }], [names[HUMAN], names[AI], home]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <GameShell
      title="Chinese Checkers"
      goal="Bring your ten marbles to the point across, first."
      category="Board"
      hue="#7cc4ff"
      score={null}
      trackBest={false}
      status={ended ? (youWon ? 'won' : 'over') : 'playing'}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={start}
      ownEndScreen
      numbers={numbers}
      controls={CONTROLS}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      difficultyModes={MODES}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      mobile={thumb}
      footer={rail}
    >
      <BoardTable
        look="linear-gradient(180deg, #0a1238, #152a6c)"
        says={says}
        theirs={{ name: names[AI], disc: RED, count: home[AI], active: turn === AI && !winner, note: turn === AI && !winner ? (vsAI ? 'Thinking' : todo) : 'of 10 home' }}
        mine={{ name: names[HUMAN], disc: BLUE, count: home[HUMAN], active: turn === HUMAN && !winner, note: turn === HUMAN && !winner ? todo : 'of 10 home' }}
        end={ended ? { won: youWon, title, text, action: 'Play again', onAction: start } : null}
      >
        <Desk
          box={BOX} spots={SPOTS} find={find} start={ROWS[13][1]} scene={scene} make={makeScene} state={shown}
          can={(i) => movable.has(i) || goals.has(i)}
          onDown={press} onUp={release}
          label="Star board of Chinese Checkers, 121 holes in 17 rows"
          name={(i) => `${nameOf(i)}, ${words[board[i]]}${goals.has(i) ? (goals.get(i).isJump ? ', you can jump here' : ', you can step here') : movable.has(i) ? ', can move' : ''}`}
        >
          <BoardText label="The board, from the top row down" rows={17} cols={COLS} cell={(r, c) => (ROWS[r][c] === undefined ? '' : words[board[ROWS[r][c]]])} />
        </Desk>
      </BoardTable>
      {!begun && mine && !move && <StartHint tap={pick < 0 ? 'Tap a blue marble' : 'Tap a shining hole'} keys={pick < 0 ? 'Click a blue marble' : 'Click a shining hole'} />}
    </GameShell>
  )
}
