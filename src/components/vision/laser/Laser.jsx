// The laser mode of /hand: light from every fingertip to the same finger of the
// other hand. Before a camera runs, the same light plays on two painted hands,
// and without one the mouse, two fingers or the arrow keys lead it.
//
//   rules.js what the light does    light.js, plain.js how it is drawn
//   hum.js   how it sounds          engine.js all of it, running
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Camera, CameraOff, Hand, Maximize, Minimize, MousePointer2, SwitchCamera, Volume2, VolumeX, Aperture } from 'lucide-react'
import { Button } from '../../ui'
import { saveBlob } from '../../../lib/saveFile'
import notify from '../../../utils/notify'
import useSound from '../../arcade/useSound'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { play } from '../../redesign/motion'
import CameraPermission from '../CameraPermission'
import { Stage } from '../Stage'
import { makeEngine } from './engine'
import LOOKS from './looks'
import './laser.css'

const KEY = 'laser.look'
const kept = () => { try { return LOOKS.find((l) => l.key === localStorage.getItem(KEY))?.key } catch { return undefined } }
const RAIL = LOOKS.map(({ key, label, hue }) => ({ key, label, hue }))

const HINTS = {
  none: 'Hold your hands up to the camera',
  dark: 'It is dark in the picture. Turn on a light or face the window.',
  one: 'Now the second hand. Or point, and paint with the light.',
  pinch: 'Pinch thumb and index finger, hold, then let go',
}
// The words CameraPermission knows for the reasons of lib/hands.
const REASONS = {
  denied: 'Permission denied', none: 'No camera found', busy: 'Could not start video, in use',
  model: 'The hand model could not be loaded. Check the connection and try again.',
  insecure: 'The camera only works on a secure address, one that starts with https.',
}
const STEP = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] }

