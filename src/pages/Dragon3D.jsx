// /ai/3d — six ways to something you can turn around: a scene from words
// (PromptToThree), a model from the 5090 (PromptToMesh), every model made so
// far (MeshLibrary), your own file (MeshVisualize), the island that used to
// open the site, and a Spline scene.
import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import GestureHint from '../components/ui/GestureHint'
import useQueryState from '../hooks/useQueryState'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import { Bench, Panel, Stage } from '../components/vision/Stage'
import StageBoundary from '../components/luxe/StageBoundary'
import '../styles/scene3d.css'

const PromptToThree = lazy(() => import('../components/luxe/PromptToThree'))
const PromptToMesh = lazy(() => import('../components/luxe/PromptToMesh'))
const MeshLibrary = lazy(() => import('../components/luxe/MeshLibrary'))
const MeshVisualize = lazy(() => import('../components/luxe/MeshVisualize'))
const IslandFlyScene = lazy(() => import('../components/luxe/IslandFlyScene'))
const SplineScene = lazy(() => import('../components/luxe/SplineScene'))

const TABS = [
  { key: 'generate', label: 'Scene', hue: 'var(--cat-ai)', blurb: 'A few words become a scene of simple shapes. Free, without an account.' },
  { key: '5090', label: 'Model', hue: 'var(--cat-eng)', blurb: 'My PC makes a real mesh you can download.' },
  { key: 'library', label: 'Library', hue: 'var(--cat-sim)', blurb: 'Every model my PC has made.' },
  { key: 'visualize', label: 'Your file', hue: 'var(--cat-game)', blurb: 'Look at a model of your own. It stays in your browser.' },
  { key: 'island', label: 'Island', hue: 'var(--cat-tool)', blurb: 'It used to open this site. Stop at a station to go there.' },
  { key: 'showcase', label: 'Showcase', hue: 'var(--rose)', blurb: 'A robot from Spline that looks where you point.' },
]
// These two stop when they are hidden: the island's timer would leave the page,
// and the Spline scene keeps the graphics card busy.
const LEAVES = ['island', 'showcase']

const SHOWCASE_SCENE_URL =
  'https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode'

function Waiting() {
  return (
    <Bench wide
      stage={<Stage ratio="16 / 10" dock={<div className="h-[60px]" />} aria-busy="true"><div className="sight-fill animate-pulse bg-white/[0.05]" /></Stage>}
      panel={<Panel><div className="h-[320px]" /></Panel>}
    />
  )
}

function Showcase() {
  const stage = useRef(null)
  const [up, setUp] = useState(false)
  return (
    <div className="sight-card overflow-hidden">
      <div ref={stage} className="sight-stage relative h-[min(72vh,640px)]" data-theme="dark">
        <StageBoundary>
          <SplineScene scene={SHOWCASE_SCENE_URL} className="!w-full !h-full" onLoad={() => setUp(true)} />
        </StageBoundary>
        <GestureHint
          id="showcase-3d" of={stage} steps={['drag', 'zoom', 'tap']} over className="model-hint"
          say="Drag to turn the scene, scroll to zoom, click its parts."
          sayTouch="Drag to turn the scene, pinch to zoom, tap its parts."
          ready={up}
        />
      </div>
    </div>
  )
}

export default function Dragon3D() {
  // Kept in the address, so a refresh or a shared link opens the same tab.
  const [tab, setTab] = useQueryState('tab', 'generate', { allowed: TABS.map((t) => t.key) })
  // A model picked in the library opens in the Model tab, which has the viewer.
  const [preset, setPreset] = useState(null)
  const clearPreset = useCallback(() => setPreset(null), [])
  const active = TABS.find((t) => t.key === tab) || TABS[0]
  // A tab stays as you left it once it was open.
  const opened = useRef(new Set())
  opened.current.add(active.key)

  const onPickFromLibrary = (row) => {
    if (!row?.glbUrl) return
    setPreset(row)
    setTab('5090')
  }

  const views = {
    generate: () => <PromptToThree />,
    5090: () => <PromptToMesh presetGlbUrl={preset?.glbUrl} presetMaker={preset?.model} clearPreset={clearPreset} />,
    library: () => <MeshLibrary shown={active.key === 'library'} onPickRow={onPickFromLibrary} onMake={() => setTab('5090')} />,
    visualize: () => <MeshVisualize />,
    island: () => <div className="sight-card overflow-hidden"><IslandFlyScene heightClass="h-[72vh]" /></div>,
    showcase: () => <Showcase />,
  }

  return (
    <div className="relative min-h-screen overflow-clip bg-bg pb-24 page-top text-ink-1">
      <AmbientBackdrop hues={['var(--cat-ai)', 'var(--rose)']} />
      <div className="sight-font relative mx-auto max-w-container px-5 sm:px-6">
        <header>
          <SplitHeading as="h1" text="Say it, then *walk around it*"
            className="text-h1" />
          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <CategoryRail kind="tabs" label="3D tools" panelId="view-3d" marks={false} options={TABS} value={active.key} onChange={setTab} className="min-w-0 lg:shrink-0" />
            <p className="text-[16px] leading-snug text-ink-2">{active.blurb}</p>
          </div>
        </header>

        <div className="mt-5">
          {TABS.filter((t) => t.key === active.key || (opened.current.has(t.key) && !LEAVES.includes(t.key))).map((t) => (
            <div key={t.key} id={t.key === active.key ? 'view-3d' : undefined} role="tabpanel" aria-label={t.label} hidden={t.key !== active.key}>
              <Suspense fallback={<Waiting />}>{views[t.key]()}</Suspense>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
