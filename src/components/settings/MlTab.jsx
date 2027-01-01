// Settings → Machine learning: what goes on there, and whatever the owner wants to do about it.
//
//   • Now:   both places with who is training, the line, the card, memory and room, every second.
//            A run can be stopped, a place closed for new runs.
//   • Days:  how many runs, how long they were at work, how many went wrong.
//   • Lists: runs, tables, models and people, to search, filter, choose and delete.
//   • What was pressed here lately.
//
// The owner sees names, sizes, models, times and whose it is. Never what is in a table or what came
// out of a run: the server has no route for that.
import { useEffect, useRef, useState } from 'react'
import { DownOutlined } from '@ant-design/icons'
import { mlPressed } from '../../api/mlOwner'
import useMedia from '../../hooks/useMedia'
import useSeen from '../../hooks/useSeen'
import { when } from '../../ml/ui/flow/fmt.js'
import { Bone } from '../ui'
import useAnswer from './house/useAnswer'
import useChosen from './house/useChosen'
import Days from './ml/Days'
import Lists, { EMPTY } from './ml/Lists'
import Live from './ml/Live'
import { pressWords } from './ml/say'
import useLive from './ml/useLive'
import './house/house.css'
import './ml/ml.css'

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Pressed({ turn }) {
  const [open, setOpen] = useState(false), { data, error } = useAnswer(open ? turn : null, mlPressed)
  return (
    <section aria-label="What you did here" className="hs-panel mlo-pressed">
      <details className="mlo-lines" onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary className="mlo-line"><span>What you did here lately</span><DownOutlined aria-hidden className="hs-turn" /></summary>
        {!data ? error ? <p role="alert" className="hs-none">{error}</p> : <Bone className="h-24" />
          : data.items.length ? <ul className="hs-lines mlo-log">{data.items.map((p, i) => <li key={`${p.at}${i}`}><b>{pressWords(p)}</b><span>{when(p.at)}</span></li>)}</ul>
            : <p className="hs-none">Nothing yet. What you stop, delete or close stands here, without names.</p>}
      </details>
    </section>
  )
}

export default function MlTab() {
  const wide = useMedia('(min-width: 1024px)'), root = useRef(null), lists = useRef(null), seen = useSeen(root), live = useLive(seen)
  const [view, setView] = useState(EMPTY), [turn, setTurn] = useState(0), [, choose] = useChosen('ml', wide)
  const changed = () => setTurn((n) => n + 1)
  const go = (next) => { setView({ ...EMPTY, ...next }); lists.current.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' }) }
  // A place that was closed or opened is in the log as well.
  const closed = live.now?.on ? `${!!live.now.server.closed}${!!live.now.gpu.closed}` : '', was = useRef('')
  useEffect(() => { if (closed && was.current && was.current !== closed) changed(); if (closed) was.current = closed }, [closed])
  return (
    <div className="hs mlo" ref={root}>
      <Live live={live} onShow={(run) => { go({ person: run.person }); choose(`runs:${run.id}`) }} onStopped={changed} />
      <Days turn={turn} onModel={(model) => go({ model })} />
      <Lists view={view} onView={(more) => setView((was) => ({ ...was, ...more }))} onChanged={changed} wide={wide} seen={seen} box={lists} />
      <Pressed turn={turn} />
    </div>
  )
}
