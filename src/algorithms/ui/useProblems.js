// The names of all problems for a page, fetched as soon as somebody wants them.
//   const { list, error, again } = useProblems(wanted)       list: null while they come
import { useEffect, useState } from 'react'
import { loadProblems } from './hub/find.js'

let here = null // what has been loaded stays, so that a view that opens later has it at once
export function useProblems(wanted) {
  const [state, setState] = useState({ list: here, error: false }), [turn, setTurn] = useState(0)
  useEffect(() => {
    if (!wanted || state.list) return undefined
    let on = true
    loadProblems().then((list) => { here = list; if (on) setState({ list, error: false }) }, () => on && setState({ list: null, error: true }))
    return () => { on = false }
  }, [wanted, state.list, turn])
  return { ...state, again: () => { setState({ list: null, error: false }); setTurn(turn + 1) } }
}
