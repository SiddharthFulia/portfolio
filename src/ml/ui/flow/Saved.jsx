// Saved work as a list: runs, tables or trained models. Loads, renames, deletes and downloads by itself.
//
//   <Saved kind="runs | datasets | models" model={slug} onOpen={(item) => …} onCompare={(ids) => …} onGone={() => …} empty={<p>…</p>} />
//     model      only those of one model
//     onOpen     an item of the list: for a run t.open(item.id), for a table openDataset(item.id), for a model t.open(item.runId)
//     onCompare  runs only: adds the choice of 2 to 6 runs, and gets their ids
//     onGone     after one was deleted
//     empty      what stands there instead while there is nothing
//   For guests one quiet line says that an account brings the work to every device.
import { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react'
import { Input } from 'antd'
import { Check, Download, Pencil, Trash2, X } from 'lucide-react'
import { changeDataset, deleteDataset, deleteModel, deleteRun, getDataset, getModel, listDatasets, listModels, listRuns, nameModel, nameRun } from '../../../api/ml.js'
import { Button } from '../../../components/ui'
import useSeen from '../../../hooks/useSeen'
import { useWho } from '../../../lib/player/card'
import { saveBlob } from '../../../lib/saveFile'
import { MODELS } from '../../list.js'
import { dropRun, keptRuns } from '../run/kept.js'
import { openDataset } from './datasets.js'
import { many, PLACE, rows, size, when } from './fmt.js'
import { scoreOf } from './score.js'
import { useRuns } from './status.js'
import Trouble from './Trouble.jsx'
import './flow.css'

const Window = lazy(() => import('../../../components/player/Window'))
const MOST = 6, WAIT = 2000 // ms for the stream to tell of every run that goes on, before the list is asked again
const lists = new Set() // the other lists on this page: runs go with their table, models with their run
const TITLE = Object.fromEntries(MODELS.map((m) => [m.slug, m.title]))
const titleOf = (slug) => TITLE[slug] ?? slug.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase())
const plural = (n, one, more = `${one}s`) => `${rows(n)} ${n === 1 ? one : more}`
const fileName = (text) => String(text).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60) || 'table'

