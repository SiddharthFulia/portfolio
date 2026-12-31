// Into a room and out again without a trace: whoever leaves stands in the lobby, and Back
// leads to where they were before, not to the table they have just left.
//
//   useStepIn()                on /play
//   const out = useStepOut()   in a room: out() leads to /play, and out({ game, computer })
//                              opens the dialog for a new table there, see wished()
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

// A step back can carry nothing with it, so what the lobby is to do waits here for it.
let wish = null
export const wished = () => wish
export const granted = () => { wish = null }

export function useStepOut() {
  const navigate = useNavigate()
  return useCallback((set = null) => {
    if (!behind()) { navigate('/play', { replace: true, state: set && { set } }); return }
    wish = set
    navigate(-1)
  }, [navigate])
}
