// The runner steered by a bare hand before the camera.
//
//   const hand = useHandSteer({ on, onLane, onJump, onSlide, onLost, onBack })
//   <HandCoach hand={hand} status={status} onReady={…} onKeys={…} onAgain={…} />
//
//   onLane(0 | 1 | 2)   the lane under the hand, not a step
//   onLost / onBack     hold the run while there is no hand, and go on again
//   hand.live           { seen, lane, x: -1..1, act: 'jump' | 'slide', actAt }, a plain
//                       object for the world to read in every frame
//
// Nothing is loaded and no camera asked for before `on`. Keys, mouse and fingers
// work all the time beside it.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { makeHandHost } from './handHost'

export default function useHandSteer({ on, onLane, onJump, onSlide, onLost, onBack }) {
  const calls = useRef({})
  calls.current = { onLane, onJump, onSlide, onLost, onBack }
  const [host] = useState(() => makeHandHost({
    lane: (i) => calls.current.onLane?.(i),
    jump: () => calls.current.onJump?.(),
    slide: () => calls.current.onSlide?.(),
    lost: () => calls.current.onLost?.(),
    back: () => calls.current.onBack?.(),
  }))
  useEffect(() => { host.turn(!!on) }, [host, on])
  useEffect(() => () => { host.turn(false) }, [host])
  useSyncExternalStore(host.subscribe, () => host.view)
  return host
}
