// CameraPermission — designed pre-camera screen shared by every camera page
// (Runner hand mode, HandTracking, GestureMemes, GestureHammy, Vision tabs).
// Pure presentation: the actual getUserMedia call stays in each page and is
// only invoked when the user presses Start. Shows a designed denied state
// with re-enable instructions when `error` is set.
import { Button } from '../ui'
import { Draw } from '../redesign/motion'

// CSS/SVG outline illustrations — no image files.
function HandOutline({ hue }) {
  return (
    <svg viewBox="0 0 120 120" className="w-24 h-24 sm:w-28 sm:h-28" fill="none" aria-hidden>
      <path data-draw
        d="M38 104c-6-8-16-24-19-33-2-6 6-10 10-5l8 10V34c0-7 10-7 10 0v28-40c0-7 11-7 11 0v38-34c0-7 11-7 11 0v36-26c0-7 10-7 10 0v40c0 10-4 18-9 24"
        stroke={hue} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"
      />
    </svg>
  )
}

function FaceOutline({ hue }) {
  return (
    <svg viewBox="0 0 120 120" className="w-24 h-24 sm:w-28 sm:h-28" fill="none" aria-hidden>
      <path data-draw
        d="M60 18c20 0 32 14 32 34 0 8-2 14-4 19-3 8-12 27-28 27S35 79 32 71c-2-5-4-11-4-19 0-20 12-34 32-34Z"
        stroke={hue} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"
      />
      <path data-pop d="M44 56h2M74 56h2" stroke={hue} strokeWidth="4" strokeLinecap="round" />
      <path data-draw d="M50 74c3 3 7 4 10 4s7-1 10-4" stroke={hue} strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

const WORDS = {
  model: 'The hand model could not be loaded. Check the connection and try again.',
  insecure: 'The camera only works on a secure address, one that starts with https.',
}

export default function CameraPermission({
  icon = 'hand',
  title = 'Camera needed',
  note = 'The picture is read in your browser and never leaves this device.',
  buttonLabel = 'Start camera',
  error = null,
  loading = false,
  loadingLabel = 'Loading…',
  onStart,
  hue = 'var(--accent)',
  className = '',
}) {
  // The same screen shows a refused camera and anything else that stopped the
  // start. error is a sentence, or one of the reasons of lib/hands.
  const said = WORDS[error] || String(error || '')
  const denied = error === 'denied' || /denied|dismissed|not allowed|permission|blocked/i.test(said)
  const missing = !denied && (error === 'none' || /not ?found|no camera/i.test(said))
  const taken = !denied && (error === 'busy' || /in use|could not start video|notreadable/i.test(said))
  const Illustration = icon === 'face' ? FaceOutline : HandOutline
  return (
    <div data-lenis-prevent data-camera-screen className={`absolute inset-0 z-10 grid grid-cols-[minmax(0,1fr)] place-items-center overflow-y-auto bg-bg/75 p-3 backdrop-blur-md sm:p-4 ${className}`}>
      {error ? (
        <div role="alert" className="w-full max-w-[420px] text-ink-1">
          <Draw on={said}>
            <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="var(--rose)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M23 7l-7 5 7 5V7z" /><rect x="1" y="5" width="15" height="14" rx="2" /><path data-draw d="M2 2l20 20" />
            </svg>
          </Draw>
          <h3 className="mt-3 text-[24px] font-bold leading-tight tracking-tight">
            {denied ? 'The camera is blocked' : missing ? 'No camera found' : taken ? 'The camera is busy' : "That didn't start"}
          </h3>
          {denied ? (
            <ol className="mt-3 grid gap-2 text-[15px] leading-snug text-ink-2">
              {['Press the camera or lock icon next to the address.', 'Choose Allow for this site.', 'Come back here and try again.'].map((t, i) => (
                <li key={t} className="flex gap-3"><span className="w-4 flex-none font-semibold text-ink-1">{i + 1}</span>{t}</li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 break-words text-[15px] leading-snug text-ink-2">
              {missing ? 'Connect a camera, or open this page on a phone.' : taken ? 'Another app or tab is using it. Close that one, then try again.' : said}
            </p>
          )}
          <Button variant="primary" onClick={onStart} loading={loading} className="mt-5 min-h-[48px] px-6 text-base font-semibold">
            Try again
          </Button>
        </div>
      ) : (
        <div className="w-full max-w-sm text-center text-ink-1">
          <div className="mb-3 grid place-items-center">
            <Draw><span className="contents"><Illustration hue={hue} /></span></Draw>
          </div>
          <h3 className="text-[24px] font-bold leading-tight tracking-tight">{title}</h3>
          <p className="mt-2 text-[15px] leading-snug text-ink-2">{note}</p>
          <Button variant="primary" onClick={onStart} loading={loading} className="mt-5 min-h-[48px] px-8 text-base font-semibold">
            {loading ? loadingLabel : buttonLabel}
          </Button>
        </div>
      )}
    </div>
  )
}
