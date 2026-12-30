// Reversi (Othello): eight by eight squares, against the computer.
//
// reversi/engine.js is the game without a picture; the computer's search runs
// beside the page (think.worker.js). reversi/scene.js draws the pond, the slab
// and the stones, paint.js works out their material, creatures.js is what lives
// in the water and above it.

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
import { BLACK, EMPTY, N, WHITE, applyMove, countDiscs, legalMoves, makeBoard, nameOf, pickAiMove, wordsFor } from './reversi/engine'
import makeScene, { BOX, DROP_MS } from './reversi/scene'
import { CUSTOM_SCHEMA, DIFFICULTIES, RULES } from './reversi/rules'
import * as sounds from './reversi/sounds'

const CONTROLS = [
  { key: 'Click', label: 'Lay a stone on a grain of gold' },
  { key: '← ↑ → ↓', label: 'Choose a square', touch: false },
  { key: 'Space', label: 'Lay the stone', touch: false },
  { key: 'R', label: 'New game' },
]

const ANSWER_MS = 480 // no stone of the computer lies sooner
const SPOTS = Array.from({ length: N * N }, (_, i) => [(i % N) + 0.5, Math.floor(i / N) + 0.5])
const SLATE = { '--hi': '#8693a2', '--mid': '#39434f', '--low': '#151a20', '--edge': '#07090c' }
const PEARL = { '--hi': '#ffffff', '--mid': '#f3e9da', '--low': '#c6b59d', '--edge': '#8b7a63' }
const WORDS = { [EMPTY]: 'empty', [BLACK]: 'yours', [WHITE]: 'computer' }

const newGame = (id) => ({ id, board: makeBoard(), turn: BLACK, moves: [], over: false })

