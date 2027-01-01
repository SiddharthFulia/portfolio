// The trained model acts, and the visitor interferes. What can be done comes from `play` of
// the model: pictures, a sentence, and the hands with their keys.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Pause, Play as PlayIcon, RotateCcw } from 'lucide-react'
import { Button } from '../../../../components/ui'
import { still } from '../../../../components/redesign/motion'
import { mergeViews } from '../../../core/fit.js'
import { makeRng } from '../../../core/rng.js'
import { Screen } from '../../../stage/View.jsx'

const REST = 1000 // ms an end stays before the next beginning
const ICON = { ArrowLeft: <ArrowLeft size={18} aria-hidden />, ArrowRight: <ArrowRight size={18} aria-hidden /> }

export default function Play({ model, got, names }) {
  const box = useRef(null), screens = useRef({}), views = useRef({}), hand = useRef(null), play = useRef(!still())
  const game = useMemo(() => model.play(model.load(got.saved), { rng: makeRng('play'), params: got.job.params }), [model, got])
  const first = useMemo(() => game.start(), [game]), ids = Object.keys(first.views)
  const [words, setWords] = useState(first.say), [on, setOn] = useState(play.current), again = useRef(null)
  const go = (now) => { play.current = now; setOn(now) }

  useEffect(() => {
    let frame = 0, last = 0, due = 0, ended = 0, seen = false
    const paint = (f, whole) => {
      views.current = whole ? f.views : mergeViews(views.current, f.views)
      for (const id in views.current) screens.current[id]?.show(views.current[id], whole ? 0 : Math.max(16, game.every), true)
      setWords(f.say)
    }
    const begin = (f = game.start()) => { ended = 0; due = 0; hand.current = null; paint(f, true) }
    const beat = (now) => {
      frame = requestAnimationFrame(beat)
      const gone = last ? Math.min(100, now - last) : 0
      last = now
      if (!play.current) return
      if (ended) { if (now - ended > REST) begin(); return }
      for (due += gone; due >= game.every && !ended; due -= game.every) {
        const f = game.step(hand.current)
        hand.current = null
        if (f.over) ended = now
        paint(f, false)
      }
    }
    const wake = () => { cancelAnimationFrame(frame); frame = 0; last = 0; if (seen && !document.hidden) frame = requestAnimationFrame(beat) }
    const io = new IntersectionObserver((list) => { seen = list.at(-1).isIntersecting; wake() })
    begin(first); again.current = () => { begin(); go(true) }
    io.observe(box.current); document.addEventListener('visibilitychange', wake)
    return () => { cancelAnimationFrame(frame); io.disconnect(); document.removeEventListener('visibilitychange', wake) }
  }, [game, first])

  const press = (id) => { hand.current = id; if (!play.current) go(true) }
  const keys = (e) => { const h = game.hands.find((x) => x.key === e.key); if (h) { e.preventDefault(); press(h.id) } }
  return (
    <section ref={box} className="ml-panel mlm-box mlm-play" aria-label={game.title} onKeyDown={keys}>
      <div className="mlm-box-top"><h3 className="text-h3">{game.title}</h3><p>{game.say}</p></div>
      <div className="mlm-play-views" data-many={ids.length > 1 || undefined}>
        {ids.map((id) => <figure key={id}><figcaption className="ml-small">{first.views[id].title}</figcaption><Screen ref={(s) => { if (s) screens.current[id] = s; else delete screens.current[id] }} id={id} high="auto" names={names} /></figure>)}
      </div>
      <p className="mlm-play-say">{words}</p>
      <div className="mlm-hands">
        {game.hands.map((h) => <Button key={h.id} size="large" icon={ICON[h.key]} title={h.key.replace('Arrow', 'Arrow ').toLowerCase()} onClick={() => press(h.id)}>{h.label}</Button>)}
        <Button size="large" variant="subtle" icon={on ? <Pause size={17} aria-hidden /> : <PlayIcon size={17} aria-hidden />} onClick={() => go(!on)}>{on ? 'Pause' : 'Play'}</Button>
        <Button size="large" variant="subtle" icon={<RotateCcw size={17} aria-hidden />} onClick={() => again.current()}>Start again</Button>
      </div>
    </section>
  )
}
