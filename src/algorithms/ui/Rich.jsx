// The texts of a problem file: `code` and **bold**, everything else as it is.
export default function Rich({ children }) {
  return String(children).split(/(`[^`]*`|\*\*[^*]*\*\*)/).map((part, i) => (i % 2 === 0 ? part : part[0] === '`' ? <code key={i}>{part.slice(1, -1)}</code> : <strong key={i}>{part.slice(2, -2)}</strong>))
}
export const Paragraphs = ({ of }) => [of].flat().map((t, i) => <p key={i}><Rich>{t}</Rich></p>)
