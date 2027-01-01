// The texts of a page.js: **bold**, `code` and $formulas$, everything else as it is.
import Tex from './Tex'

export default function Rich({ children }) {
  return String(children ?? '').split(/(`[^`]+`|\*\*[^*]+\*\*|\$[^$]+\$)/).map((part, i) => {
    if (i % 2 === 0) return part
    if (part[0] === '`') return <code key={i}>{part.slice(1, -1)}</code>
    if (part[0] === '$') return <Tex key={i}>{part.slice(1, -1)}</Tex>
    return <strong key={i}><Rich>{part.slice(2, -2)}</Rich></strong>
  })
}
export const Paragraphs = ({ of }) => [of].flat().filter(Boolean).map((t, i) => <p key={i}><Rich>{t}</Rich></p>)
