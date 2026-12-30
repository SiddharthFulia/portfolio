// /hand: a hand in front of the camera, read in the browser (src/lib/hands).
//   view     the 21 points                 components/vision/hand/Skeleton.jsx
//   draw     a pinch holds a pen                                   Draw.jsx
//   cursor   the fingertip leads a pointer over the page           Cursor.jsx
//   filters  50 effects that follow the fingertip                  Filters.jsx
//   laser    light between two hands       components/vision/laser/Laser.jsx
// Until a camera runs, every mode works on the two painted hands.
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Camera, CameraOff, SwitchCamera } from 'lucide-react'
import { Button } from '../components/ui'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { still } from '../components/redesign/motion'
import { Bench, Stage, Toggle } from '../components/vision/Stage'
import { HandPicture, HandWords } from '../components/vision/hand/HandCamera'
import { SkeletonLayer, SkeletonPanel } from '../components/vision/hand/Skeleton'
import { DrawLayer, DrawPanel, usePen } from '../components/vision/hand/Draw'
import { CursorLayer, CursorPanel, useCursor } from '../components/vision/hand/Cursor'
import { FilterLayer, FilterPanel, VhsShift, useFilter } from '../components/vision/hand/Filters'
import useHands from '../lib/hands/useHands'

const Laser = lazy(() => import('../components/vision/laser/Laser'))

const MODES = [
  { key: 'view',    label: 'Skeleton', hue: 'var(--cat-game)', blurb: 'Finds 21 points on every hand.' },
  { key: 'draw',    label: 'Draw',     hue: 'var(--cat-ai)',   blurb: 'Pinch thumb and index finger and you hold a pen.' },
  { key: 'cursor',  label: 'Cursor',   hue: 'var(--cat-eng)',  blurb: 'Your fingertip moves a pointer, a pinch presses.' },
  { key: 'filters', label: 'Filters',  hue: 'var(--cat-tool)', blurb: '50 effects that follow your fingertip.' },
  { key: 'laser',   label: 'Laser',    hue: 'var(--rose)',     blurb: 'Light from fingertip to fingertip, with sound.' },
]
const HINTS = {
  view: 'The camera is only used to find your hand. Its picture never leaves this device.',
  draw: 'Or draw on the picture with the mouse or a finger.',
  cursor: 'Move over the picture to try it.',
  filters: 'Move over the picture to steer it.',
}

// A finger on the glass has no use for a pointer led by a hand.
function useTouch() {
  const [touch, setTouch] = useState(() => matchMedia('(hover: none), (max-width: 640px)').matches)
  useEffect(() => {
    const q = matchMedia('(hover: none), (max-width: 640px)'), sync = () => setTouch(q.matches)
    q.addEventListener('change', sync)
    return () => q.removeEventListener('change', sync)
  }, [])
  return touch
}

