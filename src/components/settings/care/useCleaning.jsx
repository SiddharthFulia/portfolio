// Settings → Storage: what joins the measured disk with what can be cleaned. Gives back what
// the rows of DiskUsage.jsx need, and the lower edge with the choice or the job at work.
import { useEffect, useRef, useState } from 'react'
import { adminDiskMeasure } from '../../../api/ai'
import { openVault } from '../../../api/care'
import { Button } from '../../ui'
import { looked } from './unused'
import { Edge } from './Advice'
import Dock from './Dock'
import Question from './Question'
import { canGo, cleanOrder, count, free, goneSince, measureAfter, size, trouble, worth } from './rules'
import useCare, { isTaken, look, put } from './store'
import useAdvice from './useAdvice'

function Pick({ items, all, chosen, setChosen, onGo }) {
  const picked = all.filter((i) => chosen.has(i.id)), known = all.reduce((n, i) => n + (i.sizeBytes ?? 0), 0)
  if (!all.length) return <div className="cr-pick"><p>{items.some(worth) ? 'Nothing can be cleaned from here right now. The list says why.' : 'Nothing to clean. What can go is gone already.'}</p></div>
  return (
    <div className="cr-pick">
      <p aria-live="polite">{picked.length ? <><b>{picked.length} chosen</b> of {count(all.length, 'thing', 'things')} that can go</> : known ? <><b>{size(known)}</b> can go right now</> : `${count(all.length, 'thing', 'things')} can go right now`}</p>
      <div>
        <Button onClick={() => setChosen(new Set(picked.length ? [] : all.map((i) => i.id)))}>{picked.length ? 'Choose none' : 'Choose all'}</Button>
        <Button variant={picked.length ? 'danger' : 'secondary'} disabled={!picked.length} onClick={() => onGo(picked)}>{picked.length ? free(picked) : 'Free the chosen'}</Button>
      </div>
    </div>
  )
}

/** No answer yet, or none at all. An older server has no such thing: then nothing stands here, as before. */
function Without({ error }) {
  if (!error) return <div className="cr-pick"><p>Asking the server what can be cleaned.</p></div>
  const shut = error.code === 'VAULT'
  return <div className="cr-pick"><p>{shut ? 'The vault is closed, so nothing can be cleaned.' : 'What can be cleaned isn\'t known yet: the server doesn\'t answer.'}</p><div><Button onClick={async () => { if (!shut || await openVault()) look() }}>{shut ? 'Open the vault' : 'Try again'}</Button></div></div>
}

export default function useCleaning({ usage, onAsk }) {
  const state = useCare(), { care, error, jobs, job, gone: lost, ended, last } = state
  const [old, setChosen] = useState(() => new Set()), [order, setOrder] = useState(null), [mine, setMine] = useState(false)
  const result = usage?.result, on = !!care?.supported

  // After a cleaning the numbers on show are old: the disk is measured once more.
  const wanted = on ? measureAfter(usage, jobs ?? [], last) : null, asked = useRef(null), then = useRef(onAsk)
  then.current = onAsk
  useEffect(() => {
    if (!wanted || asked.current === wanted) return
    asked.current = wanted
    adminDiskMeasure(true).then(() => then.current())
  }, [wanted])
  // New numbers of the disk are new sizes of what can go.
  const measured = result?.measuredAt, known = useRef(measured)
  useEffect(() => { if (known.current !== measured) { known.current = measured; look() } }, [measured])

  const gone = goneSince(result, jobs ?? []), items = (on && care.items) || [], all = canGo(items).filter((i) => !gone.has(i.id))
  const busy = isTaken(state)
  // Where the server says what nobody uses, that is chosen already (useAdvice.jsx). On an older one nothing is.
  const advice = useAdvice({ state, all, gone, busy, ask: (some) => ask(cleanOrder(some)) }), chosen = advice.on ? advice.chosen : old
  const choose = (id, yes) => { if (job?.end) put(); if (advice.on) advice.choose(id, yes); else setChosen((was) => { const next = new Set(was); if (yes) next.add(id); else next.delete(id); return next }) }
  const ask = (next) => { setMine(false); setOrder(next) }
  const foot = (
    <>
      <Dock care={state} mine={mine}>
        {advice.on ? !advice.sight && advice.picked.length > 0 && <Edge picked={advice.picked} free={free(advice.picked)} onGo={() => ask(cleanOrder(advice.picked))} /> : on ? <Pick items={items} all={all} chosen={chosen} setChosen={setChosen} onGo={(picked) => ask(cleanOrder(picked))} /> : care || error?.code === 'OLD' ? null : <Without error={error} />}
      </Dock>
      <Question order={order} onDone={() => { setMine(true); setChosen(new Set()); advice.clear() }} onClose={() => setOrder(null)} />
    </>
  )
  return { foot, card: advice.card, wait: advice.wait, disk: care?.disk, cleaning: on ? { hidden: care.hidden, items: items.filter((i) => !advice.on || looked(i)), gone: advice.on ? advice.gone : gone, rights: care.rights, advised: advice.on, chosen, choose, busy, turn: ended, ask: (some) => ask(cleanOrder(some)), order: ask } : null }
}
