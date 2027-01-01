// The names of all problems for a page, fetched as soon as somebody wants them.
//   const { list, error, again } = useProblems(wanted)            list: null while they come
//   const { list, error, again } = useProblems(wanted, true)      with their other names, to search in
import { useEffect, useState } from 'react'

const here = { lists: null, search: null } // what has been loaded stays, so that a view that opens later has it at once
export function useProblems(wanted, toSearch = false) {
  const [state, setState] = useState({ ...here, error: false }), [turn, setTurn] = useState(0), kind = toSearch ? 'search' : 'lists', list = state[kind]
  useEffect(() => {
    if (!wanted || list) return undefined
    let on = true
    import('./hub/find.js').then((m) => (toSearch ? m.loadToSearch() : m.loadProblems())).then((got) => { here[kind] = got; if (on) setState({ ...here, error: false }) }, () => on && setState({ ...here, error: true }))
    return () => { on = false }
  }, [wanted, list, kind, toSearch, turn])
  return { list, error: state.error && !list, again: () => { setState({ ...here, error: false }); setTurn(turn + 1) } }
}
