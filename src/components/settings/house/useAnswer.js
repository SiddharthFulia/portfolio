// One question to the server, asked again when its key changes.
//   ask   () => { data, error, status }, one of the admin… functions of api/ai.js
//   key   null: nothing to ask
// -> { data, error, status, busy, old, again }
//   old   what is here still belongs to the key before; a page can keep it on show meanwhile
import { useCallback, useEffect, useRef, useState } from 'react'

export default function useAnswer(key, ask) {
  const [got, setGot] = useState({ key: null, turn: 0, data: null, error: null, status: 0 }), [turn, setTurn] = useState(0)
  const asking = useRef(ask)
  asking.current = ask
  useEffect(() => {
    if (key == null) return undefined
    let on = true
    asking.current().then(({ data, error, status }) => {
      // Asked again without an answer: what was there stays, with the error beside it.
      if (on) setGot((was) => ({ key, turn, data: error && was.key === key ? was.data : data, error, status }))
    })
    return () => { on = false }
  }, [key, turn])
  const again = useCallback(() => setTurn((n) => n + 1), []), shut = got.status === 401
  // It was refused because the vault is closed: asked again as soon as that is open.
  useEffect(() => {
    if (!shut) return undefined
    const opened = () => { if (localStorage.getItem('sid-vault-token')) again() }
    window.addEventListener('sid-vault-change', opened)
    return () => window.removeEventListener('sid-vault-change', opened)
  }, [shut, again])
  return { ...got, busy: key != null && (got.key !== key || got.turn !== turn), old: got.key !== key, again }
}
