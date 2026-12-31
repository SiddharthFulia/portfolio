// What was chosen from a list. It stands in the history entry and not in the address, so
// that no player's ID gets into one. On a narrow window the choice lies over the list:
// there it is an entry of its own, and the browser's Back closes it.
import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

export default function useChosen(name, wide) {
  const { search, state } = useLocation(), navigate = useNavigate()
  const id = state?.[name] ?? null, over = !!state?.over
  const choose = useCallback((next) => navigate({ search }, { replace: wide, state: next == null ? null : { [name]: next, over: !wide } }), [navigate, search, name, wide])
  const back = useCallback(() => (over ? navigate(-1) : navigate({ search }, { replace: true, state: null })), [navigate, over, search])
  return [id, choose, back]
}
