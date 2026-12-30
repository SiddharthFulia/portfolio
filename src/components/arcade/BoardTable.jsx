// The table a board game is played on. It fills the stage, the board on it is
// as large as the stage allows, and the two players sit in the room that is
// left: beside the board on a wide stage, above and below it on a phone.
//
//   <BoardTable look="…a css background…" theirs={{ name: 'AI', … }} mine={{ name: 'You', … }}>
//     <div data-board style={fitBoard(1, 1)}>…</div>
//   </BoardTable>
//
// A player: { name, disc, note, active, count, tray }
//   disc    the colours of the player's pieces, see DISCS
//   note    what is going on on that side: 'Your move', 'Thinking…'
//   active  it is this player's turn
//   count   a number that belongs to the player, e.g. discs on the board
//   tray    pieces beside the board: taken ones, or those still to be placed;
//           tray() lays them in a row, piles() stacks them on the table
//
// What a game may add, all of it optional:
//   says      a sentence for screen readers after every move: 'Computer: column
//             3. Your move.' The notes at the seats are then not read out.
//   end       the result as a strip over the top of the table, so the last
//             position stays in sight: { won, title, text, action, onAction }.
//             On a phone the button belongs to the thumb: <BoardTools end …>
//   standing  the board stands on the table and is seen from the front: the
//             ground is below it and the players' pieces lie beside its foot
//   <BoardText>    the whole board as a table of words, for screen readers
//   <BoardTool>    a button with a picture, for <BoardTools>
//   discs()        a player's wins as discs, for the `numbers` of GameShell

import { Button } from '../ui'
import './board-table.css'

export const DISCS = {
  red:   { '--hi': '#ff9aa9', '--mid': '#e2364f', '--low': '#8d1127', '--edge': '#5f0a1a' },
  dark:  { '--hi': '#7d8797', '--mid': '#333b49', '--low': '#10141c', '--edge': '#05070b' },
  light: { '--hi': '#ffffff', '--mid': '#ece9e1', '--low': '#b9b3a5', '--edge': '#8b8474' },
  gold:  { '--hi': '#fff1c2', '--mid': '#f5b62c', '--low': '#b06a0c', '--edge': '#7a4505' },
  blue:  { '--hi': '#c3dcff', '--mid': '#3f86f4', '--low': '#1d3f96', '--edge': '#12296a' },
}

function Seat({ place, name, disc, note, active, count, tray, silent }) {
  return (
    <div className="seat" data-place={place} data-active={active || undefined}>
      <div className="seat-in">
        <div className="seat-who">
          <p className="seat-name">{disc ? <i className="disc" style={disc} aria-hidden="true" /> : null}{name}</p>
          <p className="seat-note" role={place === 'mine' && !silent ? 'status' : undefined}>{note}</p>
        </div>
        {count != null ? <p className="seat-count">{count}</p> : null}
        {tray ? <div className="seat-tray" data-many={tray.discs.length > 12 || undefined} data-piles={tray.piles} aria-label={tray.label} role="img">{tray.discs}</div> : null}
      </div>
    </div>
  )
}

/* A tray of `n` pieces of one colour. */
export const tray = (n, disc, label) => (n > 0 ? {
  label: `${n} ${label}`,
  discs: Array.from({ length: n }, (_, i) => <i key={i} className="disc" style={disc} />),
} : null)

/* The same as piles lying on the table, seven to a pile. The one beside the
   board goes down first. */
