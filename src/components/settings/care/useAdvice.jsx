// Settings → Storage: joins what the server says nobody uses (unused.js) with the choice and the
// job at work, for the card at the top (Advice.jsx) and the rows below. One choice for the whole
// page: what is ticked in the card is ticked in its row too, and there is one sum.
import { useEffect, useMemo, useRef, useState } from 'react'
import Advice from './Advice'
import { afterJob, barOf, chosenOf, departures, knows, lastCleaned, looksSays, picksOf, refusals, rightsSays, seenWith, standOf, stepOf, stillIn } from './unused'
import { canGo, free } from './rules'
import { look } from './store'

const SOON = 3000, PATIENT = 2500

/** Before the first answer nothing is drawn that would have to move for it, but nobody waits long for a slow one. */
function useLate(on) {
  const [late, setLate] = useState(false)
  useEffect(() => { if (!on) return undefined; const t = setTimeout(() => setLate(true), PATIENT); return () => clearTimeout(t) }, [on])
  return late
}

//   state   what useCare() says    all   what can be cleaned right now    gone   the ids that went since the disk was measured
//   since   when the sizes on show were found
//   ask(items)   opens the question
// → { card, wait, on, chosen, picked, sight, choose, clear, gone }
export default function useAdvice({ state, all, gone: measured, since: fresh, busy, ask }) {
  const { care, error, jobs, job, lines } = state
  const [touched, setTouched] = useState(() => new Map()), [sight, setSight] = useState(false), [stayed, setStayed] = useState(() => new Map()), [left, setLeft] = useState(() => new Map())
  const on = knows(care), late = useLate(!care && !error), asking = !care && !error
  const looking = on && !!care.advice.looking

  // While it looks, it is asked again soon. That costs the server nothing.
  useEffect(() => { if (!looking) return undefined; const t = setInterval(() => { if (!document.hidden) look() }, SOON); return () => clearInterval(t) }, [looking])
  // What something began to use in the last moment isn't recommended until the server has looked again.
  // What went isn't offered again until its size is newer, also when something else stayed and the job is put away.
  useEffect(() => {
    const back = refusals(lines), off = departures(job, lines)
    if (back.size) setStayed((was) => new Map([...was, ...back]))
    if (off.size) setLeft((was) => new Map([...was, ...off]))
  }, [job, lines])

  const went = new Set(job ? (job.ids ?? []).filter((id) => stepOf(id, job, lines) === 'gone') : []), gone = new Set([...measured, ...went, ...stillIn(left, fresh)])
  const inUse = stillIn(stayed, care?.advice?.lookedAt), picks = picksOf(care, new Set([...gone, ...inUse]))
  const here = all.filter((i) => !gone.has(i.id)), chosen = chosenOf(here, picks, touched), picked = here.filter((i) => chosen.has(i.id)).sort((a, b) => (b.sizeBytes ?? 0) - (a.sizeBytes ?? 0))

  // The server forgets a thing that is gone, the row stays until the job is put away.
  const seen = useRef(new Map()), base = useRef({ care: null, gone })
  seen.current = seenWith(seen.current, care?.items, went)
  if (base.current.care !== care) base.current = { care, gone: went }
  const since = [...went].filter((id) => !base.current.gone.has(id)).reduce((n, id) => n + (seen.current.get(id)?.sizeBytes ?? 0), 0)

  const now = Date.now(), notes = on ? [looksSays(care, gone), rightsSays(care), job ? null : lastCleaned(jobs, now)].filter(Boolean) : []
  const rows = useMemo(() => {
    const ids = new Set(picks.map((i) => i.id)), at = new Map(picks.map((item) => [item.id, { item, step: stepOf(item.id, job?.end ? null : job, lines) }]))
    if (job?.kind === 'clean') for (const id of job.ids ?? []) if (!ids.has(id) && seen.current.has(id)) { const step = stepOf(id, job, lines); at.set(id, { item: seen.current.get(id), step, say: step === 'stays' ? lines.findLast((l) => l.step === id)?.say : null }) }
    return [...at.values()].sort((a, b) => b.item.sizeBytes - a.item.sizeBytes)
  }, [care, job, lines, picks.map((i) => i.id).join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const stand = asking ? 'asking' : standOf(care, picks), over = on && !!job?.end && job.kind === 'clean' && !picks.length && rows.length > 0
  const done = over && job.freedBytes > 0 ? job.freedBytes : null, kept = over && rows.some((r) => r.step === 'stays')

  const touch = (ids, yes) => setTouched((was) => { const next = new Map(was); ids.forEach((id) => next.set(id, yes)); return next })
  const card = (on || (asking && late)) && (
    <Advice stand={stand} rows={on ? rows : []} names={on ? canGo(care.items).sort((a, b) => (b.sizeBytes ?? 0) - (a.sizeBytes ?? 0)) : []} picks={picks} chosen={chosen} bar={barOf(care?.disk, done ? [] : picked, since)}
      free={picked.length ? free(picked) : null} busy={busy} done={done} kept={kept} lookedAt={on ? care.advice.lookedAt : null} looking={looking} notes={notes}
      onChoose={(id, yes) => touch([id], yes)} onAll={() => touch((chosen.size ? here : picks).map((i) => i.id), !chosen.size)} onGo={() => ask(picked)} onAgain={look} onSight={setSight} />
  )
  return { card, wait: asking && !late, on, chosen, picked, sight, gone, choose: (id, yes) => touch([id], yes), clear: () => setTouched(afterJob) }
}
