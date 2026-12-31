// Setting a table: which game, for how many, how long, who may come.
//
//   <OpenTable game="chess" computer busy line why="All rooms are taken…" onClose onOpen={(room, { bots }) => …} />
//
// `busy`: the table is asked for. It may take a while when there is no line yet; then the
// dialog says so, and what they choose meanwhile is what opens.
import { useEffect, useState } from 'react'
import { Modal } from 'antd'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { Button } from '../../ui'
import { SHELF } from '../games'
import { cleanOptions, GAMES } from '../shared/games/list.js'
import { Mini } from '../stage/Scene'
import useFocusBack from '../useFocusBack'
import { LEVELS, optionName, optionValue } from './say'
import './lobby.css'

const Row = ({ label, value, onChange, options, cell = 92 }) => (
  <div>
    <h3 className="mb-2 text-sm font-semibold text-ink-1">{label}</h3>
    <CategoryRail label={label} value={value} onChange={onChange} options={options} cell={cell} small marks={false} />
  </div>
)

const WAITS = {
  offline: 'You are offline. Your table opens as soon as you are back.',
  many: 'The rooms are open in too many tabs. Close one of the others in your network, then your table opens.',
}
const waitsFor = (line) => WAITS[line] ?? 'Waiting for the rooms. Your table opens by itself.'

export default function OpenTable({ game: first, computer = false, busy, line, why, onOpen, onClose }) {
  useFocusBack()
  const [game, setGame] = useState(first), g = GAMES[game]
  const [seats, setSeats] = useState(g.seats[0]), [options, setOptions] = useState(() => cleanOptions(game)), [door, setDoor] = useState(computer ? 'computer' : 'open'), [watch, setWatch] = useState(true), [level, setLevel] = useState(2)
  const pick = (id) => { setGame(id); setSeats(GAMES[id].seats[0]); setOptions(cleanOptions(id)) }
  const open = () => onOpen({ game, options, seats, isOpen: door === 'open', watch: door !== 'computer' && watch }, { bots: door === 'computer' ? level : 0 })
  const many = [...g.seats].sort((a, b) => a - b), [long, setLong] = useState(false)
  useEffect(() => { if (!busy) return undefined; const t = setTimeout(() => setLong(true), 1200); return () => { clearTimeout(t); setLong(false) } }, [busy])
  useEffect(() => { if (busy) open() }, [game, seats, options, door, watch, level]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal open onCancel={onClose} footer={null} width={900} title={null} aria-label="Open a table" destroyOnHidden centered className="open-table">
      <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="flex flex-col">
          <div className="hall spot flex-1 !rounded-none !border-0 md:!sticky md:top-0 md:max-h-[100dvh] md:min-h-[min(480px,100dvh)]">
            <div className="relative h-[200px] md:h-auto md:flex-1"><Mini key={game} game={game} live /></div>
            <p className="relative px-5 pb-5 text-center text-sm text-ink-1">{g.goal}</p>
          </div>
        </div>
        <div className="flex flex-col gap-5 p-5 md:p-6">
          <h2 className="text-panel pr-8 text-ink-1">Open a table</h2>
          <Row label="Game" value={game} onChange={pick} options={SHELF.map((key) => ({ key, label: GAMES[key].name }))} cell={120} />
          {many.length > 1 && <Row label="Players" value={seats} onChange={setSeats} options={many.map((n) => ({ key: n, label: `${n}` }))} cell={44} />}
          {Object.entries(g.options).map(([key, values]) => (
            <Row key={`${game} ${key}`} label={optionName(key)} value={options[key]} onChange={(v) => setOptions({ ...options, [key]: v })} options={(typeof values[0] === 'number' ? [...values].sort((a, b) => a - b) : values).map((v) => ({ key: v, label: optionValue(key, v) }))} cell={typeof values[0] === 'number' ? 56 : 104} />
          ))}
          <Row label="Who plays with you" value={door} onChange={setDoor} options={[{ key: 'open', label: 'Anybody' }, { key: 'link', label: 'Who has the link' }, { key: 'computer', label: 'The computer' }]} cell={128} />
          {door === 'computer' ? <Row label="How well it plays" value={level} onChange={setLevel} options={LEVELS} cell={84} />
            : <CategoryRail kind="toggle" label="Watching" value={watch ? 'watch' : null} onChange={() => setWatch(!watch)} options={[{ key: 'watch', label: watch ? 'Others may watch' : 'Nobody may watch' }]} small marks={false} />}
          <div className="open-table-go">
            <p role="alert" className={why ? 'mb-3 text-balance text-sm text-ink-1' : 'sr-only'}>{why}</p>
            <p role="status" className={long ? 'mb-3 text-balance text-sm text-ink-1' : 'sr-only'}>{long && waitsFor(line)}</p>
            <Button variant="primary" size="large" block loading={busy} className="!min-h-[48px]" onClick={open}>{door === 'computer' ? 'Sit down and play' : 'Open the table'}</Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
