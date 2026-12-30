// Plays the board games of /codex against their computer, without a browser: how
// often does somebody win who sits down on Easy, Medium or Hard?
//
//   node scripts/test-boards.mjs [game or all] [games per level, 100] [level] [random, beginner, practised or strong]
//
// The player is a person, not an engine:
//   Easy    judges the board after each of its own moves and takes the best one. It does
//           not think of the answer. In one of ten turns it overlooks half of its moves.
//   Medium  also thinks of the answer (two moves ahead), overlooks in one of twenty.
//   Hard    its move, the answer, its next move, overlooks in one of twenty.
// Beside it somebody who makes any move that is allowed: if that is enough to win,
// winning means nothing.
// What it thinks of a board is written out below for each game, in words a beginner
// has read in the rules: more pieces, corners, lines that are nearly full.
//
// Nothing here looks at a clock: the computers count positions, so a slow PC gets
// the same figures as a fast one.
import * as four from '../src/pages/arcade/connect-four/engine.js'
import * as reversi from '../src/pages/arcade/reversi/engine.js'
import * as checkers from '../src/pages/arcade/checkers/engine.js'
import * as morris from '../src/pages/arcade/nine-mens-morris/engine.js'
import * as star from '../src/pages/arcade/chinese-checkers/engine.js'
import { DIFFICULTIES as FOUR } from '../src/pages/arcade/connect-four/rules.js'
import { DIFFICULTIES as REVERSI } from '../src/pages/arcade/reversi/rules.js'
import { DIFFICULTIES as CHECKERS } from '../src/pages/arcade/checkers/rules.js'
import { DIFFICULTIES as MORRIS } from '../src/pages/arcade/nine-mens-morris/rules.js'
import { DIFFICULTIES as STAR } from '../src/pages/arcade/chinese-checkers/rules.js'

