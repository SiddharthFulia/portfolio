// Everything that decides a run: the data, the way to train, the settings, and the button.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, Dices, Play, Square } from 'lucide-react'
import { Select } from 'antd'
import { Button } from '../../../components/ui'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import Param from '../parts/Param'
import { useRead } from '../run/training'
import { plain } from './Said'
import Sets from './Sets'
import { paramsOf } from './setup'

// One row while the names fit beside each other in the column of the settings, two equal
// halves for four short names, else a list that says with each way what it does.
const long = (ways) => Math.max(...ways.map((w) => w.label.length)), letters = (ways) => ways.reduce((n, w) => n + w.label.length, 0)
export const inSight = (ways) => (ways.length < 4 ? letters(ways) <= 37 - 4 * ways.length : ways.length === 4 && long(ways) <= 15)

export function Ways({ model, value, onChange, label = 'Way to train', list = false, say = true }) {
  const { ways } = model, now = ways.find((w) => w.id === value)
  if (ways.length < 2) return null
  return (
    <div className="mlm-ways">
      {list || !inSight(ways)
        ? <Select aria-label={label} size="large" value={value} onChange={onChange} virtual={false} listHeight={420} classNames={{ popup: { root: 'mlm-way-list' } }} options={ways.map((w) => ({ value: w.id, label: w.label, say: plain(w.say) }))} optionRender={({ data }) => <><b>{data.label}</b><span>{data.say}</span></>} />
        : <CategoryRail label={label} small cell={120} value={value} onChange={onChange} options={ways.map((w) => ({ key: w.id, label: w.label }))} />}
      {say && <p className="ml-small">{plain(now.say)}</p>}
    </div>
  )
}

const MORE = 40 // px: the line that opens the others, with the gap above it
/** How many settings stand whole above the button, in the part of the page that is in sight at first: tried out, from all of them down. */
function useWhole(box, key, off) {
  const [most, setMost] = useState(99)
  useLayoutEffect(() => {
    if (off) { setMost(99); return undefined }
    const el = box.current, desk = el.closest('.mlm-controls')
    const count = () => {
      const all = [...el.children].filter((c) => c.firstElementChild?.classList.contains('ml-param')), was = all.map((c) => c.hidden), fold = el.querySelector('.mlm-fold')
      const top = desk.getBoundingClientRect().top, room = Math.min(parseFloat(getComputedStyle(desk).minHeight) || Infinity, window.innerHeight - top - window.scrollY)
      let n = all.length
      const high = () => { all.forEach((c, i) => { c.hidden = i >= n }); return desk.lastElementChild.offsetTop + desk.lastElementChild.offsetHeight - desk.offsetTop - (fold && n === all.length ? MORE : 0) + (!fold && n < all.length ? MORE : 0) }
      desk.dataset.trying = ''
      while (n > 0 && high() > room) n--
      delete desk.dataset.trying
      all.forEach((c, i) => { c.hidden = was[i] })
      setMost(n === all.length ? 99 : n)
    }
    count()
    const see = new ResizeObserver(count)
    see.observe(desk.parentElement); window.addEventListener('resize', count)
    return () => { see.disconnect(); window.removeEventListener('resize', count) }
  }, [box, key, off])
  return most
}

/** The settings of a way: as many as there is room for at once, the others open in place. */
export function Params({ model, way, values, onChange, whole = true, most }) {
  const all = paramsOf(model, way), id = useId(), box = useRef(null)
  const [open, setOpen] = useState(false), fits = useWhole(box, way, !whole), shown = most && all.length > most + 1 ? most : fits
  if (!all.length) return null
  return (
    <div ref={box} className="mlm-params" id={id}>
      {all.map((p, i) => <div key={p.id} hidden={!open && i >= shown}><Param of={p} value={values[p.id]} say={false} onChange={(v) => onChange(p.id, v)} /></div>)}
      {shown < all.length && <Button variant="bare" className="mlm-fold" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{open ? 'Fewer settings' : shown ? `${all.length - shown} more ${all.length - shown === 1 ? 'setting' : 'settings'}` : `${all.length} ${all.length === 1 ? 'setting' : 'settings'}`}<ChevronDown size={17} aria-hidden /></Button>}
    </div>
  )
}

/** Train, or stop when it has gone on for a while. Amber only while there is something new to train. */
export function TrainOrStop({ run, onTrain, fresh = true, children = 'Train' }) {
  const state = useRead(run, (t) => t.state), [long, setLong] = useState(false)
  useEffect(() => {
    if (state !== 'running') { setLong(false); return undefined }
    const t = setTimeout(() => setLong(true), 700)
    return () => clearTimeout(t)
  }, [state])
  return long
    ? <Button size="large" data-stop icon={<Square size={15} aria-hidden />} onClick={() => run.stop()}>Stop</Button>
    : <Button variant={fresh || state === 'idle' ? 'primary' : 'secondary'} size="large" data-train icon={<Play size={17} aria-hidden />} onClick={onTrain}>{children}</Button>
}

export function Go({ onSeed, seed, ...train }) {
  return (
    <div className="mlm-go">
      <TrainOrStop {...train} />
      <Button size="large" className="mlm-dice" icon={<Dices size={19} />} aria-label={`Train with other random numbers, now ${seed}`} title="Other random numbers" onClick={onSeed} />
    </div>
  )
}

export default function Controls({ loaded, setup, change, onSet, onDraw, run, stale, onTrain, tiles = true, whole, children }) {
  const { model } = loaded, { way, seed, params } = setup, what = model.worlds ? 'World' : 'Data'
  return (
    <div className="mlm-controls">
      {tiles && (model.needs || model.worlds) && <section aria-label={what}><h2 className="mlm-name" data-data>{what}</h2><Sets loaded={loaded} setup={setup} onChange={onSet} onDraw={onDraw} /></section>}
      {model.ways.length > 1 && <section aria-label="Way to train"><h2 className="mlm-name">Way to train</h2><Ways model={model} value={way} onChange={(id) => change({ way: id })} /></section>}
      {paramsOf(model, way).length > 0 && <section aria-label="Settings"><Params model={model} way={way} values={params} whole={whole} onChange={(id, v) => change({ params: { ...params, [id]: v } })} /></section>}
      <div className="mlm-foot">
        <Go run={run} seed={seed} fresh={stale} onTrain={onTrain} onSeed={() => change({ seed: seed + 1 }, true)}>{stale ? 'Train with these settings' : 'Train'}</Go>
      </div>
      {children}
    </div>
  )
}