export default function Laser() {
  const frame = useRef(null), box = useRef(null), video = useRef(null), painting = useRef(null), engine = useRef(null), blink = useRef(null)
  const [is, setIs] = useState({})                       // what the engine says
  const [free, setFree] = useState(false)                // played without a camera
  const [look, setLook] = useState(() => kept() ?? 'prism')
  const [full, setFull] = useState(false)
  const [soundOn, toggleSound] = useSound()
  const [touch, setTouch] = useState(() => matchMedia('(hover: none)').matches)

  useEffect(() => {
    const it = engine.current = makeEngine({ box: box.current, video: video.current, painting: painting.current, onSay: setIs })
    box.current.engine = it                              // scripts/test-laser-browser.mjs looks at it
    const q = matchMedia('(hover: none)'), change = () => setTouch(q.matches)
    q.addEventListener('change', change)
    return () => { q.removeEventListener('change', change); it.close() }
  }, [])
  useEffect(() => { engine.current.look(look); try { localStorage.setItem(KEY, look) } catch { /* private window */ } }, [look])
  useEffect(() => { engine.current.sound(soundOn) }, [soundOn])

  // Real full screen where there is one; an iPhone gets the whole window instead.
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === frame.current)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  const window_ = full && typeof document !== 'undefined' && !document.fullscreenElement
  useEffect(() => {
    if (!window_) return
    const root = document.documentElement, was = root.style.overflow, key = (e) => { if (e.key === 'Escape') setFull(false) }
    root.style.overflow = 'hidden'
    addEventListener('keydown', key)
    return () => { root.style.overflow = was; removeEventListener('keydown', key) }
  }, [window_])
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else if (full) setFull(false)
    else if (frame.current.requestFullscreen) frame.current.requestFullscreen().catch(() => setFull(true))
    else setFull(true)
  }

  const running = is.camera === 'running', waiting = is.camera === 'asking' || is.camera === 'loading', error = is.camera === 'error'
  const start = () => { const it = engine.current; it.wake(); setFree(false); if (free) it.show('painting'); it.camera() }
  const stop = () => engine.current.stopCamera()
  const playFree = () => { const it = engine.current; it.wake(); if (is.camera) it.stopCamera('puppets'); else it.show('puppets'); setFree(true); box.current.focus({ preventScroll: true }) }
  const back = () => { if (error) engine.current.stopCamera(); engine.current.show('painting'); setFree(false) }
  const photo = async () => {
    const file = await engine.current.photo()
    if (!file) return
    play(blink.current, { opacity: [0.5, 0] }, { duration: 420 })
    saveBlob(file, `light-between-hands-${new Date().toISOString().slice(0, 19).replace(/\D/g, '-')}.png`)
    notify.success('It is in your downloads, and nowhere else.', { title: 'Picture saved' })
  }

  const keys = (e) => {
    if (!free) return
    const it = engine.current.pointer
    if (STEP[e.key]) { e.preventDefault(); it.nudge(...STEP[e.key]) }
    else if (e.key === ' ') { e.preventDefault(); if (!e.repeat) it.pinch(true) }
  }
  const on = (what) => (e) => {
    if (what === 'down') { engine.current.wake(); if (free) try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* already gone */ } }
    engine.current.pointer[what](e)
  }

  const preview = !free && !is.camera || is.camera === 'off' && !free || is.camera === 'away' && !free
  const say = running ? HINTS[is.hint] : is.camera === 'asking' ? 'Your browser asks for the camera. Choose Allow.' : is.camera === 'away' && !free ? 'The camera was switched off while the page was hidden.' : null
  const icon = 'laser-tool'

  return (
    <div ref={frame} className="laser" data-full={full || undefined} data-window={window_ || undefined} data-theme={full ? 'dark' : undefined}>
      <Stage aria-label={running ? 'Your camera, with light between your hands' : 'Light between two hands'}
        dock={
          <>
            <CategoryRail small marks={false} label="Kind of light" options={RAIL} value={look} onChange={setLook} className="laser-looks" />
            <span className="laser-tools">
              {running && <Button variant="secondary" icon={<CameraOff size={18} />} onClick={stop} aria-label="Stop camera" className={`${icon} laser-wordy`}>Stop<span className="laser-more">&nbsp;camera</span></Button>}
              {(free || error) && <Button variant="secondary" icon={<ArrowLeft size={18} />} onClick={back} aria-label="To the painting" className={`${icon} laser-wordy laser-back`}><span className="laser-more">To the painting</span></Button>}
              {free && <Button variant="primary" icon={<Camera size={18} />} onClick={start} aria-label="Start camera" className={`${icon} laser-wordy font-semibold`}>Start<span className="laser-more">&nbsp;camera</span></Button>}
              {error && <Button variant="secondary" icon={touch ? <Hand size={18} /> : <MousePointer2 size={18} />} onClick={playFree} className={`${icon} laser-wordy`}>Play without it</Button>}
              {running && touch && <Button variant="ghost" icon={<SwitchCamera size={20} />} onClick={() => engine.current.flip()} aria-label="Switch camera" title="Switch camera" className={icon} />}
              {(running || free) && <Button variant="ghost" icon={<Aperture size={20} />} onClick={photo} aria-label="Take a picture" title="Take a picture" className={icon} />}
              <Button variant="ghost" icon={soundOn ? <Volume2 size={20} /> : <VolumeX size={20} />} onClick={() => { engine.current.wake(); toggleSound() }} aria-pressed={!soundOn} aria-label="Mute" title={soundOn ? 'Mute' : 'Sound on'} className={icon} />
              <Button variant="ghost" icon={full ? <Minimize size={20} /> : <Maximize size={20} />} onClick={toggleFull} aria-label={full ? 'Leave full screen' : 'Full screen'} title={full ? 'Leave full screen' : 'Full screen'} className={icon} />
            </span>
          </>
        }>
        <img ref={painting} src="/samples/hands.webp" alt="The hands of Adam and God from the Sistine Chapel ceiling by Michelangelo, with light between their fingertips" className="laser-painting" fetchpriority="high" />
        {/* The canvas of the light goes in here. The video lies under it and only feeds it. */}
        <div ref={box} className="laser-box sight-fill" data-testid="laser-box" data-play={free || undefined}
          tabIndex={free ? 0 : -1} role={free ? 'application' : undefined} aria-label={free ? 'Two hands of light. The arrow keys move them, hold Space to charge a ring.' : undefined}
          onPointerMove={on('move')} onPointerDown={on('down')} onPointerUp={on('up')} onPointerCancel={on('up')} onPointerLeave={on('leave')}
          onKeyDown={keys} onKeyUp={(e) => { if (e.key === ' ') engine.current.pointer.pinch(false) }} onBlur={() => engine.current?.pointer.pinch(false)}>
          <video ref={video} playsInline muted aria-hidden />
        </div>
        <span ref={blink} aria-hidden className="sight-fill pointer-events-none bg-white opacity-0" />

        {(preview || waiting) && (
          <div className="laser-words">
            <h2>Light between your hands</h2>
            <p>Hold up both hands. A beam runs from each fingertip to the other hand, and the closer they come, the stronger the light and its hum.</p>
            {waiting ? (
              <div className="laser-wait">
                <p role="status">{is.camera === 'asking' ? say : 'Loading the hand model'}</p>
                <span className="laser-part" data-open={is.part === undefined || undefined}><i style={{ transform: `scaleX(${is.part ?? 0})` }} /></span>
                <Button variant="ghost" onClick={stop} className="laser-tool laser-wordy mt-4">Cancel</Button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-2.5">
                  <Button variant="primary" icon={<Camera size={19} />} onClick={start} className="min-h-[48px] px-6 text-base font-semibold">Start camera</Button>
                  <Button variant="ghost" icon={touch ? <Hand size={18} /> : <MousePointer2 size={18} />} onClick={playFree} className="laser-second min-h-[48px] px-5 text-base">{touch ? 'Play with your fingers' : 'Play with the mouse'}</Button>
                </div>
                <small>The camera is only used to find your fingertips. Its picture never leaves this device.</small>
              </>
            )}
          </div>
        )}
        {say && !waiting && <p role="status" className="sight-note laser-note">{say}</p>}
        {free && <p className="sight-note laser-note laser-gone">{touch ? 'Two fingers, two hands of light. Lift them for a ring.' : 'Hold the mouse button to charge, let go for a ring.'}</p>}
        {error && <CameraPermission icon="hand" error={REASONS[is.reason] ?? REASONS.busy} onStart={start} />}
      </Stage>
    </div>
  )
}
