import { useState } from 'react'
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
          <p className="eyebrow">~/ai/3d · 6 panes</p>
          <SplitHeading
            as="h1"
            animateOnMount
            text="Generate a *3D scene*"
            className="mt-3 text-4xl sm:text-5xl font-semibold tracking-tight text-ink-1"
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
                    Drag left / right to fly through the four stages — the original
                    homepage island scene, kept here on /ai/3d so the new cinematic hero
                    can lead the landing page.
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
                  <div className="relative w-full" style={{ height: 'min(72vh, 640px)' }}>
                    <SplineScene scene={SHOWCASE_SCENE_URL} className="!w-full !h-full" />
                    <div className="absolute top-4 right-4 bg-surface-2/90 border border-line rounded-lg px-3 py-2 text-[11px] text-ink-2">
                      <span className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent motion-safe:animate-pulse" />
                        Drag · Scroll · Click
                      </span>
                    </div>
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
