import { lazy, Suspense } from 'react'
import useQueryState from '../hooks/useQueryState'
import ThinkOrb from '../components/loaders/ThinkOrb'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { Result } from '../components/redesign/motion'

const FaceAI = lazy(() => import('../components/vision/FaceAI'))
const ImageEdit = lazy(() => import('../components/vision/ImageEdit'))
const ObjectDetect = lazy(() => import('../components/vision/ObjectDetect'))
const OCRTool = lazy(() => import('../components/vision/OCRTool'))
const FaceLab = lazy(() => import('../components/vision/FaceLab'))

const TOOLS = [
  {
    id: 'face',
    label: 'Face AI',
    blurb: 'Live face mesh + mood, age, smile detection.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <circle cx="12" cy="12" r="9" /><circle cx="9" cy="10" r="1" /><circle cx="15" cy="10" r="1" />
        <path d="M9 15c1 1 2 1.5 3 1.5s2-.5 3-1.5" />
      </svg>
    ),
    hue: 'var(--cat-ai)',
  },
  {
    id: 'edit',
    label: 'Image Edit',
    blurb: 'Upload a photo, describe a change → AI re-paints it.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <path d="M3 17.25V21h3.75L17 10.75l-3.75-3.75z" /><path d="M14.06 6.94l3-3 2 2-3 3z" />
      </svg>
    ),
    hue: 'var(--cat-tool)',
  },
  {
    id: 'object',
    label: 'Object Detect',
    blurb: 'YOLOv8 finds + boxes objects in real time.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    ),
    hue: 'var(--cat-eng)',
  },
  {
    id: 'ocr',
    label: 'OCR / Text',
    blurb: 'Pull text out of any image with Tesseract.js.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <path d="M4 7V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v2M20 17v2a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-2" />
        <path d="M7 9h10M7 13h10M7 17h6" />
      </svg>
    ),
    hue: 'var(--cat-sim)',
  },
  {
    id: 'lab',
    label: 'Face Lab',
    blurb: 'Filters, swaps & describe-me-in-words AI fun.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <path d="M9 3v6L4 19a2 2 0 002 2h12a2 2 0 002-2L15 9V3" /><path d="M9 3h6" /><path d="M9 13h6" />
      </svg>
    ),
    hue: 'var(--cat-game)',
  },
]

const Skeleton = () => (
  <div className="max-w-[900px] mx-auto py-12 flex justify-center">
    <ThinkOrb state="searching" label="Loading vision model…" />
  </div>
)

const FaceDetection = () => {
  const [mode, setMode] = useQueryState('tool', 'face', { allowed: TOOLS.map(t => t.id) })
  const active = TOOLS.find(t => t.id === mode) || TOOLS[0]

  return (
    <div className="relative min-h-screen bg-bg text-ink-1 overflow-hidden">
      <AmbientBackdrop hues={['var(--cat-ai)', 'var(--cat-eng)', 'var(--accent)']} />

      {/* Hero */}
      <div className="relative z-10">
        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 page-top pb-6">
          <SplitHeading as="h1" className="text-h1 font-extrabold tracking-tight" text="Point a camera, *get answers*" />
          <p className="mt-3 text-ink-2 text-sm sm:text-base max-w-xl">
            Real-time face analysis, AI image editing, object detection & OCR — Tesseract in your browser, MediaPipe and YOLOv8 on my server.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-mono text-ink-3">
            <span className="px-2.5 py-1 rounded-full border border-line bg-surface-2/60">5 tools</span>
            <span className="px-2.5 py-1 rounded-full border border-line bg-surface-2/60">468 face landmarks</span>
            <span className="px-2.5 py-1 rounded-full border border-line bg-surface-2/60">80 YOLO classes</span>
          </div>
        </div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 pb-24">
        {/* Tool switcher — all five tabs visible, hue-coded per tool */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3 mb-8" data-mo-tabs="frame" role="tablist" aria-label="Vision tools">
          {TOOLS.map(t => {
            const isActive = mode === t.id
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setMode(t.id)}
                style={isActive ? { borderColor: t.hue } : undefined}
                className={`group relative p-3 sm:p-4 rounded-card text-left transition-colors border min-h-[44px] glass-surface ${
                  isActive ? '' : 'border-line hover:border-line-strong'
                }`}>
                <div
                  className="mb-2 inline-flex items-center justify-center w-9 h-9 rounded-lg"
                  style={{ color: t.hue, background: `color-mix(in srgb, ${t.hue} 14%, transparent)` }}>
                  {t.icon}
                </div>
                <div className={`text-xs sm:text-sm font-bold ${isActive ? 'text-ink-1' : 'text-ink-2'}`}>
                  {t.label}
                </div>
                <div className="text-[10px] sm:text-[11px] text-ink-3 mt-0.5 leading-snug line-clamp-2">
                  {t.blurb}
                </div>
              </button>
            )
          })}
        </div>

        {/* Section header for active tool */}
        <Result on={TOOLS.indexOf(active)} how="side" quiet>
        <div className="flex items-center gap-3 mb-5">
          <div className="w-1 h-8 rounded-lg" style={{ background: active.hue }} />
          <div>
            <div className="text-base font-bold text-ink-1">{active.label}</div>
            <div className="text-[11px] text-ink-3">{active.blurb}</div>
          </div>
        </div>
        </Result>

        <Suspense fallback={<Skeleton />}>
          {mode === 'face' && <FaceAI />}
          {mode === 'edit' && <ImageEdit />}
          {mode === 'object' && <ObjectDetect />}
          {mode === 'ocr' && <OCRTool />}
          {mode === 'lab' && <FaceLab />}
        </Suspense>
      </div>
    </div>
  )
}

export default FaceDetection
