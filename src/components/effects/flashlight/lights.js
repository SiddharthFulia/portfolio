// Is the light switched off? Known only to this visit: a reload starts lit.
import { useSyncExternalStore } from 'react'

let dark = false
let start = null // where the switch was pressed, [x, y]
const listeners = new Set()

function turn(to) {
  if (dark === to) return
  dark = to
  listeners.forEach((fn) => fn())
}

/** event: the click on the switch. The beam starts there. */
export function lightsOut(event) {
  start = event?.detail ? [event.clientX, event.clientY] : null
  turn(true)
}
export const lightsOn = () => turn(false)
export const isDark = () => dark
export const startPoint = () => start
export const useDark = () => useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn) }, isDark)

// Pages to look around on. On the others there is a form to fill in, a tool to
// use or a game to play, and the dark would only be in the way.
const WORK = /^\/(contact|settings|deepfake|ai\/.+|codex\/.+|algorithms\/.+|chess(-classic|\/.+)?|simple-game(\/.+)?|runner|hand|gesture-memes|gesture-hammy|qr(\/.+)?|osint|tools(\/.+)?|yt-dl|pathfinding|physics|atoms|chernobyl)\/?$/
export const canDarken = ({ pathname, search }) => !WORK.test(pathname) && !/[?&]exp=/.test(search) // exp: an open demo of the Lab
