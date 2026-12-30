// What is written in the engine book, page by page. `id` is the page's anchor.
// Its numbers come from scripts/test-chess-engine.mjs.
import { Link } from 'react-router-dom'
import {
  AlphaBetaFigure, BoardFigure, CrownFigure, DeepeningFigure, DeltaFigure, KnightFigure, OrderFigure, PathFigure, QuietFigure, TableFigure,
} from './figures'

const CHAPTERS = [
  {
    id: 'board', title: 'A Board of 120 Squares', Figure: BoardFigure,
    text: 'The 64 squares lie inside a border of squares marked as off the board. A piece that would leave the board lands on such a mark, so one look at a square is enough. The border is two rows deep at the top and bottom because a knight jumps that far.',
  },
  {
    id: 'alpha-beta', title: 'Alpha-Beta Pruning', Figure: AlphaBetaFigure,
    text: 'Minimax search with alpha-beta cutoffs eliminates branches that cannot influence the final decision, searching deeper in less time.',
    more: 'One reply that refutes a move is enough. The engine does not ask whether another reply would refute it even better.',
  },
  {
    id: 'move-ordering', title: 'MVV-LVA Ordering', Figure: OrderFigure,
    text: 'Most Valuable Victim, Least Valuable Attacker: the capture of the dearest piece is searched first. When two pieces can take it, the cheaper one goes first.',
    more: 'The sooner a strong move is seen, the more of the others can be cut.',
  },
  {
    id: 'iterative-deepening', title: 'Iterative Deepening', Figure: DeepeningFigure,
    text: 'It searches one move deep, then two, then three. Each search begins with the best move of the one before. With the order of captures, that spares it 29 of every 100 positions.',
    more: 'Once four seconds have gone by it starts no deeper search and plays the best move it has.',
  },
  {
    id: 'quiescence-search', title: 'Quiescence Search', Figure: QuietFigure,
    text: 'At leaf nodes, continues searching all captures and promotions to resolve tactical sequences. Prevents the horizon effect — no more trading a rook for a bishop.',
    more: 'It follows such an exchange for up to eight moves.',
  },
  {
    id: 'delta-pruning', title: 'Delta Pruning', Figure: DeltaFigure,
    text: 'In quiescence, skips captures that cannot raise alpha even if the piece is won for free. On 240 test positions that saved 13 of every 100 and changed no score, though it can miss a move.',
    more: 'The margin on top of the captured piece is 200 points, two pawns.',
  },
  {
    id: 'piece-square-tables', title: 'Piece-Square Tables', Figure: TableFigure,
    text: 'Material counting + 6 positional tables (one per piece type) score each position. Knights love the centre, rooks the seventh row, and kings a corner at home.',
    more: 'This one is for the knight. In the corner it is worth half a pawn less.',
  },
]

const STEPS = [
  'List every legal move.',
  'Put captures and promotions first, the dearest piece at the top.',
  'Search one move deep, then two, then three.',
  'Follow every exchange until the board is quiet.',
  'Play the move with the best score.',
]

const contents = [...CHAPTERS.map((c) => [c.id, c.title]), ['one-move', 'From Position to Move'], ['your-move', 'Your Move']]

export const PAGES = [
  {
    id: 'how-it-picks', // the title page
    body: (
      <>
        <KnightFigure />
        <div className='bk-text'>
          <h2>How the engine <em className='text-grad'>picks a move</em></h2>
          <ol className='bk-contents'>
            {contents.map(([id, title], i) => <li key={id}><a href={`#${id}`}><span>{title}</span><span className='bk-dots' aria-hidden /><span><span className='sr-only'>page </span>{i + 2}</span></a></li>)}
          </ol>
        </div>
      </>
    ),
  },
  ...CHAPTERS.map(({ id, title, Figure, text, more }) => ({
    id,
    body: <><Figure /><div className='bk-text'><h3>{title}</h3><p>{text}</p>{more && <p>{more}</p>}</div></>,
  })),
  {
    id: 'one-move',
    body: <><PathFigure /><div className='bk-text'><h3>From Position to Move</h3><ol className='bk-steps'>{STEPS.map((s) => <li key={s}>{s}</li>)}</ol></div></>,
  },
  {
    id: 'your-move',
    body: (
      <>
        <CrownFigure />
        <div className='bk-text'>
          <h3>Your Move</h3>
          <p>The engine on the board below plays Black. Depth 1 answers at once, depth 4 thinks for longer. Beside the board you see how many positions it looked at and what it makes of yours.</p>
          <p className='bk-links'><a href='#engine'>Play it on the board below</a><Link to='/chess'>Puzzles and the big board</Link></p>
        </div>
      </>
    ),
  },
]