/** The names of its scores are asked of a model only when it has some of its own: the others cost nothing. */
function useScore(x) {
  const [names, setNames] = useState(null), score = x && scoreOf(x, names), unknown = Boolean(score) && score.label === null
  useEffect(() => {
    if (!unknown) return undefined
    let on = true
    import('../load.js').then((m) => m.loadNumbers(x.model)).then((m) => m?.scoreNames ?? {}, () => ({})).then((own) => on && setNames(own))
    return () => { on = false }
  }, [unknown, x?.model])
  return unknown ? null : score
}
const STATE = {
  queued: (r) => ['warm', r.position === 1 ? 'Next in the line' : `Place ${rows(r.position || 1)} in the line`],
  feeding: () => ['warm', 'Getting its rows'],
  running: (r) => ['warm', r.of > 1 ? `Learning, ${rows(r.step ?? 0)} of ${rows(r.of)}` : 'Learning'],
  paused: () => ['quiet', 'Rests, and can go on'],
  failed: () => ['bad', 'Did not get to its end'],
  stopped: () => ['quiet', 'Stopped early'],
}
const EARLY = { time: 'ended early: time was up', memory: 'ended early: no memory left' } // it has its scores and its model, of what it had learned by then
const KIND = {
  runs: {
    list: listRuns, rename: nameRun, drop: (x) => (x.here ? dropRun(x.id) : deleteRun(x.id)), one: 'run',
    none: 'No runs yet. Train a model on the server or on the graphics card, and it is listed here.',
    name: (x) => x.name || titleOf(x.model),
    facts: (x) => [x.name ? titleOf(x.model) : null, PLACE[x.where], x.data?.rows ? plural(x.data.rows, 'row') : null, when(x.finishedAt ?? x.createdAt), x.status === 'done' && EARLY[x.early]],
    ask: async (x) => (x.here ? 'Delete this run? What it has learned so far goes with it.' : `Delete this run? Its curves${x.modelId ? ', its scores and its trained model go' : ' and its scores go'} with it.${x.finishedAt ? '' : ' It is stopped first.'}`),
  },
  datasets: {
    list: listDatasets, rename: (id, name) => changeDataset(id, { name }), drop: (x) => deleteDataset(x.id), one: 'table',
    none: 'No tables yet. Read a file and save it, and you find it here the next time.',
    name: (x) => x.name,
    facts: (x) => [`${plural(x.rows, 'row')}, ${plural(x.columns.length, 'column')}`, size(x.bytes), when(x.updatedAt ?? x.createdAt)],
    ask: async (x) => { const { runs } = await getDataset(x.id).catch(() => ({})); return runs ? `Delete this table? ${runs === 1 ? 'One run was trained on it. That run and its model go' : `${rows(runs)} runs were trained on it. They and their models go`} with it.` : 'Delete this table? No run was trained on it.' },
    take: async (x) => { const [{ table }, { toCsv }] = await Promise.all([openDataset(x.id), import('../../data/import.js')]); saveBlob(new Blob([toCsv(table)], { type: 'text/csv' }), `${fileName(x.name)}.csv`) },
    takes: 'Download as CSV',
  },
  models: {
    list: listModels, rename: nameModel, drop: (x) => deleteModel(x.id), one: 'model',
    none: 'No trained models yet. Every run on the server or the graphics card that gets to its end leaves one here.',
    name: (x) => x.name || titleOf(x.model),
    facts: (x) => [x.name ? titleOf(x.model) : null, x.data?.rows ? `learned from ${plural(x.data.rows, 'row')}` : null, size(x.bytes), when(x.createdAt)],
    ask: async () => 'Delete this trained model? The run it came from stays, with its curves and scores.',
    take: async (x) => { const m = await getModel(x.id); saveBlob(new Blob([JSON.stringify({ made: 'siddharthfulia.com/ml', v: 1, model: m.model, title: titleOf(m.model), way: m.way, params: m.params, scores: m.scores, state: m.state })], { type: 'application/json' }), `${fileName(x.name || m.model)}.json`) },
    takes: 'Download the model',
  },
}

