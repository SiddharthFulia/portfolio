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
      <circle cx="60" cy="60" r="56" stroke="var(--line-strong, currentColor)" strokeWidth="1" opacity="0.25" strokeDasharray="4 6" />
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
      <circle cx="60" cy="60" r="56" stroke="var(--line-strong, currentColor)" strokeWidth="1" opacity="0.25" strokeDasharray="4 6" />
    </svg>
  )
}

export default function CameraPermission({
  icon = 'hand',
  title = 'Camera needed',
  note = 'Everything runs locally in your browser — frames never leave your device.',
  buttonLabel = 'Start camera',
  error = null,
  loading = false,
  loadingLabel = 'Loading…',
  onStart,
  hue = 'var(--accent)',
  className = '',
}) {
  // The same screen shows a refused camera and anything else that stopped the start.
  const denied = /denied|dismissed|not allowed|permission|blocked/i.test(String(error || ''))
  const Illustration = icon === 'face' ? FaceOutline : HandOutline
  return (
    <div className={`absolute inset-0 z-10 grid grid-cols-[minmax(0,1fr)] place-items-center overflow-y-auto bg-bg/70 backdrop-blur-sm p-4 ${className}`}>
      <div className="glass-surface rounded-card max-w-sm w-full p-6 sm:p-8 text-center">
        {error ? (
          <>
            <div className="mx-auto mb-4 grid place-items-center w-16 h-16 rounded-full border border-line-strong">
              <Draw on={String(error)}>
              <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="var(--rose)" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M23 7l-7 5 7 5V7z" /><rect x="1" y="5" width="15" height="14" rx="2" /><path data-draw d="M2 2l20 20" />
              </svg>
              </Draw>
            </div>
            <h3 className="text-ink-1 font-semibold text-lg">{denied ? 'Camera blocked' : "Couldn't start"}</h3>
            <p className="text-ink-3 text-sm mt-2 leading-relaxed">{String(error)}</p>
            {denied && <div className="mt-4 text-left rounded-lg border border-line bg-surface-2 p-3 text-xs text-ink-2 leading-relaxed">
              <p className="font-semibold text-ink-1 mb-1">To re-enable:</p>
              <ol className="list-decimal list-inside space-y-0.5">
                <li>Click the camera icon in your browser&apos;s address bar</li>
                <li>Choose &ldquo;Allow&rdquo; for this site</li>
                <li>Press the button below to try again</li>
              </ol>
            </div>}
            <Button variant="secondary" onClick={onStart} className="mt-5 min-h-[44px] px-6">
              Try again
            </Button>
          </>
        ) : (
          <>
            <div className="mx-auto mb-3 grid place-items-center">
              <Draw><span className="contents"><Illustration hue={hue} /></span></Draw>
            </div>
            <h3 className="text-ink-1 font-semibold text-lg">{title}</h3>
            <p className="text-ink-3 text-sm mt-2 leading-relaxed">{note}</p>
            <Button variant="primary" onClick={onStart} loading={loading} className="mt-5 min-h-[48px] px-8 text-base font-semibold">
              {loading ? loadingLabel : buttonLabel}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
