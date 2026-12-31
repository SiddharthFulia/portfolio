// The scoreboard of a game: who is on it, and the visitor's own name there. A
// native <dialog>, so the browser keeps the focus inside, closes it with Esc and
// gives the focus back. Nothing is loaded before it is opened.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Switch } from 'antd'
import { Trophy, X } from 'lucide-react'
import { readBoard, removeMyLines } from '../../../api/scoreboard'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { Button } from '../../ui'
import { KINDS, clockOf, columnOf, nameOf, peopleOf, pickOf, sayValue } from './boards'
import { chooseFigure, forget, hasSent, notThere, switchOn } from './mine'
import { Offer } from './EndLine'
import Portrait from './Portrait'
import './scoreboard.css'

const SPANS = [{ key: 'week', label: 'This week' }, { key: 'all', label: 'All time' }]
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const monday = (week) => new Date(`${week}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })

function Line({ line, board, apart }) {
  return (
    <li className="bw-line" data-mine={line.mine || undefined} data-apart={apart || undefined}>
      <span className="bw-place" data-top={line.place <= 3 ? line.place : undefined}>{line.place.toLocaleString()}</span>
      <Portrait id={line.figure} size={38} />
      <span className="bw-name">{nameOf(line.figure)} <i>{line.number}</i>{line.mine && <em>You</em>}</span>
      <b>{sayValue(board, line.value)}{KINDS[board.kind].then && <i>{clockOf(line.seconds * 1000)}</i>}</b>
    </li>
  )
}

function List({ board, span, data, failed, retry }) {
  if (failed) {
    return (
      <div className="bw-none" role="status">
        <p>{failed}</p>
        <Button className="mt-4 !min-h-[44px]" onClick={retry}>Try again</Button>
      </div>
    )
  }
  if (!data) return <div className="bw-bones" role="status" aria-label="Loading the scoreboard">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
  const { lines, mine, total, week } = data
  if (!lines.length) {
    return (
      <div className="bw-none" role="status">
        <Trophy size={30} aria-hidden="true" />
        <p>{span === 'week' ? 'Nobody is on this list yet this week.' : 'Nobody is on this list yet.'}</p>
      </div>
    )
  }
  return (
    <>
      <p className="bw-count">{total.toLocaleString()} {total === 1 ? 'player' : 'players'}{span === 'week' ? ` since Monday, ${monday(week)}` : ''}</p>
      <ol>
        {lines.map((line) => <Line key={line.place} line={line} board={board} />)}
        {mine && mine.place > lines.length && <Line line={mine} board={board} apart />}
      </ol>
    </>
  )
}

/** Ten faces to choose from, one stop for Tab, arrows move on. */
function Faces({ people, value }) {
  const box = useRef(null)
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const at = (people.findIndex((p) => p.id === value) + step + people.length) % people.length
    chooseFigure(people[at].id)
    box.current.children[at].focus()
  }
  return (
    <div ref={box} className="bw-faces" role="radiogroup" aria-label="Your figure" onKeyDown={onKeyDown}>
      {people.map((p) => (
        <Button key={p.id} variant="bare" role="radio" aria-checked={p.id === value} aria-label={p.name} title={p.name} tabIndex={p.id === value ? 0 : -1} onClick={() => chooseFigure(p.id)}>
          <Portrait id={p.id} size={44} />
        </Button>
      ))}
    </div>
  )
}

function Me({ b, number, onGone }) {
  const id = useId()
  const [ask, setAsk] = useState(false)
  const [said, setSaid] = useState('')
  const take = async () => {
    setAsk(false)
    const { data, error } = await removeMyLines()
    if (!data) { setSaid(error); return }
    forget()
    switchOn(false)
    setSaid('Your lines are gone, and no new ones are sent.')
    onGone()
  }
  return (
    <section className="bw-me" aria-labelledby={`${id}-h`}>
      <h3 id={`${id}-h`}>Your name on the board</h3>
      <div className="bw-who">
        <Portrait id={b.figure} size={56} />
        <p><b>{nameOf(b.figure)} {number && <i>{number}</i>}</b>{number ? null : <span>Your number comes with your first score.</span>}</p>
      </div>
      {b.board.cast ? <p className="bw-small">It is the figure you run with. Choose it before a run.</p> : <Faces people={peopleOf(b.board)} value={b.figure} />}
      <div className="bw-switch">
        <label htmlFor={`${id}-on`}>My scores go on the board</label>
        <Switch id={`${id}-on`} checked={b.on === true} onChange={(on) => { setSaid(''); switchOn(on) }} />
      </div>
      <p className="bw-small">Sent are the name of your figure, your result, the {pickOf(b.board)}, the length of the round and a random key, by which your lines are known as yours.</p>
      {hasSent() && (ask ? (
        <div className="bw-ask">
          <p>Take away all your lines, in every game?</p>
          <Button variant="danger" onClick={take}>Take them away</Button>
          <Button variant="ghost" onClick={() => setAsk(false)}>Keep them</Button>
        </div>
      ) : <Button variant="ghost" className="bw-gone" onClick={() => { setSaid(''); setAsk(true) }}>Take my lines away</Button>)}
      <p role="status" className="bw-small bw-said">{said}</p>
    </section>
  )
}

export default function BoardWindow({ b }) {
  const { slug, title, board, answer, round } = b
  const ref = useRef(null)
  const id = useId()
  const [difficulty, setDifficulty] = useState(round?.difficulty ?? b.difficulty ?? (board.modes.includes('Medium') ? 'Medium' : board.modes[0]))
  const [level, setLevel] = useState(round?.level ?? b.level)
  const [span, setSpan] = useState('week')
  const [got, setGot] = useState({}) // by list: { data } | { failed }
  const which = `${difficulty}|${level}|${span}`

  useLayoutEffect(() => { ref.current.showModal() }, [])
  const close = useCallback(() => {
    const el = ref.current
    const done = () => { el.close(); b.setOpen(false) }
    if (still()) { done(); return }
    el.dataset.closing = ''
    setTimeout(done, 170)
  }, [b.setOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    const list = { game: slug, difficulty, level }
    const { data, error } = await readBoard({ ...list, span })
    if (data && !data.mine) notThere(list, span)
    setGot((all) => ({ ...all, [which]: data ? { data } : { failed: error } }))
  }, [slug, difficulty, level, span, which])
  const sent = Boolean(answer && !answer.busy) // the list is read again when this changes
  useEffect(() => { load() }, [load, sent])

  const { data, failed } = got[which] ?? {}
  const number = answer?.number ?? Object.values(got).map((g) => g.data?.mine?.number).find(Boolean)

  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-labelledby={`${id}-title`}
      data-lenis-prevent
      className="bw"
      onKeyDown={(e) => e.stopPropagation()} // the game under it hears nothing
      onKeyUp={(e) => e.stopPropagation()}
      onCancel={(e) => { e.preventDefault(); close() }}
      onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current) close() }}
    >
      <div className="bw-in" tabIndex={-1}>
        <header>
          <Trophy size={22} aria-hidden="true" />
          <h2 id={`${id}-title`}>Scoreboard <span>{title}</span></h2>
          <Button variant="bare" className="bw-x" aria-label="Close the scoreboard" onClick={close}><X size={20} aria-hidden="true" /></Button>
        </header>
        <div className="bw-pick" data-levels={(board.levels && board.modes.length < 2) || undefined}>
          {board.levels && <CategoryRail small className="bw-levels" cell={board.levels.length < 6 ? 60 : undefined} label={board.levels.length < 6 ? 'Which list' : 'Level'} value={level} onChange={setLevel} options={board.levels} />}
          {board.modes.length > 1 && <CategoryRail small cell={60} label="Difficulty" value={difficulty} onChange={setDifficulty} options={board.modes.map((m) => ({ key: m, label: m }))} />}
          <CategoryRail small cell={80} label="Which scores" value={span} onChange={setSpan} options={SPANS} />
        </div>
        <div className="bw-body">
          <section className="bw-list" aria-label={`${[columnOf(board), board.levels?.find((l) => l.key === level).label, difficulty].filter(Boolean).join(', ')}, ${span === 'week' ? 'this week' : 'all time'}`} tabIndex={0}>
            {(b.offer || answer) && <div className="board-end bw-offer"><Offer end={b} /></div>}
            {b.own && <p className="bw-count">Rounds with your own settings stay off the board.</p>}
            {board.note && <p className="bw-count">{board.note}</p>}
            <List board={board} span={span} data={data} failed={failed} retry={load} />
          </section>
          <Me b={b} number={number} onGone={() => { setGot({}); if (sent) b.setAnswer(null); else load() }} />
        </div>
      </div>
    </dialog>
  )
}
