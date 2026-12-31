// The dressing room: one stands in front of oneself and tries things on. Whatever
// is pressed is worn at once and kept; there is nothing to save.
//
//   <Maker open onClose={() => …} />                needName: asks for a name first
import { useCallback, useEffect, useRef, useState } from 'react'
import { Input, Modal } from 'antd'
import { Ban, Dices, Plus, Trash2 } from 'lucide-react'
import { useTheme } from '../../../hooks/useTheme'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { Button } from '../../ui'
import { cleanName } from '../shared/names.js'
import { anyLook, BAGS, cleanLook, COLOURS, colourOf, HATS, PEOPLE, WHO, WINS } from '../shared/look.js'
import { LIMITS } from '../shared/protocol.js'
import { picture, show, works } from '../stage/studio'
import Avatar, { Bust, useCalm } from './AvatarPicture'
import { useRooms } from '../net/link'
import useFocusBack from '../useFocusBack'
import { isKept, mine, useMine } from './mine'
import makePortrait from './portrait'
import makeThing from './thing'
import './maker.css'

const SKINS = ['Their own', 'Porcelain', 'Sand', 'Honey', 'Caramel', 'Copper', 'Chestnut', 'Walnut', 'Cocoa', 'Ebony']
const HAIRS = ['Their own', 'Black', 'Dark brown', 'Brown', 'Red', 'Dark blond', 'Blond', 'Silver', 'Pink', 'Violet', 'Blue', 'Teal', 'Green']
const CLOTHS = ['Their own', 'Cream', 'Grey', 'Night', 'Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Teal', 'Sky', 'Blue', 'Violet', 'Lilac', 'Pink', 'Brown']
const HAT = { own: 'Their own', none: 'No hat', beanie: 'Bobble hat', cap: 'Cap', topper: 'Top hat', crown: 'Crown', party: 'Party hat', wizard: 'Wizard hat', ears: 'Cat ears', wreath: 'Flower wreath' }
const BAG = { own: 'Their own', none: 'No bag', rucksack: 'Rucksack', guitar: 'Guitar', wings: 'Wings', rocket: 'Rocket pack' }
const WIN = { hop: 'Jump for joy', bow: 'Take a bow', dance: 'Dance', strong: 'Show muscles', guitar: 'Air guitar', flip: 'Backflip' }
const TABS = [{ key: 'who', label: 'Person' }, { key: 'colours', label: 'Colours' }, { key: 'hat', label: 'Hat' }, { key: 'bag', label: 'Bag' }, { key: 'win', label: 'When you win' }]
// Where they look when something changes, and when each of the wins is at its best.
const GAZE = { hat: [0, 0.32], hair: [0, 0.25], shoes: [0, -0.5], legs: [0, -0.4], top: [0, -0.28] }
const PEAK = { hop: 0.42, bow: 1.4, dance: 0.62, strong: 1.0, guitar: 0.9, flip: 1.5 }
const STEP = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }

/** Tiles or swatches of which one is chosen: Tab reaches the group once, arrows choose. */
function Choice({ label, value, options, onChange, className, children }) {
  const box = useRef(null)
  const move = (e) => {
    const step = STEP[e.key]
    if (!step) return
    e.preventDefault()
    const i = (options.indexOf(value) + step + options.length) % options.length
    onChange(options[i])
    box.current.querySelectorAll('[role=radio]')[i]?.focus()
  }
  return (
    <div ref={box} role="radiogroup" aria-label={label} onKeyDown={move} className={className}>
      {options.map((o) => children(o, { role: 'radio', 'aria-checked': o === value, tabIndex: o === value ? 0 : -1, onClick: () => onChange(o) }))}
    </div>
  )
}

function Swatches({ label, part, names, look, onChange }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-ink-1">{label}</h3>
      <Choice label={label} value={look[part]} options={COLOURS[part].map((_, i) => i)} onChange={(i) => onChange({ [part]: i }, part)} className="-ml-1.5 mt-1 flex flex-wrap">
        {(i, props) => <Button key={i} variant="bare" {...props} className="dress-swatch" style={{ '--c': COLOURS[part][i] ?? PEOPLE[look.who][part] }} aria-label={names[i]} title={names[i]}><i /></Button>}
      </Choice>
    </div>
  )
}

