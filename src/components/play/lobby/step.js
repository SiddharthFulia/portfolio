// Into a room and out again without a trace: whoever leaves stands in the lobby, and Back
// leads to where they were before, not to the table they have just left.
//
//   useStepIn()                on /play
//   const out = useStepOut()   in a room: out() leads to /play
//
// The router numbers the steps of the history, and the browser keeps the number over a reload.
import { useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const NOTE = 'play-step', step = () => window.history.state?.idx

/** Notes which step is the room when somebody goes there from here: then the lobby is right behind it. */
export const useStepIn = () => useEffect(() => {
  const lobby = step()
  return () => { try { if (window.location.pathname.startsWith('/play/') && step() === lobby + 1) sessionStorage.setItem(NOTE, step()) } catch { /* private mode */ } }
}, [])

const behind = () => { try { return sessionStorage.getItem(NOTE) === String(step()) } catch { return false } }

export function useStepOut() {
  const navigate = useNavigate()
  return useCallback(() => (behind() ? navigate(-1) : navigate('/play', { replace: true })), [navigate])
}
