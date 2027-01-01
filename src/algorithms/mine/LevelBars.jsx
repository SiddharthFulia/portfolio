// How much of each level is solved: four bars from easy to very hard, each with its
// numbers, and each a way to these problems.
//
//   <LevelBars rows={names} solved={solved} />        rows: null as long as something is still on its way, then no number is said
import { Link } from 'react-router-dom'
import { BY_LEVEL } from 'virtual:algorithms/counts'
import { LEVELS } from '../sections.js'
import { Stair } from '../ui/Practice'

// A level without any problem has no line, from the beginning.
const USED = LEVELS.filter((_, i) => Object.values(BY_LEVEL).some((of) => of[i] > 0))

export default function LevelBars({ rows, solved }) {
  return (
    <ul className="am-bars">
      {USED.map((l) => {
        const all = (rows ?? []).filter((p) => p.level === l.id), done = all.reduce((n, p) => n + !!solved[p.slug], 0)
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
