import { Button } from '../../../components/ui'

// 1 to 9, notes and erase. Under the board on a phone, beside it on a wide screen.
export default function Pad({ wide, notes, onNotes, onDigit, onErase, disabled }) {
  const digit = (d) => <Button key={d} className="kk-key" disabled={disabled} onClick={() => onDigit(d)} aria-label={notes ? `Note ${d}` : `Digit ${d}`}>{d}</Button>
  const more = [
    <Button key="notes" className="kk-word" variant={notes ? 'tonal' : 'secondary'} disabled={disabled} aria-pressed={notes} onClick={onNotes}>Notes</Button>,
    <Button key="erase" className="kk-word" disabled={disabled} onClick={onErase}>Erase</Button>,
  ]
  return (
    <div role="group" aria-label="Number pad" className={wide ? 'kk-pad kk-pad-wide' : 'kk-pad'} data-notes={notes ? '' : undefined}>
      {wide ? [...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(digit), ...more] : [...[1, 2, 3, 4, 5].map(digit), more[0], ...[6, 7, 8, 9].map(digit), more[1]]}
    </div>
  )
}
