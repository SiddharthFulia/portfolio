// The camera of a gesture page: which gesture it sees, and the face for the numbers.
//   const { cam, gesture, face } = useGesture(catGesture, ['face'])     both arguments stay the same ones
import { useEffect, useState } from 'react'
import useHands from '../../lib/hands/useHands'
import { lastFace, steady } from './gestures'

const MB = { face: 4, pose: 6 }

export default function useGesture(read, also) {
  const cam = useHands({ hands: 2, also }), { running, listen, video } = cam
  const [gesture, setGesture] = useState('default')
  const [face, setFace] = useState(null)

  useEffect(() => {
    if (!running) { setGesture('default'); setFace(null); return }
    const settle = steady(), remember = lastFace()
    let told = 0
    return listen(({ t, hands, pose, face }) => {
      const wide = video.current.videoWidth / video.current.videoHeight, known = remember(face, t, hands, wide)
      setGesture(settle(read({ hands, pose, ...known }, wide), t))
      if (t - told > 200) { told = t; setFace(known.face) }
    })
  }, [running, listen, read, video])

  return { cam: { ...cam, mb: also.reduce((n, k) => n + MB[k], 10) }, gesture, face }
}
