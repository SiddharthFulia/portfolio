// Who plays, small on the end card of a game (`after` a run, not on the card before
// one). Only where the bar of the game has no room for the chip, on a phone, and only
// when the card needn't scroll for it.
import { useContext, useLayoutEffect, useRef, useState } from 'react'
import { useWho } from '../../lib/player/card'
import { EndContext } from '../arcade/scoreboard/useScoreboard'
import Seal from './Seal'

export default function EndWho({ after }) {
  const me = useWho(), ended = useContext(EndContext), on = after || Boolean(ended), ref = useRef(null), [fits, setFits] = useState(true)
  useLayoutEffect(() => {
    const card = ref.current?.closest('.game-overlay')
    if (!card) return undefined
    const look = () => { if (card.scrollHeight > card.clientHeight + 1) setFits(false) }
    look()
    const ro = new ResizeObserver(look) // the line about the scoreboard comes a moment later
    ro.observe(card.firstElementChild)
    return () => ro.disconnect()
  }, [fits, on])
  return fits && on ? <p ref={ref} className="end-who"><Seal me={me} size={22} /><span>{me.name}</span></p> : null
}
