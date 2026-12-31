// The clock and the hands of an action game on a canvas, the same for each:
// whole steps of 1/60 s however fast the screen is, a start with the first
// press, a pause when the tab is hidden, keys, mouse and fingers.
//
//   const arena = makeArena(area, host, { step, move, draw, busy })
//     step()          1/60 s of the rules, only while the game runs
//     move(n, gone)   the picture goes on by n frames (0 while feel.hold())
//     draw(rest)      `rest` of the next step has passed already (fixedSteps.js)
//     busy()          something still moves after the end
//   host.current = { keys, onMode(mode), onAgain() }      keys: useHeldKeys()
//
//   arena.mode        ready, playing, paused, won, over
//   arena.after(s)    after each step: the run has ended (s.over), or has just
//                     reached its goal (s.won). Then a card stands over the
//                     board, and goOn() or Enter goes on with the same run
//   arena.held('ArrowLeft', 'a')      one of these keys is down
//   arena.hand        { x, y, down, tap }: where the mouse or a finger is on the
//                     page (null before it was seen), whether it presses, and
//                     whether it, Space or Enter was pressed since the last step
//   arena.press(key)  for useHeldKeys(): starts, and Enter begins again
import makeFeel from './feel'
import { fixedSteps } from './fixedSteps'
import { getSfx } from './sfx'

export default function makeArena(area, host, { step, move, draw, busy }) {
  const feel = makeFeel(), steps = fixedSteps(), hand = { x: null, y: null, down: false, tap: false }
  let mode = 'ready', last = 0, raf = 0, ended = 0, told = null
  const set = (m) => {
    if (m === mode) return
    mode = m
    if (m === 'over' || m === 'won') ended = performance.now()
    host.current.onMode(m)
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(3, (now - last) / (1000 / 60)), due = steps(now)
    last = now
    if (mode === 'paused' || gone <= 0 || ((mode === 'over' || mode === 'won') && !feel.busy && !busy())) return
    const n = feel.steps(gone)
    for (let i = 0; n && i < due && mode === 'playing'; i++) { step(); hand.tap = false }
    move(n, gone)
    draw(steps.rest)
  }

  // The mouse steers from anywhere, a finger only on the board.
  const point = (e) => { if (e.pointerType === 'mouse' || area.contains(e.target)) { hand.x = e.clientX; hand.y = e.clientY } }
  const down = (e) => {
    if (e.button) return
    point(e)
    hand.down = hand.tap = true
    if (mode === 'ready') set('playing')
  }
  const up = () => { hand.down = false }
  const pause = () => { if (mode === 'playing') set('paused') }
  const away = () => { if (document.hidden) pause() }
  const goOn = () => { hand.down = hand.tap = false; set('playing') }
  const heard = [[window, 'pointermove', point], [area, 'pointerdown', down], [window, 'pointerup', up], [window, 'pointercancel', up], [window, 'blur', up], [document, 'visibilitychange', away]]
  heard.forEach(([on, what, does]) => on.addEventListener(what, does, { passive: true }))
  raf = requestAnimationFrame((now) => { last = now; steps(now); frame(now) })

  return {
    feel, hand, set, pause,
    get mode() { return mode },
    held: (...names) => names.some((name) => host.current.keys.current[name]),
    press(key) {
      if (key === 'Enter' && (mode === 'over' || mode === 'won')) { if (performance.now() - ended > 700) (mode === 'won' ? goOn : host.current.onAgain)(); return }
      if (!/^(Arrow|Enter$|[ adsw]$)/.test(key)) return
      if (key === ' ' || key === 'Enter') hand.tap = true // the keys that steer do not shoot
      if (mode === 'ready') set('playing')
    },
    toggle() { if (mode === 'paused') goOn(); else pause() },
    goOn() { if (mode === 'won') goOn() },
    after(s) {
      if (s.over) set('over')
      else if (s.won && told !== s) { told = s; getSfx().win(); set('won') }
    },
    close() { cancelAnimationFrame(raf); heard.forEach(([on, what, does]) => on.removeEventListener(what, does)) },
  }
}