export default function HandTracking() {
  const { pathname } = useLocation(), [params, setParams] = useSearchParams()
  const touch = useTouch(), modes = MODES.filter((m) => !(touch && m.key === 'cursor'))
  const current = modes.find((m) => m.key === params.get('mode')) || modes.find((m) => m.key === 'draw' && pathname.startsWith('/draw')) || modes[0]
  const mode = current.key, laser = mode === 'laser'
  const setMode = (key) => setParams((p) => { p.set('mode', key); return p }, { replace: true, preventScrollReset: true })

  const most = touch ? 2 : 4
  const cam = useHands({ hands: most })
  const pen = usePen(), cursor = useCursor(), filter = useFilter()
  const [finger, setFinger] = useState(-1)             // brought out on the painted hands
  const [blank, setBlank] = useState(false)            // the drawing without the picture
  const { stop, running } = cam, bench = useRef(null)

  // The laser has a camera of its own.
  useEffect(() => { if (laser) stop() }, [laser, stop])
  // On a small screen the whole picture comes into view once it runs.
  useEffect(() => { if (running) bench.current?.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }) }, [running, cam.upright])

  const bare = mode === 'draw' && blank, effect = mode === 'filters' && filter.vhs ? 'url(#hand-vhs)' : undefined

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg pb-24 page-top text-ink-1">
      <AmbientBackdrop hues={['var(--cat-game)', 'var(--cat-eng)']} />
      <div className="sight-font relative mx-auto max-w-container px-5 sm:px-6">
        <header>
          <SplitHeading as="h1" text="Track hands, *draw with a pinch*" className="text-h1" />
          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <CategoryRail kind="tabs" label="What your hand does" panelId="hand-mode" marks={false} options={modes.map(({ key, label, hue }) => ({ key, label, hue }))} value={mode} onChange={setMode} className="min-w-0" />
            <p className="text-[16px] leading-snug text-ink-2">{current.blurb}</p>
          </div>
        </header>
        <VhsShift />

        <div id="hand-mode" role="tabpanel" aria-label={current.label} className="mt-5">
          {laser ? <Suspense fallback={null}><Laser /></Suspense> : (
            <div className="hand-bench"><Bench steady={mode === 'filters'}
              stage={
                <div ref={bench} className="h-full scroll-mt-24"><Stage ratio={cam.upright ? '3 / 4' : '16 / 10'} aria-label={running ? 'Your camera' : 'Example: the Creation of Adam'}
                  dock={
                    <>
                      {running ? (
                        <>
                          <Button variant="secondary" icon={<CameraOff size={18} />} onClick={stop} className="min-h-[44px] px-4 sm:px-5">Stop camera</Button>
                          {touch && <Button variant="ghost" icon={<SwitchCamera size={18} />} onClick={cam.flip} className="min-h-[44px] min-w-[44px] px-3 sm:px-4"><span className="[@media(max-height:500px)]:sr-only">Switch camera</span></Button>}
                        </>
                      ) : cam.state === 'error' ? (
                        <Button variant="secondary" icon={<ArrowLeft size={18} />} onClick={stop} className="min-h-[44px] px-5">Back to the painting</Button>
                      ) : (
                        <Button variant="primary" icon={<Camera size={19} />} onClick={cam.start} loading={cam.waiting} className="min-h-[48px] px-6 text-base font-semibold">Start camera</Button>
                      )}
                      {cam.state === 'off' && <p className={`px-1 text-[14px] leading-snug text-ink-2 ${mode === 'draw' ? 'order-last w-full lg:order-none lg:w-auto lg:min-w-0 lg:flex-1' : 'min-w-0 flex-1 basis-[220px]'}`}>{HINTS[mode]}</p>}
                      {mode === 'draw' && <span className="sm:ml-auto"><Toggle on={blank} onChange={setBlank}>{running ? 'Hide the camera' : 'Hide the picture'}</Toggle></span>}
                    </>
                  }>
                {!running && (
                  <img src="/samples/hands.webp" alt="The hands of Adam and God from the Sistine Chapel ceiling by Michelangelo" fetchpriority="high"
                    className="object-cover" style={{ filter: effect || (mode === 'cursor' ? 'brightness(0.45)' : undefined), opacity: bare ? 0 : 1 }} />
                )}
                <HandPicture cam={cam} style={{ filter: effect, opacity: bare ? 0 : 1, transition: 'opacity 200ms' }} />
                {mode === 'view' && <SkeletonLayer cam={cam} only={finger} />}
                {mode === 'draw' && <DrawLayer cam={cam} pen={pen} />}
                {mode === 'cursor' && <CursorLayer cam={cam} cursor={cursor} />}
                {mode === 'filters' && <FilterLayer cam={cam} filter={filter} />}
                {cam.state === 'off' && mode === 'view' && <p className="sight-note">Michelangelo, 1512, read by this tool</p>}
                <HandWords cam={cam} />
              </Stage></div>
              }
              panel={
                mode === 'view' ? <SkeletonPanel cam={cam} finger={finger} setFinger={setFinger} most={most} />
                  : mode === 'draw' ? <DrawPanel cam={cam} pen={pen} />
                    : mode === 'cursor' ? <CursorPanel cam={cam} cursor={cursor} />
                      : <FilterPanel cam={cam} filter={filter} />
              }
            /></div>
          )}
        </div>
      </div>
    </div>
  )
}