function Thing({ kind, id, color }) {
  const ref = useRef(null), { theme } = useTheme(), day = theme === 'light'
  useEffect(() => {
    if (!works()) return undefined
    let on = true
    picture(`thing ${kind} ${id} ${color} ${day}`, 160, 160, () => makeThing(kind, id, color, day)).then((c) => {
      const to = ref.current
      if (!on || !to) return
      to.width = to.height = 160
      to.getContext('2d').drawImage(c, 0, 0)
    }, () => {})
    return () => { on = false }
  }, [kind, id, color, day])
  return <canvas ref={ref} aria-hidden />
}

const Tile = ({ name, children, ...props }) => (
  <Button variant="bare" {...props} className="dress-tile text-ink-1">
    {children}
    <span className="text-center text-xs leading-tight">{name}</span>
  </Button>
)

/** The figure on the stage, turned by hand. */
function Stage({ look, gesture, gaze }) {
  const canvas = useRef(null), set = useRef(null), turn = useRef({ at: -0.3, speed: 0, held: null }), calm = useCalm(), { theme } = useTheme(), day = theme === 'light', [here, setHere] = useState(false)
  const pose = useRef({ move: 'idle' }), first = useRef(look)
  useEffect(() => {
    if (!works()) return undefined
    const s = set.current = makePortrait(first.current, { crop: 'full', day })
    const own = s.update
    s.update = (dt) => {
      const t = turn.current
      if (!t.held) { t.at += t.speed * dt; t.speed *= Math.exp(-dt * 2.6) }
      s.turn = t.at
      s.pose = pose.current
      own(dt)
    }
    const v = show(canvas.current, s, { live: true, onDraw: () => setHere(true) })
    return () => { v.stop(); set.current = null }
  }, [day])
  useEffect(() => { first.current = look; set.current?.avatar.set(look) }, [look])
  useEffect(() => {
    if (!gesture.n) return undefined
    pose.current = { move: 'win' }
    turn.current.speed = -turn.current.at * 2.6 - 0.8 // to the front
    const t = setTimeout(() => { pose.current = { move: 'idle' } }, gesture.name === 'strong' ? 6000 : 4200)
    return () => clearTimeout(t)
  }, [gesture])
  useEffect(() => {
    if (!gaze.n) return undefined
    pose.current = { move: 'stand', gaze: gaze.to }
    const t = setTimeout(() => { pose.current = { move: 'idle' } }, 1700)
    return () => clearTimeout(t)
  }, [gaze])

  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); turn.current.held = { x: e.clientX, t: e.timeStamp }; turn.current.speed = 0 }
  const move = (e) => {
    const t = turn.current
    if (!t.held) return
    const dx = e.clientX - t.held.x, dt = Math.max(1, e.timeStamp - t.held.t) / 1000
    t.at += dx * 0.0115
    t.speed = t.speed * 0.6 + ((dx * 0.0115) / dt) * 0.4
    t.held = { x: e.clientX, t: e.timeStamp }
  }
  const up = (e) => { const t = turn.current; if (t.held && e.timeStamp - t.held.t > 90) t.speed = 0; if (calm) t.speed = 0; t.held = null }
  const key = (e) => { const s = STEP[e.key]; if (s) { e.preventDefault(); if (calm) turn.current.at += s * 0.4; else turn.current.speed += s * 2.2 } }
  return (
    <div className="dress-stage" role="application" tabIndex={0} aria-label={`${PEOPLE[look.who].name}, your character. The arrow keys turn them.`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
      <span className={`pointer-events-none absolute left-1/2 top-[12%] h-[76%] -translate-x-1/2 transition-opacity duration-300 ${here ? 'opacity-0' : ''}`} style={{ aspectRatio: 0.62 }}><Bust look={look} crop="full" /></span>
      <canvas ref={canvas} />
      {!works() && <span className="absolute inset-0 grid place-items-center"><Avatar look={look} size={220} crop="full" /></span>}
    </div>
  )
}