export default function Reversi() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('reversi'))
  const [customValues, setCustomValues] = useState(() => savedCustom('reversi', CUSTOM_SCHEMA))
  const cfg = useMemo(() => (difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty] || DIFFICULTIES.Medium), [difficulty, customValues])
  const depth = Math.max(1, Math.min(9, Math.round(cfg.aiDepth || 6)))

  const [game, setGame] = useState(() => newGame(1))
  const [passes, setPasses] = useState(null) // who has no move just now
  const [begun, setBegun] = useState(false)
  const [soundOn, toggleSound] = useSound()
  const scene = useRef(null), thinker = useRef(null)
  const { board, turn, moves, over } = game
  const { black, white, empty } = useMemo(() => countDiscs(board), [board])
  const last = moves.at(-1)
  const mine = turn === BLACK && !over
  const legal = useMemo(() => (mine ? legalMoves(board, BLACK) : []), [board, mine])
  const ended = useLater(over, 1500)

  useEffect(() => {
    const t = makeThinker(() => new Worker(new URL('./reversi/think.worker.js', import.meta.url), { type: 'module' }), pickAiMove)
    thinker.current = t
    t.wake()
    return () => t.close()
  }, [])

  const lay = useCallback((who, move) => setGame((g) => {
    const next = applyMove(g.board, move, who)
    return { ...g, board: next, turn: who === BLACK ? WHITE : BLACK, moves: [...g.moves, { who, i: move.i, flips: move.flips }], over: countDiscs(next).empty === 0 }
  }), [])

  const start = useCallback(() => { setPasses(null); setGame((g) => newGame(g.id + 1)) }, [])

  // Whose turn it is, and what happens when that side has no move.
  useEffect(() => {
    if (over) return undefined
    const other = turn === BLACK ? WHITE : BLACK
    if (legalMoves(board, turn).length) return undefined
    if (!legalMoves(board, other).length) { setGame((g) => ({ ...g, over: true })); return undefined }
    setPasses(turn)
    sounds.pass()
    if (turn === WHITE) { setGame((g) => ({ ...g, turn: BLACK })); return undefined }
    const t = setTimeout(() => { setPasses(null); setGame((g) => ({ ...g, turn: WHITE })) }, 900)
    return () => clearTimeout(t)
  }, [board, turn, over])
  useEffect(() => {
    if (passes !== WHITE) return undefined
    const t = setTimeout(() => setPasses(null), 1800)
    return () => clearTimeout(t)
  }, [passes])

  // The computer thinks while your stones are still turning. The dragonfly shows
  // where its search has got to, and the stone falls from there.
  useEffect(() => {
    if (over || turn !== WHITE || !legalMoves(board, WHITE).length) return undefined
    const began = performance.now()
    let off = false, timer = 0
    thinker.current.ask([board, depth, cfg, Math.random()], (i) => scene.current?.think(i)).then((move) => {
      if (off || !move) return
      scene.current?.think(move.i)
      timer = setTimeout(() => lay(WHITE, move), Math.max(0, ANSWER_MS - (calm.matches ? 0 : DROP_MS) - (performance.now() - began)))
    })
    return () => { off = true; clearTimeout(timer); thinker.current?.drop(); scene.current?.think(null) }
  }, [board, turn, over, depth, cfg, lay])

  const winner = black > white ? BLACK : white > black ? WHITE : EMPTY
  useEffect(() => {
    if (!over) return undefined
    const t = setTimeout(winner === BLACK ? sounds.won : winner === WHITE ? sounds.lost : sounds.drawn, 1100)
    return () => clearTimeout(t)
  }, [over, winner])

  const press = (i) => {
    if (ended) { start(); return }
    if (!mine) return
    const move = legal.find((m) => m.i === i)
    if (!move) { if (i >= 0 && board[i] === EMPTY && legal.length) sounds.cannot(); return }
    setBegun(true)
    setPasses(null)
    lay(BLACK, move)
  }

  const shown = useMemo(() => ({
    game: game.id, board, legal, mine, thinking: turn === WHITE && !over,
    move: last && { ...last, id: `${game.id}-${moves.length}` },
    thrown: { [BLACK]: moves.filter((m) => m.who === BLACK).length, [WHITE]: moves.filter((m) => m.who === WHITE).length },
    over: over ? { winner } : null,
  }), [game.id, board, legal, mine, turn, last, moves, over, winner])

  const title = winner === BLACK ? 'You win' : winner === WHITE ? 'The computer wins' : 'A draw'
  const text = over ? wordsFor(board, moves) : ''
  const told = last ? `${last.who === BLACK ? 'You' : 'Computer'}: ${nameOf(last.i)}, ${last.flips.length} turned.` : 'New game.'
  const says = over ? `${told} ${title}, ${black} to ${white}. ${text}` : passes === WHITE ? `${told} The computer has no move. Yours again.` : passes === BLACK ? `${told} You have no move.` : mine ? `${told} Your move.` : told

  const act = useRef(start)
  act.current = start
  const rail = useMemo(() => <BoardTools at="rail" cols={1}><Button onClick={() => act.current()}>New game</Button></BoardTools>, [])
  const thumb = useMemo(() => (
    <BoardTools at="board" cols={1} end={ended}>{ended ? <Button variant="primary" onClick={() => act.current()}>Play again</Button> : <BoardTool Icon={RotateCcw} onClick={() => act.current()}>New game</BoardTool>}</BoardTools>
  ), [ended])
  const numbers = useMemo(() => [
    { label: 'You', value: black },
    { label: 'Computer', value: white },
    { label: 'Free squares', value: empty },
  ], [black, white, empty])

  return (
    <GameShell
      title="Reversi"
      goal="Have more stones than the computer when the board is full."
      category="Board"
      hue="#6fe0b0"
      score={null}
      trackBest={false}
      status={ended ? (winner === BLACK ? 'won' : 'over') : 'playing'}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onRestart={start}
      ownEndScreen
      numbers={numbers}
      controls={CONTROLS}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      mobile={thumb}
      footer={rail}
    >
      <BoardTable
        look="linear-gradient(160deg, #2f8f95, #0b4a58)"
        says={says}
        theirs={{ name: 'Computer', disc: PEARL, count: white, active: !mine && !over, note: passes === WHITE ? 'No move, it passes' : !mine && !over && passes !== BLACK ? 'Thinking' : 'Pearl' }}
        mine={{ name: 'You', disc: SLATE, count: black, active: mine, note: passes === BLACK ? 'No move, you pass' : mine ? 'Your move' : 'Slate' }}
        end={ended ? { won: winner === BLACK, title: winner ? `${title}, ${Math.max(black, white)} to ${Math.min(black, white)}` : title, text, action: 'Play again', onAction: start } : null}
      >
        <Desk
          box={BOX} spots={SPOTS} reach={0.72} start={3 * N + 2} scene={scene} make={makeScene} state={shown}
          can={(i) => mine && legal.some((m) => m.i === i)}
          onUp={press}
          label="Board of Reversi, eight by eight squares"
          name={(i) => { const m = legal.find((x) => x.i === i); return `${nameOf(i)}, ${WORDS[board[i]]}${m ? `, turns ${m.flips.length}` : ''}` }}
        >
          <BoardText label="The board, from the top row down" rows={N} cols={N} cell={(r, c) => WORDS[board[r * N + c]]} />
        </Desk>
      </BoardTable>
      {!begun && mine && !last && <StartHint low tap="Tap a grain of gold to lay your stone" keys="Click a grain of gold to lay your stone" />}
    </GameShell>
  )
}
