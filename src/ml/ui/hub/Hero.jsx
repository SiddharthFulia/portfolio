// The first screen of /ml: a small network that learns while one looks (learner.js in a
// worker, picture.js on the canvas). A press puts points of the other colour there, and
// it has to find a new border. Nothing runs while it is off the screen.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { Button } from '../../../components/ui'
import { still } from '../../../components/redesign/motion'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import { Picture } from './picture'

const SHAPES = [{ key: 'moons', label: 'Moons' }, { key: 'rings', label: 'Rings' }, { key: 'corners', label: 'Corners' }, { key: 'spirals', label: 'Spirals' }]
const CELL = 9 // px of the page for one cell of the field

function useLearner(box) {
  const [shape, setShape] = useState('moons'), [seed, setSeed] = useState(1), [now, setNow] = useState(null)
  const kit = useRef(null)
  useEffect(() => {
    const el = box.current, canvas = el.querySelector('canvas'), calm = still(), picture = new Picture(canvas, { still: calm })
    let worker = null, grid = null, said = 0
    const tell = (m) => worker?.postMessage(m)
    const start = () => {
      const { width, height } = el.getBoundingClientRect(), wide = width > 860, unit = wide ? Math.min(height / 2.5, width / 5) : height / 2.2
      const middle = wide ? Math.max(width * 0.69, width * 0.5 + unit * 1.25) : width / 2, // beside the words, never under them
        lift = wide ? height * 0.47 : height / 2
      const view = { x0: -middle / unit, x1: (width - middle) / unit, y0: -(height - lift) / unit, y1: lift / unit }
      grid = { ...view, w: Math.round(width / CELL), h: Math.round(height / CELL), spread: wide ? 1.12 : Math.min(1.1, (width / unit) / 2.3) }
      picture.size(width, height, view)
      const { shape, seed } = kit.current
      tell({ box: grid, shape, seed, fast: calm })
    }
    const begin = () => {
      worker = new Worker(new URL('./learner.js', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }) => {
        if (data.points) { picture.setPoints(data.points); return }
        picture.setField(data.field, grid.w, grid.h)
        if (data.rest || performance.now() - said > 160) { said = performance.now(); setNow({ step: data.step, right: data.right, rest: data.rest }) }
      }
      start()
    }
    kit.current = { ...kit.current, start, tell, picture, calm, view: () => grid }
    picture.paint(el)
    let seen = false
    const look = (on) => { seen = on; const go = on && !document.hidden; if (go && !worker) begin(); picture.on(go); tell({ on: go }) }
    const io = new IntersectionObserver((list) => look(list.at(-1).isIntersecting), { rootMargin: '40px' }), tab = () => look(seen)
    const theme = new MutationObserver(() => picture.paint(el))
    let width = el.clientWidth, wait = 0
    const size = new ResizeObserver(() => { if (Math.abs(el.clientWidth - width) < 2 || !worker) return; width = el.clientWidth; clearTimeout(wait); wait = setTimeout(start, 160) })
    io.observe(el); size.observe(el); document.addEventListener('visibilitychange', tab)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => { io.disconnect(); size.disconnect(); theme.disconnect(); clearTimeout(wait); document.removeEventListener('visibilitychange', tab); worker?.terminate(); picture.end() }
  }, [box])
  kit.current = { ...kit.current, shape, seed }
  useEffect(() => { kit.current.start && kit.current.view() && kit.current.start() }, [shape, seed])

  // six points close together, of the colour the network doesn't expect there
  const press = (e) => {
    const { picture, tell, view, calm } = kit.current, v = view()
    if (!v || (e.pointerType === 'mouse' && e.button)) return
    const r = e.currentTarget.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, c = picture.at(px, py) > 0 ? 0 : 1
    const x = v.x0 + (px / r.width) * (v.x1 - v.x0), y = v.y1 - (py / r.height) * (v.y1 - v.y0)
    tell({ add: Array.from({ length: 7 }, (_, i) => (i ? [x + 0.085 * Math.cos(i * 1.05), y + 0.085 * Math.sin(i * 1.05), c] : [x, y, c])), fast: calm })
  }
  return { shape, setShape, again: () => setSeed((s) => s + 1), now, press }
}

export default function Hero({ count }) {
  const box = useRef(null), { shape, setShape, again, now, press } = useLearner(box)
  return (
    <header className="mlh-hero">
      <div className="mlh-living" ref={box} onClick={press} role="img" aria-label="A small neural network finds the border between blue and red points. Press to add points.">
        <canvas aria-hidden />
      </div>
      <div className="mlh-words">
        <h1 className="text-h1">Machine learning you can <span className="serif-accent text-grad">watch</span></h1>
        <p className="ml-lead">{count > 9 ? `${count} models, from` : 'From'} a straight line to a transformer. Press Train, see every step, and read the maths behind it in plain words.</p>
        <div className="mlh-go">
          <Link to="/ml/studio" tabIndex={-1}><Button variant="primary" size="large" className="!min-h-[48px]" icon={<ArrowRight size={18} />} iconPlacement="end">Train on your data</Button></Link>
          <Button size="large" className="!min-h-[48px]" onClick={() => document.getElementById('models')?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' })}>Choose a model</Button>
        </div>
      </div>
      <div className="mlh-foot">
        <p className="ml-small"><b className="ml-num">{now ? `Step ${now.step}` : 'Step 0'}</b><span>{now && now.step > 0 ? `${Math.round(now.right * 100)} of 100 points are on the right side.` : 'The network knows nothing yet.'}</span><span className="mlh-hint">Press in the picture to add points it did not expect.</span></p>
        <div className="mlh-shapes">
          <CategoryRail kind="filter" label="Points to learn" options={SHAPES} value={shape} onChange={setShape} marks={false} bare small tight />
          <Button onClick={again} aria-label="Start again with new weights" title="Start again with new weights" className="!min-h-[44px] !min-w-[44px]" icon={<RotateCcw size={17} />} />
        </div>
      </div>
    </header>
  )
}