function Room({ onClose, needName }) {
  const { list, at, me } = useMine(), { look, name } = me, { chars, unkept } = useRooms(), refused = unkept && name && !isKept(me, chars)
  const [tab, setTab] = useState('who'), [typed, setTyped] = useState(name), [gesture, setGesture] = useState({ n: 0 }), [gaze, setGaze] = useState({ n: 0 }), [asked, setAsked] = useState(false)
  useEffect(() => { setTyped(me.name) }, [me.slot]) // eslint-disable-line react-hooks/exhaustive-deps
  const { why } = cleanName(typed), wrong = (typed || asked) && why
  const change = useCallback((part, to) => {
    const next = cleanLook({ ...look, ...part })
    mine.wear({ name, look: next })
    if (part.win) setGesture((g) => ({ n: g.n + 1, name: part.win }))
    else if (GAZE[to]) setGaze((g) => ({ n: g.n + 1, to: GAZE[to] }))
  }, [look, name])
  const rename = (e) => {
    const text = e.target.value.slice(0, LIMITS.name[1] + 6), { name: good } = cleanName(text)
    setTyped(text)
    if (good) mine.wear({ name: good, look })
  }
  const surprise = () => { mine.wear({ name, look: anyLook(Math.random) }); setGaze((g) => ({ n: g.n + 1, to: [0, -0.35] })) }
  const done = () => { if (why && needName) { setAsked(true); document.getElementById('play-name')?.focus(); return } onClose() }
  const person = PEOPLE[look.who], shoes = colourOf(look, 'shoes'), grid = 'grid grid-cols-[repeat(auto-fill,minmax(86px,1fr))] gap-2'

  return (
    <div className="dress">
      <Stage look={look} gesture={gesture} gaze={gaze} />
      <div className="dress-closet" data-lenis-prevent>
        <h2 className="text-panel text-ink-1 pr-10">Who are you today?</h2>
        <div className="mb-3 mt-3 flex flex-wrap items-start gap-2">
          <div className="min-w-[150px] flex-1">
            <label htmlFor="play-name" className="sr-only">Your name in the rooms</label>
            <Input id="play-name" size="large" value={typed} onChange={rename} onPressEnter={done} placeholder="Your name in the rooms" autoComplete="nickname" status={wrong ? 'error' : ''} aria-invalid={!!wrong} aria-describedby="play-name-why" className="!min-h-[44px]" />
            <p id="play-name-why" role="status" className="mt-1 min-h-[18px] text-xs text-ink-2">{wrong || ''}</p>
          </div>
          <Button size="large" className="!min-h-[44px]" icon={<Dices size={18} aria-hidden />} onClick={surprise}>Surprise me</Button>
        </div>

        <CategoryRail kind="tabs" label="Wardrobe" value={tab} onChange={setTab} options={TABS} panelId="dress-panel" />
        <div id="dress-panel" role="tabpanel" aria-label={TABS.find((t) => t.key === tab).label} className="mt-4 min-h-[220px]">
          {tab === 'who' && (
            <Choice label="Person" value={look.who} options={WHO} onChange={(who) => change({ who, hat: look.hat === 'none' && PEOPLE[who].hat && person.hat === false ? 'own' : look.hat, bag: look.bag })} className={grid}>
              {(who, props) => <Tile key={who} {...props} name={PEOPLE[who].name}><Avatar look={{ who, hat: 'own', bag: 'own' }} size="78px" crop="bust" /></Tile>}
            </Choice>
          )}
          {tab === 'colours' && (
            <div className="space-y-4">
              <Swatches label="Skin" part="skin" names={SKINS} look={look} onChange={change} />
              <Swatches label="Hair" part="hair" names={HAIRS} look={look} onChange={change} />
              <Swatches label="Top" part="top" names={CLOTHS} look={look} onChange={change} />
              <Swatches label="Legs" part="legs" names={CLOTHS} look={look} onChange={change} />
              <Swatches label="Shoes, and the trim of hat and bag" part="shoes" names={CLOTHS} look={look} onChange={change} />
            </div>
          )}
          {tab === 'hat' && (
            <Choice label="Hat" value={look.hat} options={HATS.filter((h) => h !== 'own' || person.hat)} onChange={(hat) => change({ hat }, 'hat')} className={grid}>
              {(id, props) => <Tile key={id} {...props} name={HAT[id]}>{id === 'none' ? <span className="grid aspect-square w-full place-items-center text-ink-3"><Ban size={30} strokeWidth={1.4} aria-hidden /></span> : id === 'own' ? <Avatar look={{ ...look, hat: 'own', bag: 'none' }} size="78px" crop="head" /> : <Thing kind="hat" id={id} color={shoes} />}</Tile>}
            </Choice>
          )}
          {tab === 'bag' && (
            <Choice label="Bag" value={look.bag} options={BAGS.filter((b) => b !== 'own' || person.bag)} onChange={(bag) => change({ bag })} className={grid}>
              {(id, props) => <Tile key={id} {...props} name={BAG[id]}>{id === 'none' ? <span className="grid aspect-square w-full place-items-center text-ink-3"><Ban size={30} strokeWidth={1.4} aria-hidden /></span> : id === 'own' ? <Avatar look={{ ...look, hat: 'none', bag: 'own' }} size="78px" crop="bust" turn={2.5} /> : <Thing kind="bag" id={id} color={shoes} />}</Tile>}
            </Choice>
          )}
          {tab === 'win' && (
            <Choice label="When you win" value={look.win} options={WINS} onChange={(win) => change({ win })} className="grid grid-cols-3 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(110px,1fr))]">
              {(win, props) => <Tile key={win} {...props} name={WIN[win]}><Avatar look={{ ...look, win }} size="120px" crop="full" pose={{ move: 'win', at: PEAK[win] }} /></Tile>}
            </Choice>
          )}
        </div>

        <h3 className="mt-6 text-sm font-semibold text-ink-1">Your characters</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {list.map((c, i) => (
            <li key={c.slot} className="relative">
              <Button variant="bare" aria-pressed={i === at} aria-label={`${c.name || PEOPLE[c.look.who].name}, character ${i + 1}`} onClick={() => mine.pick(i)} className="dress-tile !block !p-1" {...(i === at ? { style: { borderColor: 'var(--accent)' } } : {})}><Avatar look={c.look} size={60} crop="bust" /></Button>
              {i === at && list.length > 1 && <Button variant="bare" aria-label="Remove this character" title="Remove this character" onClick={() => mine.drop(i)} className="absolute -right-3 -top-3 grid h-11 w-11 place-items-center"><span className="grid h-6 w-6 place-items-center rounded-full border border-line-strong bg-surface-1 text-ink-1"><Trash2 size={13} aria-hidden /></span></Button>}
            </li>
          ))}
          {list.length < LIMITS.characters && <li><Button variant="bare" aria-label="One more character" title="One more character" onClick={mine.add} className="dress-tile !grid h-[70px] w-[70px] !place-items-center !content-center text-ink-2"><Plus size={22} aria-hidden /></Button></li>}
        </ul>
        <div className="dress-foot">
          <p role="status" className={refused ? 'w-full text-sm text-ink-1' : 'sr-only'}>{refused && `${unkept.say}${unkept.code === 'FULL' ? ' You can play as this one all the same.' : ''}`}</p>
          <Button variant="primary" size="large" block className="!min-h-[48px]" onClick={done}>{needName ? 'That is me' : 'Done'}</Button>
        </div>
      </div>
    </div>
  )
}

export default function Maker({ open, onClose, needName = false }) {
  useFocusBack()
  return (
    <Modal open={open} onCancel={onClose} footer={null} width={1060} rootClassName="dress-root" className="dress-modal" destroyOnHidden title={null} aria-label="Your character">
      <Room onClose={onClose} needName={needName} />
    </Modal>
  )
}
