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
//   tray    pieces beside the board: taken ones, or those still to be placed

import './board-table.css'

export const DISCS = {
  red:   { '--hi': '#ff9aa9', '--mid': '#e2364f', '--low': '#8d1127', '--edge': '#5f0a1a' },
  dark:  { '--hi': '#7d8797', '--mid': '#333b49', '--low': '#10141c', '--edge': '#05070b' },
  light: { '--hi': '#ffffff', '--mid': '#ece9e1', '--low': '#b9b3a5', '--edge': '#8b8474' },
  gold:  { '--hi': '#fff1c2', '--mid': '#f5b62c', '--low': '#b06a0c', '--edge': '#7a4505' },
  blue:  { '--hi': '#c3dcff', '--mid': '#3f86f4', '--low': '#1d3f96', '--edge': '#12296a' },
}

function Seat({ place, name, disc, note, active, count, tray }) {
  return (
    <div className="seat" data-place={place} data-active={active || undefined}>
      <div className="seat-in">
        <div className="seat-who">
          <p className="seat-name">{disc ? <i className="disc" style={disc} aria-hidden="true" /> : null}{name}</p>
          <p className="seat-note" role={place === 'mine' ? 'status' : undefined}>{note}</p>
        </div>
        {count != null ? <p className="seat-count">{count}</p> : null}
        {tray ? <div className="seat-tray" data-many={tray.discs.length > 12 || undefined} aria-label={tray.label} role="img">{tray.discs}</div> : null}
      </div>
    </div>
  )
}

/* A tray of `n` pieces of one colour. */
export const tray = (n, disc, label) => (n > 0 ? {
  label: `${n} ${label}`,
  discs: Array.from({ length: n }, (_, i) => <i key={i} className="disc" style={disc} />),
} : null)

export default function BoardTable({ look, theirs, mine, children }) {
  return (
    <div className="table-top" style={{ background: look }}>
      <Seat place="theirs" {...theirs} />
      {children}
      <Seat place="mine" {...mine} />
    </div>
  )
}

/* The buttons a player needs during a game. They stand in the rail on a wide
   screen (`footer`) and right at the board on a phone (`mobile`). */
export const BoardTools = ({ at, cols, children }) => (
  <div className="game-tools board-tools" data-at={at} style={cols ? { '--cols': cols } : undefined}>{children}</div>
)

/* A setting in the rail: its name, then the choices. */
export const RailSet = ({ label, cols, children }) => (
  <div className="rail-set" role="group" aria-label={label}>
    <p>{label}</p>
    <div className="game-tools" style={cols ? { '--cols': cols } : undefined}>{children}</div>
  </div>
)