const dice = (seed) => { let a = seed * 7919; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// Each game: start(first) a new state { turn: 'you' | 'its', … } · moves(s) what the side
// to move can do · play(s, m) the state after it · end(s) 'you', 'its', 'draw' or nothing
// worth(s) what the player thinks of a board, more is better for them
// answer(s, cfg, any) the computer's move
const FOURS = []
for (let i = 0; i < 42; i++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const r = Math.floor(i / 7) + 3 * dr, c = (i % 7) + 3 * dc; if (r < 6 && c >= 0 && c < 7) FOURS.push([0, 1, 2, 3].map((k) => i + k * (dr * 7 + dc))) }
const GAMES = {
  'connect-four': {
    levels: FOUR, both: true, // the computer may begin
    start: (first) => ({ board: four.emptyBoard(), turn: first }),
    moves: (s) => four.legalCols(s.board),
    play: (s, c) => { const board = s.board.slice(), who = s.turn === 'you' ? four.HUMAN : four.AI; board[four.idx(four.nextRow(board, c), c)] = who; return { board, turn: s.turn === 'you' ? 'its' : 'you', end: four.checkWin(board, who) ? s.turn : four.isDraw(board) ? 'draw' : null } },
    end: (s) => s.end,
    // Lines that can still become four, the fuller the better.
    worth: ({ board }) => FOURS.reduce((sum, line) => { let me = 0, it = 0; for (const i of line) { if (board[i] === four.HUMAN) me++; else if (board[i]) it++ } return me && it ? sum : sum + [0, 1, 5, 25, 0][me] - [0, 1, 5, 25, 0][it] }, 0),
    answer: ({ board }, cfg, any) => four.pickAiMove(board, cfg.aiDepth, cfg.slips, any()).move,
  },
  reversi: {
    levels: REVERSI,
    start: () => ({ board: reversi.makeBoard(), turn: 'you' }),
    moves: (s) => reversi.legalMoves(s.board, s.turn === 'you' ? reversi.BLACK : reversi.WHITE),
    play: (s, m) => {
      const me = s.turn === 'you', board = reversi.applyMove(s.board, m, me ? reversi.BLACK : reversi.WHITE), other = me ? reversi.WHITE : reversi.BLACK
      const turn = reversi.legalMoves(board, other).length ? (me ? 'its' : 'you') : s.turn
      return { board, turn, end: turn === s.turn && !reversi.legalMoves(board, me ? reversi.BLACK : reversi.WHITE).length ? (({ black, white }) => (black > white ? 'you' : white > black ? 'its' : 'draw'))(reversi.countDiscs(board)) : null }
    },
    end: (s) => s.end,
    // More stones, the corners, the edges, and nobody beside a free corner: as the rules say.
    worth: ({ board }) => {
      let v = 0
      board.forEach((x, i) => { if (x) { const r = Math.floor(i / 8), c = i % 8, edge = (r % 7 === 0) + (c % 7 === 0), sign = x === reversi.BLACK ? 1 : -1; v += sign * [1, 3, 20][edge]; const near = (r < 4 ? 0 : 56) + (c < 4 ? 0 : 7); if (near !== i && !board[near] && Math.abs(r - (r < 4 ? 0 : 7)) < 2 && Math.abs(c - (c < 4 ? 0 : 7)) < 2) v -= sign * 6 } })
      return v
    },
    answer: ({ board }, cfg, any) => reversi.pickAiMove(board, cfg.aiDepth, cfg, any()),
  },
  checkers: {
    levels: CHECKERS,
    start: () => ({ board: checkers.initialBoard(), turn: 'you', still: [] }),
    moves: (s) => checkers.legalMoves(s.board, s.turn === 'you' ? 'human' : 'ai', s.rules ?? { forcedCapture: true, multiJump: true }),
    play: (s, m) => ({ board: checkers.applyMove(s.board, m), turn: s.turn === 'you' ? 'its' : 'you', still: [...s.still, { king: checkers.isKing(s.board[m.from]), taken: m.captures }] }),
    end: (s) => (!GAMES.checkers.moves(s).length ? (s.turn === 'you' ? 'its' : 'you') : checkers.isDraw(s.still) ? 'draw' : null),
    // Pieces, a king for two, a little for every step forward. A piece of their own that
    // stands beside one of the other side with a free square behind it is as good as
    // gone, and whoever is ahead goes after the rest.
    worth: ({ board, turn }) => {
      const at = (r, c) => (r < 0 || c < 0 || r > 7 || c > 7 ? -1 : board[r * 8 + c]), mine = [], its = []
      let v = 0
      board.forEach((x, i) => {
        if (!x) return
        const r = Math.floor(i / 8), c = i % 8
        v += [0, 100 + 2 * (7 - r), 200, -100 - 2 * r, -200][x]
        if (x > 2) { its.push([r, c]); return }
        if (x === 2) mine.push([r, c])
        if (turn === 'its' && [[-1, -1], [-1, 1], [1, -1], [1, 1]].some(([a, b]) => { const by = at(r + a, c + b); return by > 2 && (by === 4 || a < 0) && at(r - a, c - b) === 0 })) v -= x === 2 ? 150 : 80
      })
      return v > 0 && its.length ? v - mine.reduce((sum, [r, c]) => sum + Math.min(...its.map(([a, b]) => Math.max(Math.abs(a - r), Math.abs(b - c)))), 0) : v
    },
    answer: ({ board }, cfg, any) => checkers.pickAiMove(board, cfg.aiDepth, cfg, any()),
  },
  'nine-mens-morris': {
    levels: MORRIS,
    start: () => ({ ...morris.initialState(MORRIS.Medium), quiet: 0, turn: 'you' }),
    moves: (s) => { const who = s.turn === 'you' ? morris.HUMAN : morris.AI; return s.mustRemove ? morris.removableNodes(s.board, s.mustRemove).map((node) => ({ type: 'remove', node })) : morris.legalActions(s, who) },
    play: (s, a) => {
      const who = s.turn === 'you' ? morris.HUMAN : morris.AI, was = { ...s, turn: who }, next = a.type === 'remove' ? morris.applyRemoval(was, a.node, who) : morris.applyAction(was, a, who)
      const end = next.winner ?? morris.checkTerminal(next), quiet = a.type === 'move' && !next.mustRemove ? s.quiet + 1 : 0
      return { ...next, quiet, turn: next.turn === morris.HUMAN ? 'you' : 'its', end: end === 'human' ? 'you' : end === 'ai' ? 'its' : quiet >= morris.DRAW_AFTER ? 'draw' : null }
    },
    end: (s) => s.end,
    // Stones, a mill that is about to be paid, and lines with two and a free point. A mill
    // that stands pays nothing more, one that was opened can close again: so the rules say.
    worth: (s) => 100 * (s.onBoard.human - s.onBoard.ai) + (s.mustRemove === morris.AI ? 90 : s.mustRemove ? -90 : 0) + morris.MILLS.reduce((v, line) => { const me = line.filter((i) => s.board[i] === morris.HUMAN).length, it = line.filter((i) => s.board[i] === morris.AI).length; return v + (me && it ? 0 : [0, 0, 10, 6][me] - [0, 0, 10, 6][it]) }, 0),
    answer: (s, cfg, any) => morris.pickAiMove({ ...s, turn: s.turn === 'you' ? morris.HUMAN : morris.AI, millWeight: cfg.phaseEval }, cfg.aiDepth, cfg.slips, any()),
  },
  'chinese-checkers': {
    levels: STAR, most: 12, // only the twelve moves that lead furthest are thought through
    start: () => ({ ...star.initialState(), turn: 'you', n: 0 }),
    moves: (s) => { const who = s.turn === 'you' ? star.HUMAN : star.AI; return s.board.reduce((l, v, i) => (v === who ? [...l, ...star.reachableFrom(s.board, i).map((m) => ({ from: i, ...m }))] : l), []) },
    play: (s, m) => { const next = star.applyMove(s, m.from, m.to, m.path); return { ...next, n: s.n + 1, turn: s.turn === 'you' ? 'its' : 'you', end: next.winner === 'human' ? 'you' : next.winner === 'ai' ? 'its' : s.n > 600 ? 'draw' : null } },
    end: (s) => s.end,
    // How far all marbles still have to go: to the free hole of the goal that is furthest
    // in. Those at home move on inwards to make room.
    worth: ({ board }) => far(board, star.AI) - far(board, star.HUMAN),
    answer: (s, cfg, any) => { const a = star.pickAiMove({ ...s, turn: star.AI }, star.AI, cfg.aiLookahead, Boolean(cfg.chainStyle), cfg.slips, any()); return a && { from: a.from, ...a.move } },
  },
}
const NODES = star.BOARD.nodes, apart = (a, b) => (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z)) / 2
function far(board, who) {
  const goal = star.goalOf(who), open = goal.filter((i) => board[i] === star.EMPTY).sort((a, b) => Math.abs(NODES[b].z) - Math.abs(NODES[a].z)), to = NODES[open[0] ?? goal[0]]
  return board.reduce((sum, v, i) => sum + (v !== who ? 0 : goal.includes(i) ? 0.25 * (8 - Math.abs(NODES[i].z)) : 3 + apart(NODES[i], to)), 0)
}

