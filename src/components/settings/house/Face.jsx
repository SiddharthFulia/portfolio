// The figure a player has chosen, or the first letter of the name.
import { PEOPLE } from '../../arcade/scoreboard/boards'
import Portrait from '../../arcade/scoreboard/Portrait'

const KNOWN = new Set(PEOPLE.map((p) => p.id))
export default function Face({ figure, name, size = 40 }) {
  if (KNOWN.has(figure)) return <Portrait id={figure} size={size} />
  return <span aria-hidden className="hs-letter" style={{ width: size, height: size, fontSize: size * 0.56 }}>{[...(name ?? '')][0]?.toLocaleUpperCase()}</span>
}
