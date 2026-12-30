// The hand core for a React page.
//
//   const cam = useHands({ hands: 2 })
//   <video ref={cam.video} /><canvas ref={cam.sheet} />     both filling the same box, object-fit: cover
//   cam.start(); cam.stop(); cam.flip()
//   cam.state 'off' | 'asking' | 'loading' | 'running' | 'error'; cam.reason, cam.part
//   cam.upright   the picture is higher than wide, as on a phone
//   cam.hint  'none' no hand for three seconds, 'dark' too little light to find one, or null
//   useEffect(() => cam.listen(({ hands, …frame }, at) => {…}), [cam.listen])     at: point → CSS pixels of the box
//
// The canvas shows the camera picture that was just read, so what is drawn sits
// on the hand also while it moves. When reading gets slow the video, which is
// ahead but smooth, shows through instead.
import { useCallback, useEffect, useRef, useState } from 'react'
import { onto, openHands } from './index.js'

const OFF = { state: 'off', reason: null, part: 0 }
const LOST = 3000, DARK = 0.05, SLOW = 180, QUICK = 130       // ms
const NONE = []

/** also: ['face', 'pose'], a list that stays the same one. */
export default function useHands({ hands = 2, also = NONE } = {}) {
  const video = useRef(null), sheet = useRef(null), it = useRef(null), ears = useRef(new Set())
  const [cam, setCam] = useState(OFF)
  const [hint, setHint] = useState(null)
  const [upright, setUpright] = useState(false)

  const listen = useCallback((fn) => { ears.current.add(fn); return () => ears.current.delete(fn) }, [])

  const stop = useCallback(() => {
    it.current?.stop(); it.current = null
    setCam(OFF); setHint(null)
  }, [])

  const start = useCallback(() => {
    it.current?.stop()
    let last = 0, behind = 0, said
    const show = ({ picture, mirrored, latency }) => {
      const c = sheet.current
      behind += (latency - behind) * 0.1
      if (c && picture) {
        c.hidden = behind > (c.hidden ? QUICK : SLOW)
        if (!c.hidden) {
          if (c.width !== picture.width || c.height !== picture.height) { c.width = picture.width; c.height = picture.height }
          c.style.transform = mirrored ? 'scaleX(-1)' : ''
          c.getContext('2d').drawImage(picture, 0, 0)
        }
      }
      picture?.close()
    }
    it.current = openHands({
      video: video.current, hands, also, keep: true,
      onState: (state, reason = null, part = 0) => {
        if (state === 'error') { it.current = null; setHint(null) }
        setCam({ state, reason, part })
      },
      onFrame: (frame) => {
        show(frame)
        if (frame.hands.length) last = frame.t
        const next = frame.hands.length || (last && frame.t - last < LOST) ? null : frame.light < DARK ? 'dark' : 'none'
        if (next !== said) { said = next; setHint(next) }
        const v = video.current, at = onto(v, v)
        setUpright(v.videoHeight > v.videoWidth)
        for (const fn of ears.current) fn(frame, at)
      },
    })
  }, [hands, also])

  const flip = useCallback(() => it.current?.flip(), [])
  useEffect(() => () => { it.current?.stop(); it.current = null }, [])

  return { video, sheet, ...cam, hint, upright: upright && cam.state === 'running', running: cam.state === 'running', waiting: cam.state === 'asking' || cam.state === 'loading', start, stop, flip, listen }
}
