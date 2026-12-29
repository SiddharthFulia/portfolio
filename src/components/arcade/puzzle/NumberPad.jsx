import { Button } from '../../ui'

// 1 to 9, notes and erase, for Kakuro and Sudoku: two rows, or three by three
// where there is the height. `left[d]` says how many of a digit are still to
// come; a digit with none left can't be used.
export default function NumberPad({ notes, onNotes, onDigit, onErase, disabled, left }) {
  return (
    <div role="group" aria-label="Number pad" className="number-pad" data-notes={notes ? '' : undefined}>
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
        <Button key={d} className="number-key" disabled={disabled || left?.[d] === 0} onClick={() => onDigit(d)} aria-label={`${notes ? 'Note' : 'Digit'} ${d}${left ? `, ${left[d]} left` : ''}`}>
          {d}{left && <small>{left[d] || ''}</small>}
        </Button>
      ))}
      <Button className="number-notes" variant={notes ? 'tonal' : 'secondary'} disabled={disabled} aria-pressed={notes} onClick={onNotes}>Notes</Button>
      <Button className="number-erase" disabled={disabled} onClick={onErase}>Erase</Button>
    </div>
  )
}
