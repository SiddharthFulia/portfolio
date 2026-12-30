// Checkers (English draughts): twelve pieces each, against the computer.
//
// checkers/engine.js is the game without a picture; the computer's search runs
// beside the page (think.worker.js). checkers/scene.js draws the garden table,
// the board and the pieces, paint.js works out their material.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw, Undo2 } from 'lucide-react'
import BoardTable, { BoardText, BoardTool, BoardTools, DISCS } from '../../components/arcade/BoardTable'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import Desk from '../../components/arcade/tabletop/Desk'
import { calm } from '../../components/arcade/tabletop/kit'
import makeThinker from '../../components/arcade/thinker'
import useGameKeys from '../../components/arcade/useGameKeys'
import useLater from '../../components/arcade/useLater'
import useSound from '../../components/arcade/useSound'
import { savedCustom, savedDifficulty, writeJSON } from '../../components/arcade/savedMode'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { Button } from '../../components/ui'
import { AI_KING, AI_MAN, EMPTY, HUMAN_KING, HUMAN_MAN, N, applyMove, countPieces, initialBoard, isDraw, isHuman, isKing, legalMoves, nameOf, pickAiMove, wordsFor } from './checkers/engine'
import makeScene, { BOX } from './checkers/scene'
import * as sounds from './checkers/sounds'

const RULES = [
  { heading: 'Goal', body: 'Take all pieces of the computer, or leave it without a move. You play the red pieces at the bottom, the computer the dark ones at the top. You move first.' },
  { heading: 'Moving', body: 'Pieces stand and move on the dark squares only. A plain piece goes one square forward at an angle. Click a piece and then a ring of light, or pull the piece there.' },
  { heading: 'Jumping', body: 'If a piece of the other side is next to yours and the square behind it is free, you jump over it and take it. Who can jump must jump: the pieces that can are lifted and have a ring. If the same piece can jump again after landing, it goes on in the same move.' },
  { heading: 'Two ways', body: 'Sometimes a piece can reach the same square by two ways. Click the first square of the way you want, then the last one.' },
  { heading: 'Kings', body: 'A piece that reaches the far row gets a second piece on top and a crown, and its move ends there. A king moves and jumps forward and back.' },
  { heading: 'A draw', body: 'When both sides have made 40 moves in which nothing was taken and only kings moved, the game is a draw.' },
  { heading: 'Taking a move back', body: 'Undo, or U, takes back your last move and the answer to it, as often as you like.' },
  { heading: 'How the computer plays', body: 'It tries every move, every answer to it, and so on. It counts the pieces, what a king is worth, how far the plain pieces have come and who holds the middle. While it thinks, the piece it likes best so far is lifted, and the great tit has a look at it.' },
  { heading: 'Difficulty', body: 'Easy looks 4 moves ahead and counts a king as 2 pieces, Medium 6 and 3, Hard 8 and 4. Custom lets you set both, whether you must jump, and whether one move may take several pieces.' },
]

const DIFFICULTIES = {
  Easy:   { aiDepth: 4, kingValue: 2, forcedCapture: true, multiJump: true },
  Medium: { aiDepth: 6, kingValue: 3, forcedCapture: true, multiJump: true },
  Hard:   { aiDepth: 8, kingValue: 4, forcedCapture: true, multiJump: true },
}

const CUSTOM_SCHEMA = {
  aiDepth:       { label: 'Looks ahead',               min: 3, max: 9, step: 1, default: 6 },
  kingValue:     { label: 'Worth of a king',           min: 2, max: 5, step: 1, default: 3 },
  forcedCapture: { label: 'You must jump',             min: 0, max: 1, step: 1, default: 1 },
  multiJump:     { label: 'Several jumps in one move', min: 0, max: 1, step: 1, default: 1 },
}

const CONTROLS = [
  { key: 'Click', label: 'Take a piece, then a ring of light' },
  { key: '← ↑ → ↓', label: 'Choose a square', touch: false },
  { key: 'Space', label: 'Take or put down', touch: false },
  { key: 'U', label: 'Undo', touch: false },
  { key: 'R', label: 'New game' },
]

const BOARDS = [{ key: 'wood', label: 'Wood' }, { key: 'stone', label: 'Stone' }, { key: 'crimson', label: 'Crimson' }]
const BOARD_KEY = 'codex.checkers.board'
const savedBoard = () => { try { const k = JSON.parse(localStorage.getItem(BOARD_KEY)); return BOARDS.some((b) => b.key === k) ? k : 'wood' } catch { return 'wood' } }

const ANSWER_MS = 260 // no piece of the computer starts sooner
const SPOTS = Array.from({ length: N * N }, (_, i) => [(i % N) + 0.5, Math.floor(i / N) + 0.5])
const WORDS = { [EMPTY]: 'empty', [HUMAN_MAN]: 'your piece', [HUMAN_KING]: 'your king', [AI_MAN]: 'computer', [AI_KING]: 'king of the computer' }
const RED = { ...DISCS.red, '--hi': '#ff8a74', '--mid': '#d8302a', '--low': '#8f1410' }
const DARK = { ...DISCS.dark, '--hi': '#8d7a6c', '--mid': '#3d3029', '--low': '#1a120e' }

