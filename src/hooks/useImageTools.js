// What the hosted picture models can do right now, shared by the whole tab:
//
//   const { status, make, edit, check } = useImageTools()
//
// make     words to a picture: { ok, providers: ['cloudflare', …], kind }
// edit     a photo and words: the same
// status   'checking' | 'known' | 'unknown' (the server did not answer; the tools
//          are offered then, and a real try shows the rest)
// check()  asks again, after something failed
//
// GET /api/image-tools remembers what the providers said, so this is a small
// question. It is asked again every minute while something is off.
import { useSyncExternalStore } from 'react'
import { getImageTools } from '../api/ai'

const OLD = 60_000
const OPEN = { ok: true, providers: ['cloudflare'] }

let state = { status: 'checking', make: OPEN, edit: OPEN, check: ask }
let askedAt = 0, asking = false, timer = null
const listeners = new Set()

const plan = () => {
  clearTimeout(timer)
  if (listeners.size && !document.hidden && !(state.make.ok && state.edit.ok)) timer = setTimeout(ask, OLD)
}

async function ask() {
  if (asking) return
  asking = true
  const { data } = await getImageTools()
  asking = false
  askedAt = Date.now()
  state = data?.make && data?.edit
    ? { ...state, status: 'known', make: data.make, edit: data.edit }
    : { ...state, status: 'unknown', make: OPEN, edit: OPEN }
  listeners.forEach((fn) => fn())
  plan()
}

const onVisible = () => {
  if (!document.hidden && Date.now() - askedAt > OLD) ask()
  else plan()
}

function subscribe(fn) {
  listeners.add(fn)
  if (listeners.size === 1) { document.addEventListener('visibilitychange', onVisible); onVisible() }
  return () => {
    listeners.delete(fn)
    if (listeners.size) return
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', onVisible)
  }
}

export default function useImageTools() {
  return useSyncExternalStore(subscribe, () => state)
}

/** Nothing the visitor changes would help: the model itself is out. */
export const isOut = (kind) => ['key', 'model', 'none', 'allowance'].includes(kind)
