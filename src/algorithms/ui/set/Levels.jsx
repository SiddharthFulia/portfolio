// The four levels from easy to very hard, each with how many there are and how many of
// them are solved. Each can be switched on and off; with none on, all are shown.
//
//   <Levels rows={rows} solved={solved} value={['easy']} onChange={setLevels} />     by their paths
//   <Levels totals={[214, 380, 150, 60]} … />       before the rows are there
import { memo } from 'react'
import { Button } from '../../../components/ui'
import { LEVELS } from '../../sections.js'
import { Stair } from '../Practice'
import { toggle } from './select.js'
import './levels.css'

const PATHS = LEVELS.map((l) => l.path)

export default memo(function Levels({ rows, totals, solved, value, onChange }) {
  const count = (l, i) => (rows ? rows.reduce((n, p) => n + (p.level === l.id), 0) : totals?.[i] ?? null)
  const all = LEVELS.map((l, i) => ({ l, n: count(l, i), done: rows ? rows.reduce((k, p) => k + (p.level === l.id && !!solved[p.slug]), 0) : 0 }))
  const figures = Math.max(...all.map(({ n, done }) => `${done || ''}${n ?? ''}`.length))
  return (
    <div role="group" aria-label="Levels" className="as-levels" data-figures={figures > 6 ? 'most' : figures > 3 ? 'many' : 'few'}><div>
      {all.map(({ l, n, done }) => {
        const on = value.includes(l.path)
        return (
          <Button key={l.id} variant="bare" aria-pressed={on} data-none={n === 0 || undefined} style={{ '--hue': l.hue, '--part': n ? done / n : 0 }} aria-label={`${l.name}${n === null ? '' : `, ${n} ${n === 1 ? 'problem' : 'problems'}`}${done ? `, ${done} solved` : ''}`} onClick={() => onChange(toggle(value, l.path, PATHS))}>
            <Stair id={l.id} /><span>{l.name}</span>
            <small>{done > 0 && <><b>{done.toLocaleString('en-US')}</b>/</>}{n?.toLocaleString('en-US')}</small>
          </Button>
        )
      })}
    </div></div>
  )
})