const HIGH = 7
export const piles = (n, disc, label) => (n > 0 ? {
  label: `${n} ${label}`,
  piles: '',
  discs: (
    <svg viewBox="0 0 204 86" style={disc}>
      <defs>
        <linearGradient id={`pile${disc['--mid'].slice(1)}`} x1="0" x2="1"><stop offset="0" stopColor="var(--mid)" /><stop offset="0.28" stopColor="var(--hi)" /><stop offset="0.6" stopColor="var(--mid)" /><stop offset="1" stopColor="var(--low)" /></linearGradient>
      </defs>
      {Array.from({ length: Math.ceil(n / HIGH) }, (_, p) => {
        const many = Math.min(HIGH, n - p * HIGH), x = 4 + p * 66
        const at = (i) => `translate(${x + ((i * 7 + p * 3) % 5) - 2} ${66 - i * 8})`
        return (
          <g key={p}>
            <ellipse cx={x + 36} cy="76" rx="36" ry="9" fill="#000" opacity="0.4" />
            {Array.from({ length: many }, (_, i) => (
              <g key={i} transform={at(i)}>
                <path d="M0 0v8a30 9.5 0 0 0 60 0V0z" fill={`url(#pile${disc['--mid'].slice(1)})`} />
                <path d="M0 8a30 9.5 0 0 0 60 0" fill="none" stroke="var(--edge)" strokeWidth="1.6" />
                <ellipse cx="30" rx="30" ry="9.5" fill="var(--mid)" />
              </g>
            ))}
            <g transform={at(many - 1)}>
              <ellipse cx="30" rx="29" ry="8.8" fill="var(--hi)" opacity="0.45" />
              <ellipse cx="30" cy="0.5" rx="19" ry="5.5" fill="var(--mid)" stroke="var(--low)" strokeWidth="1.3" />
            </g>
          </g>
        )
      })}
    </svg>
  ),
} : null)

/* Wins as discs instead of a number: `numbers={[discs('You won', 2, 3, DISCS.gold), …]}`.
   `of` is how many places there are; GamePanel writes a number from seven on. */
const icons = new Map()
const iconOf = (disc) => {
  if (!icons.has(disc)) icons.set(disc, ({ size, 'data-off': off }) => <i className="disc win-disc" data-off={off} style={{ ...disc, fontSize: size }} aria-hidden="true" />)
  return icons.get(disc)
}
export const discs = (label, value, of, disc) => ({ label, value, of, Icon: iconOf(disc) })

/* The board in words. `cell(r, c)` says what is there: 'empty', 'yours', … */
export const BoardText = ({ label, rows, cols, cell }) => (
  <table className="sr-only">
    <caption>{label}</caption>
    <tbody>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r}><th scope="row">Row {r + 1}</th>{Array.from({ length: cols }, (_, c) => <td key={c}>{cell(r, c)}</td>)}</tr>
      ))}
    </tbody>
  </table>
)

const End = ({ won, title, text, action, onAction }) => (
  <div className="table-end" data-won={won || undefined}>
    <div><h2>{title}</h2><p>{text}</p></div>
    <Button variant="primary" size="large" onClick={onAction}>{action}</Button>
  </div>
)

export default function BoardTable({ look, standing, says, end, theirs, mine, children }) {
  const silent = says !== undefined
  return (
    <div className="table-top" style={{ background: look }} data-standing={standing || undefined}>
      <Seat place="theirs" {...theirs} silent={silent} />
      {children}
      <Seat place="mine" {...mine} silent={silent} />
      {end ? <End {...end} /> : null}
      {silent ? <p className="sr-only" role="status">{says}</p> : null}
    </div>
  )
}

/* The buttons a player needs during a game. They stand in the rail on a wide
   screen (`footer`) and right at the board on a phone (`mobile`). With `end`
   they stay when the game is over, for the button to the next one. */
export const BoardTools = ({ at, cols, end, children }) => (
  <div className="game-tools board-tools" data-at={at} data-end={end || undefined} style={cols ? { '--cols': cols } : undefined}>{children}</div>
)

/* One of them: a picture, a short word, and `on` for something that is on or off. */
export const BoardTool = ({ Icon, on, children, ...rest }) => (
  <Button variant={on ? 'tonal' : 'secondary'} className="board-tool" aria-pressed={on} {...rest}>
    <Icon size={18} aria-hidden="true" />{children}
  </Button>
)

/* A setting in the rail: its name, then the choices. */
export const RailSet = ({ label, cols, children }) => (
  <div className="rail-set" role="group" aria-label={label}>
    <p>{label}</p>
    <div className="game-tools" style={cols ? { '--cols': cols } : undefined}>{children}</div>
  </div>
)
