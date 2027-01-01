// How much of each level is solved: four bars from easy to very hard, each with its
// numbers, and each a way to these problems.
//
//   <LevelBars rows={names} solved={solved} />        rows: null while they come
import { Link } from 'react-router-dom'
import { LEVELS } from '../sections.js'
import { Stair } from '../ui/Practice'

export default function LevelBars({ rows, solved }) {
  return (
    <ul className="am-bars">
      {LEVELS.map((l) => {
        const all = (rows ?? []).filter((p) => p.level === l.id), done = all.reduce((n, p) => n + !!solved[p.slug], 0)
        if (rows && !all.length) return null
        return (
          <li key={l.id}>
            <Link to={`/algorithms?view=problems&level=${l.path}`} style={{ '--hue': l.hue, '--part': all.length ? done / all.length : 0 }}>
              <Stair id={l.id} /><span>{l.name}</span>{rows && <small><b>{done.toLocaleString('en-US')}</b> of {all.length.toLocaleString('en-US')}<span className="sr-only"> solved</span></small>}<i aria-hidden />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
