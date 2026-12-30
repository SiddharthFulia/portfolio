// The small drawing of a section (pictures.js). With `play` it goes through its
// steps once and comes to rest on the last one, which is the picture.
import { useEffect, useMemo, useState } from 'react'
import { still } from '../../components/redesign/motion'
import { PICTURES } from '../pictures.js'
import Canvas from '../scene/Canvas'

export default function SectionPicture({ id, play = false }) {
  const { states, view } = useMemo(() => { const { states, ...view } = PICTURES[id]; return { states, view } }, [id])
  const last = states.length - 1
  const [i, setI] = useState(last)
  useEffect(() => {
    if (!play || still()) return undefined
    let n = 0
    setI(0)
    const t = setInterval(() => { n += 1; setI(n); if (n === last) clearInterval(t) }, 620)
    return () => { clearInterval(t); setI(last) }
  }, [play, last])
  return <Canvas view={view} states={states} state={states[Math.min(i, last)]} width={300} ms={still() ? 0 : 360} />
}