const newGame = (id) => ({ id, board: initialBoard(), turn: 'human', moves: [], past: [], over: null })
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])

export default function Checkers() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('checkers'))
  const [customValues, setCustomValues] = useState(() => savedCustom('checkers', CUSTOM_SCHEMA))
  const cfg = useMemo(() => (difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty] || DIFFICULTIES.Medium), [difficulty, customValues])
  const rules = useMemo(() => ({ kingValue: cfg.kingValue ?? 3, forcedCapture: Boolean(cfg.forcedCapture ?? true), multiJump: Boolean(cfg.multiJump ?? true) }), [cfg])
  const depth = Math.max(3, Math.min(9, Math.round(cfg.aiDepth || 6)))

  const [game, setGame] = useState(() => newGame(1))
  const [pick, setPick] = useState({ from: -1, via: [] }) // the piece in your hand, and squares it has to pass
  const [kind, setKind] = useState(savedBoard)
  const [begun, setBegun] = useState(false)
  const [soundOn, toggleSound] = useSound()
  const scene = useRef(null), thinker = useRef(null)
  const { board, turn, moves, over } = game
  const { hMen, hKing, aMen, aKing } = useMemo(() => countPieces(board), [board])
  const yours = hMen + hKing, theirs = aMen + aKing
  const last = moves.at(-1)
  const mine = turn === 'human' && !over
  const legal = useMemo(() => (mine ? legalMoves(board, 'human', rules) : []), [board, mine, rules])
  const goals = useMemo(() => legal.filter((m) => m.from === pick.from && same(m.path.slice(0, pick.via.length), pick.via)), [legal, pick])
  const must = rules.forcedCapture && legal.some((m) => m.captures.length > 0)
  const ended = useLater(Boolean(over), 1500)

  useEffect(() => {
    const t = makeThinker(() => new Worker(new URL('./checkers/think.worker.js', import.meta.url), { type: 'module' }), pickAiMove)
    thinker.current = t
    t.wake()
    return () => t.close()
  }, [])
  useEffect(() => { if (kind !== savedBoard()) writeJSON(BOARD_KEY, kind) }, [kind])

  const go = useCallback((side, move, pulled) => {
    setPick({ from: -1, via: [] })
    setGame((g) => {
      const next = applyMove(g.board, move)
      return {
        ...g, board: next, turn: side === 'human' ? 'ai' : 'human', past: [...g.past, g],
        moves: [...g.moves, { side, from: move.from, path: move.path, taken: move.captures, crowned: move.becomesKing, king: isKing(g.board[move.from]), pulled }],
      }
    })
  }, [])
  const start = useCallback(() => { setPick({ from: -1, via: [] }); setGame((g) => newGame(g.id + 1)) }, [])
  // Back to your own last turn: stopping on the computer's would only play it again.
  const undo = useCallback(() => {
    setPick({ from: -1, via: [] })
    setGame((g) => { const back = g.past.findLast((p) => p.turn === 'human'); return back ? { ...back, over: null } : g })
  }, [])
  useGameKeys((k) => { if (k === 'u') undo() })

  // Who cannot move has lost.
  useEffect(() => {
    if (over) return
    if (!legalMoves(board, turn, rules).length) setGame((g) => ({ ...g, over: turn === 'human' ? 'ai' : 'human' }))
    else if (isDraw(moves)) setGame((g) => ({ ...g, over: 'draw' }))
  }, [board, turn, over, rules, moves])

  // The computer thinks while your piece is still on its way.
  useEffect(() => {
    if (over || turn !== 'ai' || isDraw(moves) || !legalMoves(board, 'ai', rules).length) return undefined
    const began = performance.now()
    let off = false, timer = 0
    thinker.current.ask([board, depth, rules], (i) => scene.current?.think(i)).then((move) => {
      if (off || !move) return
      scene.current?.think(move.from)
      timer = setTimeout(() => go('ai', move), Math.max(calm.matches ? 0 : scene.current?.left ?? 0, ANSWER_MS - (performance.now() - began), 0))
    })
    return () => { off = true; clearTimeout(timer); thinker.current?.drop(); scene.current?.think(null) }
  }, [board, turn, over, depth, rules, moves, go])

  useEffect(() => {
    if (!over) return undefined
    const t = setTimeout(over === 'human' ? sounds.won : over === 'ai' ? sounds.lost : sounds.drawn, 1000)
    return () => clearTimeout(t)
  }, [over])

  const refuse = (i) => { sounds.cannot(); scene.current?.no(i) }
  const press = (i) => {
    if (!mine || i < 0 || !isHuman(board[i])) return
    if (!legal.some((m) => m.from === i)) { refuse(i); return }
    if (i !== pick.from) { sounds.lift(); setPick({ from: i, via: [] }) }
  }
  const release = (i, dragged) => {
    if (ended) { start(); return }
    if (!mine || pick.from < 0 || i < 0 || i === pick.from) return
    const move = goals.find((m) => m.path.at(-1) === i)
    if (move) { setBegun(true); go('human', move, dragged); return }
    if (goals.some((m) => m.path[pick.via.length] === i)) { sounds.lift(); setPick((p) => ({ ...p, via: [...p.via, i] })); return }
    if (board[i] === EMPTY) { sounds.cannot(); if (!dragged) setPick({ from: -1, via: [] }) }
  }

  const shown = useMemo(() => ({
    game: game.id, board, kind, mine, must, pick: pick.from, moves: pick.from < 0 ? legal : goals, thinking: turn === 'ai' && !over,
    move: last && { ...last, id: `${game.id}-${moves.length}` }, over: over ? { winner: over } : null,
  }), [game.id, board, kind, mine, must, pick.from, legal, goals, turn, last, moves.length, over])

  const title = over === 'human' ? 'You win' : over === 'ai' ? 'The computer wins' : 'A draw'
  const text = over ? wordsFor(board, moves, over) : ''
  const told = last ? `${last.side === 'human' ? 'You' : 'Computer'}: ${nameOf(last.from)} to ${nameOf(last.path.at(-1))}${last.taken.length ? `, ${last.taken.length} taken` : ''}${last.crowned ? ', crowned' : ''}.` : 'New game.'
  const says = over ? `${told} ${title}. ${text}` : mine ? `${told} ${must ? 'You have to jump.' : 'Your move.'}` : told

  const act = useRef({})
  act.current = { start, undo }
  const back = !game.past.length
  const rail = useMemo(() => (
    <>
      <BoardTools at="rail"><Button onClick={() => act.current.undo()} disabled={back}>Undo</Button><Button onClick={() => act.current.start()}>New game</Button></BoardTools>
      <div className="rail-set">
        <p aria-hidden="true">Board</p>
        <CategoryRail small label="Board" cell={52} value={kind} onChange={setKind} options={BOARDS} />
      </div>
    </>
  ), [back, kind])
  const thumb = useMemo(() => (
    <BoardTools at="board" cols={ended ? 1 : 2} end={ended}>
      {ended ? <Button variant="primary" onClick={() => act.current.start()}>Play again</Button> : (
        <><BoardTool Icon={Undo2} onClick={() => act.current.undo()} disabled={back}>Undo</BoardTool><BoardTool Icon={RotateCcw} onClick={() => act.current.start()}>New game</BoardTool></>
      )}
    </BoardTools>
  ), [ended, back])
  const numbers = useMemo(() => [{ label: 'Your pieces', value: yours }, { label: 'Computer', value: theirs }], [yours, theirs])

  return (
    <GameShell
      title="Checkers"
      goal="Take all pieces of the computer, or leave it no move."
      category="Board"
      hue="#f0a03c"
      score={null}
      trackBest={false}
      status={ended ? (over === 'human' ? 'won' : 'over') : 'playing'}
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
        look="linear-gradient(160deg, #f6e6bf, #d9bd86)"
        says={says}
        theirs={{ name: 'Computer', disc: DARK, count: theirs, active: turn === 'ai' && !over, note: turn === 'ai' && !over ? 'Thinking' : 'Dark pieces' }}
        mine={{ name: 'You', disc: RED, count: yours, active: mine, note: !mine ? 'Red pieces' : pick.from >= 0 ? 'Choose where to' : must ? 'You have to jump' : 'Your move' }}
        end={ended ? { won: over === 'human', title, text, action: 'Play again', onAction: start } : null}
      >
        <Desk
          box={BOX} spots={SPOTS} reach={0.72} start={5 * N + 2} scene={scene} make={makeScene} state={shown}
          can={(i) => mine && (legal.some((m) => m.from === i) || goals.some((m) => m.path.includes(i)))}
          near={(i) => ((Math.floor(i / N) + i) % 2 ? 1 : 1.5)}
          onDown={press} onUp={release}
          label="Board of Checkers, eight by eight squares"
          name={(i) => `${nameOf(i)}, ${WORDS[board[i]]}${goals.some((m) => m.path.at(-1) === i) ? ', you can go here' : legal.some((m) => m.from === i) ? ', can move' : ''}`}
        >
          <BoardText label="The board, from the top row down" rows={N} cols={N} cell={(r, c) => WORDS[board[r * N + c]]} />
        </Desk>
      </BoardTable>
      {!begun && mine && !last && <StartHint tap={pick.from < 0 ? 'Tap a red piece' : 'Tap a ring of light'} keys={pick.from < 0 ? 'Click a red piece' : 'Click a ring of light'} />}
    </GameShell>
  )
}
