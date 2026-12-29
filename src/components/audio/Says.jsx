// Words that light up while they are heard. `peaks` is the shape of the sound:
// the words wait through its silences instead of running on.
//
//   const says = useRef(null)
//   <Says ref={says} text="…" peaks={[…]} />      says.current.at(0.4)
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'

const HUSH = 12 // quieter than this nobody speaks

export default forwardRef(function Says({ text, peaks, className = '' }, ref) {
  const box = useRef(null)
  const words = useMemo(() => text.trim().split(/(\s+)/), [text])
  const ends = useMemo(() => {
    let n = 0
    const spoken = words.filter((w) => w.trim())
    const all = spoken.reduce((sum, w) => sum + w.length, 0)
    return spoken.map((w) => (n += w.length) / all)
  }, [words])
  const said = useMemo(() => {
    if (!peaks) return null
    let n = 0
    const all = peaks.filter((p) => p > HUSH).length
    return peaks.map((p) => (p > HUSH ? ++n : n) / all)
  }, [peaks])

  const at = (done) => {
    const spans = box.current?.children
    if (!spans) return
    const part = done <= 0 ? 0 : said ? said[Math.min(said.length - 1, Math.floor(done * said.length))] : done
    let from = 0
    for (let i = 0; i < spans.length; i++) {
      const now = part > from
      if (now !== ('on' in spans[i].dataset)) { if (now) spans[i].dataset.on = ''; else delete spans[i].dataset.on }
      from = ends[i]
    }
    box.current.toggleAttribute('data-heard', done > 0)
  }
  useImperativeHandle(ref, () => ({ at }))
  useEffect(() => { at(0) }, [text]) // eslint-disable-line react-hooks/exhaustive-deps

  const size = text.length > 420 ? 'sm' : text.length > 150 ? 'md' : 'lg'
  return (
    <p className={`st-says ${className}`} data-size={size}>
      <span ref={box}>{words.filter((w) => w.trim()).map((w, i) => <span key={i}>{w} </span>)}</span>
    </p>
  )
})