// The player. `deep`: how many moves ahead, their own included; 0 is any move at all.
function choose(game, s, deep, blind, any) {
  if (!deep) { const all = game.moves(s); return all[Math.floor(any() * all.length)] }
  const see = (list) => { if (!blind) return list; const some = list.filter(() => any() < 0.5); return some.length ? some : [list[Math.floor(any() * list.length)]] }
  const look = (now, left, low, high) => {
    const end = game.end(now)
    if (end) return end === 'you' ? 1e6 + left : end === 'its' ? -1e6 - left : 0
    if (!left) return game.worth(now)
    const you = now.turn === 'you'
    let list = see(game.moves(now)).map((m) => game.play(now, m))
    if (game.most && list.length > game.most) list = list.map((t) => [game.worth(t), t]).sort((a, b) => (you ? b[0] - a[0] : a[0] - b[0])).slice(0, game.most).map(([, t]) => t)
    let best = you ? -Infinity : Infinity
    for (const t of list) {
      const v = look(t, left - 1, low, high)
      if (you) { best = Math.max(best, v); low = Math.max(low, v) } else { best = Math.min(best, v); high = Math.min(high, v) }
      if (low >= high) break
    }
    return best
  }
  let top = -Infinity, best = []
  for (const m of see(game.moves(s))) {
    const v = look(game.play(s, m), deep - 1, top - 1e-9, Infinity)
    if (v > top) { top = v; best = [] }
    if (v === top) best.push(m)
  }
  return best[Math.floor(any() * best.length)]
}

// how many moves ahead, and in how many turns something is overlooked
const PLAYERS = { random: [0, 0], beginner: [1, 0.1], practised: [2, 0.05], strong: [3, 0.05] }
const LEVELS = { Easy: ['beginner', 80, 100], Medium: ['practised', 30, 70], Hard: ['strong', 1, 100], Master: ['strong', 1, 100] }
const WHO = { Easy: ['random', 'beginner', 'practised'], Medium: ['random', 'beginner', 'practised'], Hard: ['random', 'practised', 'strong'], Master: ['random', 'strong'] }

const [only = 'all', count = 100, oneLevel, oneWho] = process.argv.slice(2)
let failed = 0
const ok = (what, right) => { if (!right) failed++; console.log(`${right ? 'ok  ' : 'FAIL'} ${what}`) }

for (const [name, game] of Object.entries(GAMES)) {
  if (only !== 'all' && only !== name) continue
  for (const [level, cfg] of Object.entries(game.levels)) for (const first of game.both ? ['you', 'its'] : ['you']) {
    if (oneLevel && oneLevel !== level) continue
    const won = {}
    for (const who of WHO[level]) {
      if (oneWho && oneWho !== who) continue
      const [deep, slips] = PLAYERS[who], sums = { you: 0, its: 0, draw: 0 }
      let turns = 0, longest = 0
      for (let n = 1; n <= count; n++) {
        const any = dice(n)
        let s = game.start(first), end
        while (!(end = game.end(s))) {
          turns++
          if (s.turn === 'you') { s = game.play(s, choose(game, s, deep, any() < slips, any)); continue }
          const began = performance.now(), m = game.answer(s, cfg, any)
          longest = Math.max(longest, performance.now() - began)
          s = game.play(s, m)
        }
        sums[end]++
      }
      won[who] = (100 * sums.you) / count
      console.log(`     ${name}, ${level}${game.both ? `, ${first === 'you' ? 'the player' : 'the computer'} begins` : ''}: ${who} wins ${sums.you} of ${count}, ${sums.draw} drawn, ${Math.round(turns / count)} moves a game, its longest thought ${Math.round(longest)} ms`)
    }
    if (oneWho) continue
    const [who, least, most] = LEVELS[level]
    ok(`${name}, ${level}: the ${who} player wins ${least === most ? least : `${least} to ${most}`} of 100`, won[who] >= least && won[who] <= most)
    ok(`${name}, ${level}: any move at all is not enough`, won.random <= (level === 'Easy' ? 40 : 10) && won[who] > won.random)
  }
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
