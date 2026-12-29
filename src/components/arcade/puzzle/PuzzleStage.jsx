import './puzzle.css'

// A logic puzzle in the stage of GameShell: the board, and its PuzzleBar as a
// child. The board gets a box of exactly its own shape (`shape` is width over
// height), as large as the bar leaves, and measures itself against that box:
// 100cqw and 100cqh. Where the bar stands is up to puzzle.css.
export default function PuzzleStage({ board, shape = 1, className = '', children }) {
  return (
    <div className={`puzzle ${className}`} style={{ '--shape': shape }}>
      <div className="stage-board">{board}</div>
      {children}
    </div>
  )
}