function Row({ x, kind, pick, on, full, onPick, onOpen, onGone, onNamed, tell }) {
  const [mode, setMode] = useState(null), [say, setSay] = useState(''), [name, setName] = useState(''), [busy, setBusy] = useState(false), [trouble, setTrouble] = useState(null)
  const id = useId(), box = useRef(null), back = useRef(null), title = kind.name(x), score = useScore(kind.one === 'table' ? null : x), [tone, word] = kind.one === 'run' ? STATE[x.status]?.(x) ?? [] : []
  const close = () => { setMode(null); setTrouble(null) }
  const work = async (act) => { setBusy(true); setTrouble(null); try { await act() } catch (e) { setTrouble(e) } setBusy(false) }
  const open = async (to) => { back.current = to; setTrouble(null); if (to === 'name') setName(title); else { setBusy(true); setSay(await kind.ask(x)); setBusy(false) } setMode(to) }
  // The focus goes into the question, and back to the button that asked it.
  useEffect(() => { if (mode || back.current) box.current?.querySelector(mode === 'name' ? 'input' : mode ? 'button' : `[data-to=${back.current}]`)?.focus() }, [mode])
  const save = () => work(async () => {
    const next = name.trim()
    if (next && next !== title) { onNamed(x.id, (await kind.rename(x.id, next))?.name ?? next); tell(`Renamed to ${next}.`) }
    close()
  })
  const gone = () => work(async () => { await kind.drop(x); tell(`${title} was deleted.`); onGone(x.id) })
  const can = pick ? x.status === 'done' : true
  return (
    <li ref={box} className="mlf-saved-row" data-on={on || undefined} data-off={!can || undefined} onKeyDown={(e) => { if (e.key === 'Escape' && mode) { e.stopPropagation(); close() } }}>
      {mode === 'name' ? (
        <form className="mlf-saved-name" onSubmit={(e) => { e.preventDefault(); save() }}>
          <label className="sr-only" htmlFor={`${id}n`}>New name</label>
          <Input id={`${id}n`} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} />
          <Button variant="secondary" htmlType="submit" loading={busy} aria-label="Save the name" icon={<Check size={18} aria-hidden="true" />} />
          <Button variant="subtle" aria-label="Keep the old name" icon={<X size={18} aria-hidden="true" />} onClick={close} />
        </form>
      ) : mode === 'drop' ? (
        <div className="mlf-saved-ask" role="group" aria-labelledby={`${id}q`}>
          <p id={`${id}q`}><b>{title}</b> {say}</p>
          <div className="mlf-acts"><Button variant="secondary" onClick={close}>Keep it</Button><Button variant="danger" loading={busy} onClick={gone}>Delete</Button></div>
        </div>
      ) : (
        <>
          <Button variant="bare" className="mlf-saved-open" role={pick ? 'checkbox' : undefined} aria-checked={pick ? on : undefined} disabled={!can || (pick && full && !on)} onClick={() => (pick ? onPick(x.id) : onOpen?.(x))}>
            {pick && <span className="mlf-tick" aria-hidden="true">{on && <Check size={14} strokeWidth={3} />}</span>}
            <span className="mlf-saved-words">
              <b>{title}</b>
              <span className="ml-small">{kind.facts(x).filter(Boolean).join(' · ')}</span>
            </span>
            {word ? <span className="mlf-state" data-tone={tone}><i aria-hidden="true" />{word}</span> : score && <span className="mlf-saved-score"><span className="ml-num">{score.text}</span><span className="ml-small">{score.label}</span></span>}
          </Button>
          {!pick && (
            <span className="mlf-saved-acts">
              {kind.take && <Button variant="subtle" aria-label={`${kind.takes}: ${title}`} title={kind.takes} loading={busy && !mode} icon={<Download size={17} aria-hidden="true" />} onClick={() => work(() => kind.take(x))} />}
              {!x.here && <Button variant="subtle" aria-label={`Rename ${title}`} title="Rename" data-to="name" icon={<Pencil size={16} aria-hidden="true" />} onClick={() => open('name')} />}
              <Button variant="subtle" aria-label={`Delete ${title}`} title="Delete" data-to="drop" icon={<Trash2 size={17} aria-hidden="true" />} onClick={() => open('drop')} />
            </span>
          )}
        </>
      )}
      {trouble && <Trouble quiet of={trouble} on={{ retry: () => setTrouble(null) }} />}
    </li>
  )
}

