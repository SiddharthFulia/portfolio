// What every page with a hand camera shows: the picture itself, the way to it,
// and one line that says what is missing.
import { Button } from '../../ui'
import { Result } from '../../redesign/motion'
import CameraPermission from '../CameraPermission'

const HINTS = {
  none: 'Hold your hand in the picture',
  dark: 'It is too dark to see your hand. Turn on a light or face the window.',
}

/** The camera picture, filling its box. */
export function HandPicture({ cam, style }) {
  return (
    <Result on={cam.running} how="shutter">
      <div hidden={!cam.running} className="sight-fill" style={style}>
        <video ref={cam.video} playsInline muted aria-hidden className="sight-fill object-cover" />
        <canvas ref={cam.sheet} aria-hidden className="sight-fill object-cover" />
      </div>
    </Result>
  )
}

/** On top of it: the wait, a camera that said no, the note. children: the note while
    all is well; calm: no hand is fine as well; mb: how much is loaded. */
export function HandWords({ cam, calm = false, mb = 10, children }) {
  if (cam.state === 'error') return <CameraPermission icon="hand" error={cam.reason} onStart={cam.start} />
  if (cam.waiting) {
    const asking = cam.state === 'asking'
    return (
      <div className="hand-wait">
        <p role="status" className="text-[20px] font-bold tracking-tight">{asking ? 'Allow the camera' : 'Getting the hand model'}</p>
        <p className="mt-1.5 max-w-[34ch] text-[15px] leading-snug opacity-80">{asking ? 'It is only used to find your hand. The picture never leaves this device.' : `${mb} MB. Your browser keeps it for the next time.`}</p>
        <span className="hand-bar" data-open={asking || undefined}><i style={{ transform: `scaleX(${asking ? 1 : cam.part})` }} /></span>
        <Button variant="ghost" onClick={cam.stop} className="mt-3 min-h-[44px] px-4 !text-white">Cancel</Button>
      </div>
    )
  }
  if (!cam.running) return null
  const hint = calm && cam.hint === 'none' ? null : cam.hint, words = HINTS[hint] || children
  return words ? <p role="status" className="sight-note" data-hint={hint || undefined}>{words}</p> : null
}
