// readInt — the whole number typed into a text field, or null.
//
// Number('') is 0, so a blank field would otherwise act as a real zero.
// The default range keeps values short enough to fit in a drawn cell.

export default function readInt(text, min = -9999, max = 9999) {
  const s = String(text ?? '').trim()
  const n = Number(s)
  return s !== '' && Number.isInteger(n) && n >= min && n <= max ? n : null
}
