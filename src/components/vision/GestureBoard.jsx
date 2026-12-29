// The gesture pages: on the left you (a drawn figure until the camera runs), on
// the right the picture that answers, below them every gesture there is. Until
// somebody picks one or starts the camera, the figure acts them out in turn.
import { useEffect, useRef, useState } from 'react'
import { CheckOutlined, VideoCameraOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import { Result, Roll, still } from '../redesign/motion'
import CameraPermission from './CameraPermission'
import Puppet from './Puppet'
import { Toggle } from './Stage'

const TURN = 2600   // ms one gesture is shown

/** gestures: [{ id, name, how, src, pose }], the resting one first.
    seen: what the camera sees now; picture: what answers it. */
export default function GestureBoard({ gestures, seen, pictureOf, videoRef, running, starting, error, onStart, onStop, onForget, numbers, showNumbers, onNumbers }) {
  const [picked, setPicked] = useState(null)      // chosen in the wall
  const [turn, setTurn] = useState(1)
  const [found, setFound] = useState(() => new Set())
  const pair = useRef(null)
  // The resting face is a card too where that fills the last row.
  const wall = gestures.length % 5 ? gestures.slice(1) : gestures
  const byId = (id) => gestures.find((g) => g.id === id) || gestures[0]

  // The figure goes through the gestures while nobody has asked for anything.
  const playing = !running && !starting && !error && !picked
  useEffect(() => {
    if (!playing || still()) return
    let timer
    const eye = new IntersectionObserver(([e]) => {
      clearInterval(timer)
      if (e.isIntersecting) timer = setInterval(() => { if (!document.hidden) setTurn((n) => (n % (gestures.length - 1)) + 1) }, TURN)
    }, { threshold: 0.3 })
    eye.observe(pair.current)
    return () => { eye.disconnect(); clearInterval(timer) }
  }, [playing, gestures.length])

  useEffect(() => {
    if (running && seen !== gestures[0].id) setFound((s) => (s.has(seen) ? s : new Set(s).add(seen)))
  }, [running, seen, gestures])

  const shown = running ? byId(seen) : picked ? byId(picked) : gestures[turn]
  const goal = running && picked ? byId(picked) : null
  const picture = pictureOf(shown.id)

  const pick = (id) => {
    setPicked(running && picked === id ? null : id)
    // On a phone the cards are far below the figure.
    if (pair.current.getBoundingClientRect().top < 0) pair.current.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' })
  }

  return (
    <>
      <section ref={pair} className="sight-card scroll-mt-28 overflow-hidden" aria-label="You and the answer">
        <div className="grid gap-px bg-line sm:grid-cols-2">
          <div className="sight-stage !rounded-none" data-theme="dark" style={{ aspectRatio: '4 / 3' }}>
            {!running && <Puppet pose={shown.pose} label={`How to do it: ${shown.how}`} className="sight-fill" />}
            <Result on={running} how="shutter">
              <video ref={videoRef} hidden={!running} playsInline muted className="object-cover [transform:scaleX(-1)]" />
            </Result>
            {goal && (
              <div className="absolute right-3 top-3 z-[2] w-[34%] overflow-hidden rounded-2xl bg-[#0b0b10]/85 ring-1 ring-white/20">
                <Puppet pose={goal.pose} label={`Copy this: ${goal.how}`} className="block w-full" />
              </div>
            )}
            {running && (
              <p role="status" className="sight-note">
                {shown === gestures[0] ? 'Nothing recognised yet' : shown.name}
                {showNumbers && <span className="block font-mono text-[12px] opacity-80">{numbers}</span>}
              </p>
            )}
            {error && !running && <CameraPermission icon="hand" error={error} loading={starting} onStart={onStart} />}
          </div>
          <div className="sight-stage !rounded-none" data-theme="dark" style={{ aspectRatio: '4 / 3' }}>
            <img src={picture} alt="" aria-hidden className="scale-125 object-cover opacity-40 blur-2xl" />
            <Result on={picture} how="snap" quiet>
              <img key={picture} src={picture} alt={`The answer to: ${shown.name}`} className="object-contain" />
            </Result>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line p-4">
          <div className="flex flex-wrap items-center gap-2">
            {running ? (
              <>
                <Button variant="secondary" onClick={onStop} className="min-h-[44px] px-5">Stop camera</Button>
                <Toggle on={showNumbers} onChange={onNumbers}>Numbers</Toggle>
              </>
            ) : error ? (
              <Button variant="secondary" onClick={onForget} className="min-h-[44px] px-5">Back to the figure</Button>
            ) : (
              <Button variant="primary" icon={<VideoCameraOutlined />} loading={starting} onClick={onStart} className="min-h-[48px] px-6 text-base font-semibold">
                {starting ? 'Getting ready' : 'Start camera'}
              </Button>
            )}
          </div>
          <p className="min-w-0 flex-1 basis-[240px] text-[15px] leading-snug text-ink-2">
            <b className="mr-2 text-[18px] font-bold tracking-tight text-ink-1">{(goal || shown).name}</b>{(goal || shown).how}
          </p>
          {found.size > 0 && (
            <p className="text-[15px] text-ink-2"><span className="font-semibold tabular-nums text-ink-1"><Roll value={found.size} /></span> of {gestures.length - 1} done</p>
          )}
        </div>
      </section>

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5" aria-label="All gestures">
        {wall.map((g) => (
          <li key={g.id}>
            <Button variant="subtle" aria-pressed={(running ? seen : shown.id) === g.id} data-goal={goal === g || undefined} onClick={() => pick(g.id)} className="sight-card-button">
              <span className="sight-shot">
                <img src={g.src} alt="" loading="lazy" decoding="async" />
                {found.has(g.id) && <span className="sight-done mo-pop"><CheckOutlined aria-label="Done" /></span>}
              </span>
              <span className="block px-3.5 pb-4 pt-3">
                <span className="block text-[16px] font-semibold leading-tight text-ink-1">{g.name}</span>
                <span className="mt-1 block text-[14px] leading-snug text-ink-2">{g.how}</span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </>
  )
}