export default function Saved({ kind: which, model, onOpen, onCompare, onGone, empty }) {
  const kind = KIND[which], me = useWho(), box = useRef(null), seen = useSeen(box)
  const [list, setList] = useState(null), [next, setNext] = useState(null), [trouble, setTrouble] = useState(null), [busy, setBusy] = useState(false)
  const [picked, setPicked] = useState(null), [said, setSaid] = useState(''), [login, setLogin] = useState(false)
  const turn = useRef(0)

  const load = useCallback(async () => {
    const mine = ++turn.current
    setTrouble(null)
    const resting = which === 'runs' ? (await keptRuns()).filter((e) => e.where === 'browser' && (!model || e.slug === model)).map((e) => ({ id: e.id, here: true, model: e.slug, name: e.name, where: 'browser', status: 'paused', createdAt: e.at })) : []
    try {
      const got = await kind.list({ model })
      if (mine === turn.current) { setList([...resting, ...got.items]); setNext(got.next) }
    } catch (e) { if (mine === turn.current) { setTrouble(e); setList((old) => old ?? (resting.length ? resting : null)) } }
  }, [which, kind, model])
  // Somebody who signs in or out sees other things.
  useEffect(() => { setList(null); setPicked(null); load(); return () => { turn.current += 1 } }, [load, me.kind, me.id])

  // What goes on tells by itself how it stands. After a gap the stream speaks of all runs that still go on: only when one of ours is not among them the list is asked again.
  const goes = which === 'runs' ? list?.filter((x) => !x.here && !x.finishedAt).map((x) => x.id) ?? [] : [], due = useRef(new Set()), wait = useRef(0)
  const look = async () => {
    const mine = turn.current, got = due.current.size ? await kind.list({ model }).catch(() => null) : null
    if (got && mine === turn.current) setList((old) => { const now = new Map(got.items.map((x) => [x.id, x])); return old?.map((x) => now.get(x.id) ?? x) ?? old })
  }
  useRuns(seen && which === 'runs' && list?.length > 0, ({ run, id = run?.id, gone: dropped, again }) => {
    if (again) { due.current = new Set(goes); clearTimeout(wait.current); wait.current = setTimeout(look, WAIT); return }
    due.current.delete(id)
    setList((old) => {
      if (dropped) return old?.filter((x) => x.id !== id) ?? old
      if (!old || old.some((x) => x.id === id)) return old?.map((x) => (x.id === id ? run : x)) ?? old
      const at = old.findLastIndex((x) => x.here) + 1 // one that was begun somewhere else just now
      return model && run.model !== model ? old : [...old.slice(0, at), run, ...old.slice(at)]
    })
  })
  useEffect(() => () => clearTimeout(wait.current), [])

  const more = async () => { setBusy(true); try { const got = await kind.list({ model, after: next }); setList((old) => [...old, ...got.items.filter((x) => !old.some((o) => o.id === x.id))]); setNext(got.next) } catch (e) { setTrouble(e) } setBusy(false) }
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  useEffect(() => { lists.add(load); return () => lists.delete(load) }, [load])
  const gone = (id) => { if (which !== 'models') for (const other of lists) if (other !== load) other(); setList((old) => old.filter((x) => x.id !== id)); setTimeout(() => box.current?.focus({ preventScroll: true }), 0); onGone?.() }
  const named = (id, name) => setList((old) => old.map((x) => (x.id === id ? { ...x, name } : x)))
  const able = onCompare && which === 'runs' && (list?.filter((x) => x.status === 'done').length ?? 0) > 1

  return (
    <div className="mlf-saved" ref={box} tabIndex={-1}>
      <p className="sr-only" role="status">{said}</p>
      {able && (
        <div className="mlf-saved-head">
          <p className="ml-small">{!picked ? next ? `The newest ${rows(list.length)} runs` : plural(list.length, 'run') : picked.length < 2 ? `Choose 2 to ${MOST} runs.` : `${picked.length} of ${MOST} chosen.`}</p>
          <div className="mlf-acts">
            {picked && <Button variant="primary" disabled={picked.length < 2} onClick={() => onCompare(picked)}>{picked.length < 2 ? 'Compare' : `Compare ${picked.length} runs`}</Button>}
            <Button variant={picked ? 'subtle' : 'secondary'} onClick={() => setPicked(picked ? null : [])}>{picked ? 'Done' : 'Compare runs'}</Button>
          </div>
        </div>
      )}
      {trouble && <div className="mlf-saved-trouble"><Trouble quiet of={trouble} on={{ retry: load }} /></div>}
      {!list && !trouble && <ul className="mlf-saved-list" aria-hidden="true">{[0, 1, 2].map((i) => <li key={i} className="mlf-saved-row mlf-saved-wait"><i /><i /></li>)}</ul>}
      {list?.length === 0 && !trouble && (empty ?? <p className="mlf-saved-none">{kind.none}</p>)}
      {list?.length > 0 && (
        <ul className="mlf-saved-list" aria-label={which === 'datasets' ? 'Saved tables' : which === 'runs' ? 'Runs' : 'Trained models'}>
          {list.map((x) => <Row key={x.id} x={x} kind={kind} pick={Boolean(picked)} on={picked?.includes(x.id) ?? false} full={picked?.length >= MOST} onPick={toggle} onOpen={onOpen} onGone={gone} onNamed={named} tell={setSaid} />)}
        </ul>
      )}
      {(next || (me.kind === 'guest' && list?.length > 0)) && (
        <div className="mlf-saved-foot">
          {next ? <Button variant="secondary" loading={busy} onClick={more}>Show more</Button> : <span />}
          {me.kind === 'guest' && list?.length > 0 && <p className="ml-small">Want this on every device? <Button variant="bare" className="ml-link" onClick={() => setLogin(true)}>Sign in</Button></p>}
        </div>
      )}
      {login && <Suspense fallback={null}><Window view="login" onClose={() => setLogin(false)} /></Suspense>}
    </div>
  )
}
