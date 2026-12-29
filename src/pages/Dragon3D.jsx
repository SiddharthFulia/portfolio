import { useRef, useState } from 'react'
import { Tabs } from 'antd'
import {
  ThunderboltOutlined, VideoCameraOutlined, BulbOutlined,
  AppstoreOutlined, EyeOutlined, CompassOutlined,
} from '@ant-design/icons'
import SplineScene from '../components/luxe/SplineScene'
import PromptToThree from '../components/luxe/PromptToThree'
import PromptToMesh from '../components/luxe/PromptToMesh'
import MeshLibrary from '../components/luxe/MeshLibrary'
import MeshVisualize from '../components/luxe/MeshVisualize'
import IslandFlyScene from '../components/luxe/IslandFlyScene'
import GestureHint from '../components/ui/GestureHint'
import useQueryState from '../hooks/useQueryState'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'

// /ai/3d — six tabs:
//   1) Generate          — Groq DSL → live Three.js
//   2) Studio Pro        — text → 5090-generated GLB (PromptToMesh)
//   3) Library           — every past mesh job, paginated, with status,
//                          reference image, params, and "open in viewer"
//                          that hands the URL back to Studio Pro
//   4) Visualize         — drop any GLB/GLTF/OBJ/STL/PLY and view it in
//                          the same canvas (no generation)
//   5) Island Fly        — the original homepage island
//   6) Showcase          — static Spline community scene
//
// The Spline runtime is lazy-loaded inside <SplineScene>, so the
// Showcase tab only pulls the heavy WebGL runtime when picked.

const SHOWCASE_SCENE_URL =
  'https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode'

export default function Dragon3D() {
  // Tab mirrored to URL so refresh / share keeps the user on the same
  // pane (Studio Pro / Library / Visualize / Showcase). Default
  // 'generate' is omitted from the URL.
  const [tab, setTab] = useQueryState('tab', 'generate', {
    allowed: ['generate', '5090', 'library', 'visualize', 'island', 'showcase'],
  })
  // When the user clicks "Open in viewer" on a Library row, we set this
  // and switch to Studio Pro so the existing PromptToMesh viewer renders
  // the historical GLB. PromptToMesh reads it via a `presetGlbUrl` prop.
  const [presetGlbUrl, setPresetGlbUrl] = useState('')
  const showcaseRef = useRef(null)
  const [showcaseUp, setShowcaseUp] = useState(false)

  const onPickFromLibrary = (row) => {
    if (!row?.glbUrl) return
    setPresetGlbUrl(row.glbUrl)
    setTab('5090')
  }

  return (
    <div className="relative min-h-screen bg-bg text-ink-1 page-top pb-20 px-4 sm:px-6">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />
      <div className="max-w-container mx-auto min-w-0">
        <header className="text-center mb-6 sm:mb-10">
          <SplitHeading
            as="h1"
            animateOnMount
            text="Generate a *3D scene*"
            className="text-4xl sm:text-5xl font-semibold tracking-tight text-ink-1"
          />
          <p className="mt-3 max-w-xl mx-auto text-[15px] leading-relaxed text-ink-2">
            Type a description — get a Three.js scene live, render a real
            mesh on the 5090, browse past jobs, or drop in your own model.
          </p>
        </header>

        <Tabs
          activeKey={tab}
          onChange={setTab}
          size="large"
          items={[
            {
              key: 'generate',
              label: <span><BulbOutlined /> Generate</span>,
              children: <PromptToThree />,
            },
            {
              key: '5090',
              label: <span><ThunderboltOutlined /> Studio Pro</span>,
              children: <PromptToMesh presetGlbUrl={presetGlbUrl} clearPreset={() => setPresetGlbUrl('')} />,
            },
            {
              key: 'library',
              label: <span><AppstoreOutlined /> Library</span>,
              children: <MeshLibrary onPickRow={onPickFromLibrary} />,
            },
            {
              key: 'visualize',
              label: <span><EyeOutlined /> Visualize</span>,
              children: <MeshVisualize />,
            },
            {
              key: 'island',
              // unmount when hidden: its auto-redirect timer must not fire
              // while the visitor is on another tab
              destroyOnHidden: true,
              label: <span><CompassOutlined /> Island Fly</span>,
              children: (
                <div className="bg-surface-1 border border-line rounded-card overflow-hidden p-0">
                  <IslandFlyScene heightClass="h-[72vh]" />
                  <div className="px-5 py-4 text-[12px] text-ink-3 border-t border-line">
                    This island used to open the homepage. Stop at About, Projects or
                    Contact and it takes you there.
                  </div>
                </div>
              ),
            },
            {
              key: 'showcase',
              destroyOnHidden: true,
              label: <span><VideoCameraOutlined /> Showcase</span>,
              children: (
                <div className="bg-surface-1 border border-line rounded-card overflow-hidden">
                  <div ref={showcaseRef} className="relative w-full" style={{ height: 'min(72vh, 640px)' }}>
                    <SplineScene scene={SHOWCASE_SCENE_URL} className="!w-full !h-full" onLoad={() => setShowcaseUp(true)} />
                    <GestureHint
                      id="showcase-3d" of={showcaseRef} steps={['drag', 'zoom', 'tap']} over
                      say="Drag to turn the scene, scroll to zoom, click its parts."
                      sayTouch="Drag to turn the scene, pinch to zoom, tap its parts."
                      ready={showcaseUp}
                    />
                  </div>
                </div>
              ),
            },
          ]}
        />
      </div>
    </div>
  )
}
