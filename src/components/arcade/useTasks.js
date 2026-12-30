// Small first tasks for games where nobody wins or loses. One after the other
// stands in the place of the goal; what is solved stays solved in this browser.
//   const tasks = useTasks('powder', [{ id: 'rain', text: 'make it rain.' }], 'Pour and watch.')
//   tasks.goal     the sentence for GameShell: the next task, or the last argument
//   tasks.row      for GameShell's `numbers`
//   tasks.note     for a few seconds after one is solved, else ''
//   tasks.solve(id)     true when it was still open
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Star } from 'lucide-react'

const KEY = (slug) => `codex.${slug}.tasks`
const read = (slug) => { try { const list = JSON.parse(localStorage.getItem(KEY(slug))); return Array.isArray(list) ? list : [] } catch { return [] } }
const save = (slug, list) => { try { localStorage.setItem(KEY(slug), JSON.stringify(list)) } catch { /* private window */ } }

export default function useTasks(slug, tasks, rest) {
  const [done, setDone] = useState(() => read(slug)), [note, setNote] = useState('')
  const now = useRef(done), all = useRef(tasks)
  all.current = tasks
  const solve = useCallback((id) => {
    if (now.current.includes(id) || !all.current.some((t) => t.id === id)) return false
    now.current = [...now.current, id]
    save(slug, now.current)
    setDone(now.current)
    const next = all.current.find((t) => !now.current.includes(t.id))
    setNote(next ? `Solved. Next: ${next.text}` : 'All tasks are solved.')
    return true
  }, [slug])
  useEffect(() => {
    if (!note) return undefined
    const t = setTimeout(() => setNote(''), 5000)
    return () => clearTimeout(t)
  }, [note])
  const got = tasks.filter((t) => done.includes(t.id)).length, open = tasks.find((t) => !done.includes(t.id))
  const row = useMemo(() => ({ label: 'Tasks', value: got, of: tasks.length, Icon: Star, gold: true }), [got, tasks.length])
  return { goal: open ? `Task: ${open.text}` : rest, row, note, solve }
}
