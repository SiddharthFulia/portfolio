import { signs } from '../scene/words'

// The texts of a problem file: `code` and **bold**, code inside bold too, everything else as it is.
export default function Rich({ children }) {
  return String(children).split(/(`[^`]*`|\*\*[^*]*\*\*)/).map((part, i) => (i % 2 === 0 ? signs(part) : part[0] === '`' ? <code key={i}>{part.slice(1, -1)}</code> : <strong key={i}><Rich>{part.slice(2, -2)}</Rich></strong>))
}
export const Paragraphs = ({ of }) => [of].flat().map((t, i) => <p key={i}><Rich>{t}</Rich></p>)
