// Every match so far, the newest first and by day, with a search by game, day and name. The next ones
// come by scrolling. One that is opened shows the places, the points and how the table was set.
import { memo, useState } from 'react'
import { Input, Select } from 'antd'
import { DownOutlined } from '@ant-design/icons'
import { adminRoomMatches } from '../../../api/ai'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue'
import { optionsLine, place } from '../../play/lobby/say'
import { GAMES } from '../../play/shared/games/list.js'
import { bare } from '../../play/shared/names.js'
import { AutoLoad, Bone, useAutoLoad } from '../../ui'
import { Find } from '../house/parts'
import { number } from '../house/say'
import { called, clockAt, dayOf, long, nameOf, won } from './say'

const CHOICES = [{ value: '', label: 'All games' }, ...Object.entries(GAMES).map(([value, g]) => ({ value, label: g.name }))]
const today = () => new Date().toISOString().slice(0, 10) // the server's, in UTC

const Match = memo(function Match({ m, head }) {
  const players = [...(m.players ?? [])].sort((a, b) => a.place - b.place || b.score - a.score), points = players.some((p) => p.score), rules = optionsLine(m.options)
  return (
    <>
      {head && <li data-head="" className="ro-day"><h4>{head}</h4></li>}
      <li>
        <details>
          <summary className="ro-match">
            <span className="hs-who"><b>{nameOf(m.game)}</b><span>{players.map(called).join(', ')}</span></span>
            <span className="ro-end">{won(m)}{m.note && <small>{m.note}</small>}</span>
            <span className="hs-fact"><b><time dateTime={new Date(m.startedAt).toISOString()}>{clockAt(m.startedAt)}</time></b><span>{long(m.seconds)}</span></span>
            <DownOutlined aria-hidden className="hs-turn" />
          </summary>
          <div className="ro-places">
            <ol aria-label="Places">{players.map((p) => <li key={p.seat}><span>{place(p.place)}</span><b>{called(p)}</b>{points && <span>{number(p.score)}</span>}</li>)}</ol>
            <p>{m.isOpen ? 'An open table' : 'Only with the link'}{rules && `, ${rules}`}{m.note && `. ${m.note}`}.</p>
          </div>
        </details>
      </li>
    </>
  )
})

/** `turn` goes up when everything is asked again. */
export default function Matches({ turn }) {
  const [game, setGame] = useState(''), [date, setDate] = useState(''), [query, setQuery] = useState('')
  const typed = useDebouncedValue(query.trim(), 300), short = !!typed && bare(typed).length < 2, q = short ? '' : typed
  const feed = useAutoLoad({
    key: `${game}|${date}|${q}|${turn}`,
    load: async ({ count: offset }) => {
      const { data, error } = await adminRoomMatches({ ...(game && { game }), ...(date && { day: date }), ...(q && { q }), offset })
      return error ? { error } : { items: data.matches, done: !data.more }
    },
  })
  return (
    <section aria-label="Matches" className="hs-panel ro-matches">
      <div className="ro-pad"><h3>Matches</h3><p className="ro-why">After 90 days the names of the players are taken out.</p></div>
      <div className="ro-find">
        <Select size="large" value={game} onChange={setGame} aria-label="Game" options={CHOICES} />
        <Input size="large" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} aria-label="Day" />
        <Find label="A player's name" value={query} onChange={setQuery} aria-describedby="rooms-short" />
      </div>
      <p id="rooms-short" role="status" className={short ? 'ro-short' : 'sr-only'}>{short && 'Two letters of a name at least. Until then every match is listed.'}</p>
      <AutoLoad feed={feed} as="ul" className="ro-list" unit={['match', 'matches']} skeleton={<Bone className="h-10" />} empty={<p className="hs-none hs-center">{game || date || q ? 'No match like that.' : 'Nobody has played a match yet.'}</p>}>
        {feed.items.map((m, i) => { const day = dayOf(m.startedAt); return <Match key={m.id} m={m} head={i && dayOf(feed.items[i - 1].startedAt) === day ? '' : day} /> })}
      </AutoLoad>
    </section>
  )
}
