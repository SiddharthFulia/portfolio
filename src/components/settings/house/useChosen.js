// What was chosen from a list. It stands in the history entry and not in the address, so
// that no player's ID gets into one. On a narrow window the choice lies over the list:
// there it is an entry of its own, and the browser's Back closes it.
//   led   another tab may lead here with ?name=…, as to a table of the database. That counts
//         until something else is chosen, and then it goes out of the address.
import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const without = (search, name) => { const all = new URLSearchParams(search); all.delete(name); return `?${all}` }

export default function useChosen(name, wide, led = false) {
  const { search: now, state } = useLocation(), navigate = useNavigate(), search = led ? without(now, name) : now
  const id = state?.[name] ?? (led ? new URLSearchParams(now).get(name) : null), over = !!state?.over
  const choose = useCallback((next) => navigate({ search }, { replace: wide, state: next == null ? null : { [name]: next, over: !wide } }), [navigate, search, name, wide])
  const back = useCallback(() => (over ? navigate(-1) : navigate({ search }, { replace: true, state: null })), [navigate, over, search])
  return [id, choose, back]
}
