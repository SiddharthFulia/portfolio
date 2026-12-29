// /ai/vision — five tools that look at a picture. Each opens on a real reading
// of a known picture (public/samples), so the screen shows what the tool does
// before anyone turns a camera on.
import { lazy, Suspense } from 'react'
import useQueryState from '../hooks/useQueryState'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import { Bench, Panel, Stage } from '../components/vision/Stage'

const FaceAI = lazy(() => import('../components/vision/FaceAI'))
const ImageEdit = lazy(() => import('../components/vision/ImageEdit'))
const ObjectDetect = lazy(() => import('../components/vision/ObjectDetect'))
const OCRTool = lazy(() => import('../components/vision/OCRTool'))
const FaceLab = lazy(() => import('../components/vision/FaceLab'))

const TOOLS = [
  { id: 'face', label: 'Face AI', blurb: 'Finds a face, its mood and which way it leans.', hue: 'var(--cat-ai)', Tool: FaceAI },
  { id: 'edit', label: 'Image Edit', blurb: 'Repaints a photo the way you describe it.', hue: 'var(--cat-tool)', Tool: ImageEdit },
  { id: 'object', label: 'Object Detect', blurb: 'Finds and names 80 kinds of things.', hue: 'var(--cat-eng)', Tool: ObjectDetect },
  { id: 'ocr', label: 'OCR', blurb: 'Reads the text in a picture, inside your browser.', hue: 'var(--cat-sim)', Tool: OCRTool },
  { id: 'lab', label: 'Face Lab', blurb: 'Dresses up a portrait or paints it in a new style.', hue: 'var(--cat-game)', Tool: FaceLab },
]

const RAIL = TOOLS.map(({ id, label, hue }) => ({ key: id, label, hue }))

function Waiting() {
  return (
    <Bench
      stage={<Stage dock={<div className="h-[84px]" />} aria-busy="true"><div className="sight-fill animate-pulse bg-white/[0.05]" /></Stage>}
      panel={<Panel><div className="h-[320px]" /></Panel>}
    />
  )
}

const FaceDetection = () => {
  const [mode, setMode] = useQueryState('tool', 'face', { allowed: TOOLS.map((t) => t.id) })
  const active = TOOLS.find((t) => t.id === mode) || TOOLS[0]

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg pb-24 page-top text-ink-1">
      <AmbientBackdrop />
      <div className="sight-font relative mx-auto max-w-container px-5 sm:px-6">
        <header>
          <SplitHeading as="h1" animateOnMount text={'See what the *machine\u00a0sees*'}
            className="text-[clamp(2.4rem,4.6vw,3.75rem)] font-extrabold leading-[1.02] tracking-tight" />
          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <CategoryRail kind="tabs" label="Vision tools" panelId="vision-tool" marks={false} options={RAIL} value={active.id} onChange={setMode} className="min-w-0" />
            <p className="text-[16px] leading-snug text-ink-2">{active.blurb}</p>
          </div>
        </header>

        <div id="vision-tool" role="tabpanel" aria-label={active.label} className="mt-5">
          <Suspense fallback={<Waiting />}><active.Tool /></Suspense>
        </div>
      </div>
    </div>
  )
}

export default FaceDetection
