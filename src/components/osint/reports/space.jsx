// Asteroids of one day, by how close they came.
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '../../ui'
import { hrefFor } from '../tools'
import { day, km, many, num } from '../say'
import { B, Lead, Note, Out, Part, Rows } from './parts'

const MOON = 384_400
const move = (date, by) => new Date(Date.parse(`${date}T00:00Z`) + by * 86_400_000).toISOString().slice(0, 10)

export function AsteroidReport({ data, inputs, brief }) {
  const go = useNavigate()
  const list = Object.values(data.near_earth_objects || {}).flat().map((a) => {
    const pass = a.close_approach_data?.[0]
    const m = a.estimated_diameter?.meters
    return { id: a.id, name: a.name.replace(/[()]/g, '').trim(), away: +pass?.miss_distance?.kilometers, speed: +pass?.relative_velocity?.kilometers_per_hour, time: pass?.epoch_date_close_approach, size: m ? (m.estimated_diameter_min + m.estimated_diameter_max) / 2 : null, watch: a.is_potentially_hazardous_asteroid, url: a.nasa_jpl_url }
  }).sort((a, b) => a.away - b.away)
  const past = Date.parse(`${inputs.date}T23:59Z`) < Date.now()
  const steps = !brief && (
    <div className="flex flex-wrap gap-3">
      <Button className="!min-h-[3rem] !px-4 !text-body" icon={<ChevronLeft aria-hidden size={18} />} onClick={() => go(hrefFor('nasa-neo', { date: move(inputs.date, -1) }), { replace: true })}>The day before</Button>
      <Button className="!min-h-[3rem] !px-4 !text-body" icon={<ChevronRight aria-hidden size={18} />} iconPlacement="end" onClick={() => go(hrefFor('nasa-neo', { date: move(inputs.date, 1) }), { replace: true })}>The day after</Button>
    </div>
  )
  if (!list.length) return <><Lead><B>No asteroid</B> is known to pass the Earth on <B>{day(inputs.date)}</B>.</Lead>{steps}</>
  const [near] = list
  const far = Math.max(...list.map((a) => a.away), MOON * 2)
  // The Moon and the far ones on one line: a root scale keeps both apart.
  const X = (d) => Math.sqrt(d / far) * 100
  return (
    <>
      <Lead>
        <B>{many(list.length, 'asteroid')}</B> {past ? 'passed' : list.length === 1 ? 'passes' : 'pass'} the Earth on <B>{day(inputs.date)}</B>. The nearest {past ? 'stayed' : 'stays'} <B>{km(near.away)}</B> away{near.away > MOON && <>, {num(near.away / MOON, near.away < MOON * 10 ? 1 : 0)} times as far as the Moon</>}.
      </Lead>
      <div data-theme="dark" className="osint-space" role="img" aria-label={`Distances from the Earth, the nearest is ${km(near.away)}`}>
        <span className="osint-earth" />
        <div className="absolute inset-y-0 left-[15%] right-[6%]">
          <span className="absolute inset-y-6 w-px bg-ink-1/25" style={{ left: `${X(MOON)}%` }} />
          <span className="absolute bottom-4 -translate-x-1/2 text-sm text-ink-2" style={{ left: `${X(MOON)}%` }}>Moon</span>
          {list.slice(0, 14).map((a, i, all) => (
            <span key={a.id} className="absolute left-0 right-0 h-px bg-ink-1/10" style={{ top: `${12 + (i / Math.max(1, all.length - 1)) * 66}%` }}>
              <span data-pop className={`osint-rock ${a.watch ? 'osint-rock-watch' : ''}`} style={{ left: `${X(a.away)}%`, '--s': `${Math.max(7, Math.min(26, Math.sqrt(a.size || 20) * 1.3))}px` }} />
            </span>
          ))}
        </div>
      </div>
      {steps}
      <Part title={past ? 'Who passed' : 'Who passes'} aside="The nearest first">
        <Rows
          list={list} brief={brief} unit={['asteroid', 'asteroids']}
          render={(a) => (
            <li key={a.id} className="flex items-center gap-4 py-4">
              <div className="min-w-0 flex-1">
                <p className="text-body font-medium text-ink-1">{a.name}{a.watch && <span className="font-normal text-ink-2">, on the watch list</span>}</p>
                <p className="mt-0.5 text-body text-ink-2">{[a.away && `${km(a.away)} away`, a.size && `about ${num(a.size)} m wide`, a.speed && `${num(a.speed)} km/h`, a.time && new Date(a.time).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })].filter(Boolean).join(' · ')}</p>
              </div>
              <Out href={a.url}>Orbit</Out>
            </li>
          )}
        />
      </Part>
      {list.some((a) => a.watch) && <Note>The watch list has every asteroid that is big enough and whose path crosses ours. It does not mean that one is on its way to us.</Note>}
    </>
  )
}
