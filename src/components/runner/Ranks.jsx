// The list of the best runs over the stage, one for each of the four speeds, and
// the name somebody runs under.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Input } from 'antd'
import { ArrowLeft } from 'lucide-react'
import { getGameLeaderboard } from '../../api/ai'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Button } from '../ui'
import { LEVELS } from './rules'

const NAME_KEY = 'sid-runner-name'
/** The name for the list. 'sid' was filled in for everybody: that is nobody's choice. */
export const readName = () => { try { const n = localStorage.getItem(NAME_KEY)?.trim(); return n && n !== 'sid' ? n : '' } catch { return '' } }
export const saveName = (name) => { try { localStorage.setItem(NAME_KEY, name) } catch { /* private mode */ } }

export function NameField({ value = '', onSave, label = 'Your name for the list of best runs' }) {
  const [text, setText] = useState(value)
  const good = text.trim()
  return (
    <form className="hr-name" onSubmit={(e) => { e.preventDefault(); if (good) onSave(good) }} onKeyDown={(e) => e.stopPropagation()}>
      <label>
        {label}
        <Input size="large" value={text} maxLength={32} autoComplete="nickname" onChange={(e) => setText(e.target.value)} />
      </label>
      <Button htmlType="submit" size="large" disabled={!good || good === value}>Save</Button>
    </form>
  )
}

export default function Ranks({ level, name, mine, sent, onName, onRetry, onClose }) {
  const [of, setOf] = useState(level)
  const [rows, setRows] = useState(null) // null: on its way, false: not reachable
  const [renaming, setRenaming] = useState(false)
  const back = useRef(null)

  const load = useCallback(async () => {
    setRows(null)
    const { data, error } = await getGameLeaderboard({ difficulty: of, limit: 10 })
    return error ? false : (data?.items ?? [])
  }, [of])
  useEffect(() => {
    let gone = false
    if (sent !== 'sending') load().then((r) => { if (!gone) setRows(r) })
    return () => { gone = true }
  }, [load, sent])

  useEffect(() => {
    back.current?.focus({ preventScroll: true })
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <div className="hr-ranks" role="dialog" aria-label="Best runs" data-lenis-prevent>
      <div className="hr-ranks-in">
        <header>
          <Button ref={back} variant="bare" className="hr-back" aria-label="Back to the game" onClick={onClose}><ArrowLeft size={20} aria-hidden /></Button>
          <h2>Best runs</h2>
        </header>
        <CategoryRail label="Speed" value={of} onChange={setOf} marks={false} small options={Object.entries(LEVELS).map(([key, l]) => ({ key, label: l.label }))} />
        <div aria-live="polite">
          {rows === false ? (
            <p className="hr-note">The list cannot be reached right now. Your own best is kept in this browser. <Button variant="subtle" onClick={() => { if (sent === 'failed') onRetry(); else load().then(setRows) }}>Try again</Button></p>
          ) : rows === null ? <p className="hr-note">Loading the list</p>
            : rows.length === 0 ? <p className="hr-note">Nobody has run here yet.</p> : (
              <ol>
                {rows.map((r, i) => (
                  <li key={r.id ?? i} data-mine={(mine && r.id === mine) || undefined} style={{ '--i': i }}>
                    <span>{i + 1}</span>
                    <b><span>{r.playerName}</span>{r.revived ? <em>went on once</em> : null}</b>
                    <span>{Number(r.distance).toLocaleString()} m</span>
                    <strong>{Number(r.score).toLocaleString()}</strong>
                  </li>
                ))}
              </ol>
            )}
        </div>
        {name && !renaming
          ? <p className="hr-as">You run as <b>{name}</b> <Button variant="subtle" onClick={() => setRenaming(true)}>Change</Button></p>
          : <NameField value={name} onSave={(n) => { onName(n); setRenaming(false) }} />}
      </div>
    </div>
  )
}
