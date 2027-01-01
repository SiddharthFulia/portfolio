// How hard a model is: three bars, and the word.
import { LEVELS } from '../../families.js'

export default function Level({ level = 1, words = true }) {
  const { name } = LEVELS[level]
  return <span className="ml-level" title={words ? undefined : name}><i aria-hidden>{[1, 2, 3].map((n) => <span key={n} data-on={n <= level || undefined} />)}</i>{words ? name : <span className="sr-only">{name}</span>}</span>
}
