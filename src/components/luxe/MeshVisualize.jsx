// MeshVisualize — drop any GLB/GLTF/OBJ/STL/PLY file (or any pasted URL)
// into the same MeshViewerCanvas the generator uses. Pure viewer — no
// generation, no BE. The user might have their own meshes and just
// want a quick way to inspect / screenshot / export them in a different
// format.
//
// Loaders: three.js ships GLTF/OBJ/STL/PLY in `examples/jsm/loaders`.
// We lazy-instantiate the loader matching the file extension, parse to a
// THREE.Group, write it out as a Blob URL, and feed it to the existing
// MeshViewerCanvas (which already knows how to load via drei's useGLTF).
//
// For non-GLTF inputs we wrap the parsed scene in a tiny GLTFExporter
// roundtrip so MeshViewerCanvas's GLTF-based render path still works
// without a second code path. The export is sync-fast (single mesh,
// ~50-200ms) so the user doesn't see a hang.

import { useRef, useState } from 'react'
import { notice } from '../../lib/notice'
import { UploadOutlined, LinkOutlined, CloseOutlined } from '@ant-design/icons'
import * as THREE from 'three'
import { OBJLoader }    from 'three/examples/jsm/loaders/OBJLoader.js'
import { STLLoader }    from 'three/examples/jsm/loaders/STLLoader.js'
import { PLYLoader }    from 'three/examples/jsm/loaders/PLYLoader.js'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import MeshViewerCanvas from './MeshViewerCanvas'
import { Backdrops, ELEPHANT, Lighting, MadeBy, SaveAs, StageTools, Surfaces } from './MeshLook'
import { STUDIO } from './studioBackdrop'
import { Button } from '../ui'
import { Bench, Panel, Stage } from '../vision/Stage'
import useQueryState from '../../hooks/useQueryState'
import '../../styles/scene3d.css'

const ACCEPTED = '.glb,.gltf,.obj,.stl,.ply'
const MATERIALS = ['original', 'matte', 'metal', 'glass', 'wireframe', 'normals']
const LIGHTS = ['softbox', 'city', 'studio', 'sunset', 'night', 'forest', 'none']

// Build a Blob URL out of whatever the user dropped. GLB / GLTF go
// straight through. The other three are parsed via three.js loaders,
// wrapped in a Group, exported as a GLB Blob, and that Blob URL is
// what MeshViewerCanvas loads.
async function fileToGlbUrl(file) {
  const lower = file.name.toLowerCase()
  const ext = lower.slice(lower.lastIndexOf('.') + 1)

  if (ext === 'glb' || ext === 'gltf') {
    return URL.createObjectURL(file)
  }

  const arrayBuffer = await file.arrayBuffer()
  let object
  if (ext === 'obj') {
    const text = new TextDecoder().decode(arrayBuffer)
    object = new OBJLoader().parse(text)
  } else if (ext === 'stl') {
    const geometry = new STLLoader().parse(arrayBuffer)
    const material = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6 })
    object = new THREE.Mesh(geometry, material)
  } else if (ext === 'ply') {
    const geometry = new PLYLoader().parse(arrayBuffer)
    geometry.computeVertexNormals()
    const material = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6, vertexColors: !!geometry.attributes.color })
    object = new THREE.Mesh(geometry, material)
  } else {
    throw new Error(`Unsupported extension: .${ext}`)
  }

  let points = 0
  object.traverse((o) => { points += o.geometry?.attributes.position?.count || 0 })
  if (!points) throw new Error('nothing in it')

  // Re-export as binary GLB so MeshViewerCanvas's GLTF render path
  // can pick it up without a second code path. Smaller files (<10MB)
  // finish in ~100ms; bigger ones could chug — surface a notice if so.
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter()
    exporter.parse(
      object,
      (result) => {
        const blob = result instanceof ArrayBuffer
          ? new Blob([result], { type: 'model/gltf-binary' })
          : new Blob([JSON.stringify(result)], { type: 'model/gltf+json' })
        resolve(URL.createObjectURL(blob))
      },
      (err) => reject(err),
      { binary: true }
    )
  })
}

export default function MeshVisualize() {
  const [glbUrl, setGlbUrl] = useState('')
  const [sourceLabel, setSourceLabel] = useState('')
  const [pasteUrl, setPasteUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [over, setOver] = useState(false)
  const [background, setBackground] = useState(STUDIO)
  const fileInputRef = useRef(null)

  // Render-side state — kept lean for the viewer. The generator tab has
  // the full kit (materials, environments, decimation); here we expose
  // just the essentials so the page stays focused on "look at my mesh".
  // Render-side knobs mirrored to URL so refresh keeps the same material
  // + environment + autorotate combo. `viz` prefix avoids collisions
  // with the same-named keys on other tabs.
  const [materialMode, setMaterialMode] = useQueryState('vizMat', 'original', {
    allowed: MATERIALS,
  })
  const [envPreset, setEnvPreset]       = useQueryState('vizEnv', 'softbox', {
    allowed: LIGHTS,
  })
  const [autoRotate, setAutoRotate]     = useQueryState('vizSpin', true, {
    parse: (s) => s === '1', serialize: (v) => v ? '1' : '0',
  })
  const viewerRef = useRef(null)

  const handleFile = async (file) => {
    if (!file) return
    setLoading(true)
    try {
      const url = await fileToGlbUrl(file)
      // Free any previous Blob URL so we don't pile up DataURLs in memory.
      if (glbUrl?.startsWith('blob:')) URL.revokeObjectURL(glbUrl)
      setGlbUrl(url)
      setSourceLabel(file.name)
    } catch (err) {
      console.error('[MeshVisualize]', err)
      notice.error(/^Unsupported/.test(err.message) ? 'That kind of file can\'t be opened here. Use GLB, GLTF, OBJ, STL or PLY.' : 'That file could not be read. It may be damaged, or not be a 3D model. Try another one.')
    } finally {
      setLoading(false)
    }
  }

  const handleFileInput = (event) => {
    const file = event.target.files?.[0]
    handleFile(file)
    event.target.value = ''
  }

  const handleDrop = (event) => {
    event.preventDefault()
    const file = event.dataTransfer?.files?.[0]
    if (file) handleFile(file)
  }

  const handlePaste = async () => {
    const url = pasteUrl.trim()
    if (!url) return
    if (!/^https?:\/\//i.test(url)) {
      notice.warning('The address has to start with http:// or https://')
      return
    }
    // For pasted URLs we trust the extension. If it's not a GLB/GLTF,
    // the user has to download it locally + drop it in (CORS would
    // block our re-export pass on most public hosts anyway).
    setGlbUrl(url)
    setSourceLabel(url.split('/').pop() || 'pasted URL')
    setPasteUrl('')
  }

  const clear = () => {
    if (glbUrl?.startsWith('blob:')) URL.revokeObjectURL(glbUrl)
    setGlbUrl('')
    setSourceLabel('')
  }

  const screenshot = () => {
    const dataUrl = viewerRef.current?.takeScreenshot?.()
    if (!dataUrl) return
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `${sourceLabel.replace(/\.[^.]+$/, '') || 'mesh'}-${Date.now()}.png`
    document.body.appendChild(link); link.click(); link.remove()
  }

  // Untextured-export toggle (same semantics as PromptToMesh): when on,
  // strips materials and bakes a flat clay before exporting. Useful when
  // the user wants the raw geometry for 3D printing or repainting.
  const [exportUntextured, setExportUntextured] = useState(false)

  const exportAs = async (format) => {
    const ok = await viewerRef.current?.exportMesh?.(format, {
      untextured: exportUntextured,
      filename: exportUntextured ? 'mesh-clay' : 'mesh',
    })
    if (!ok) notice.error(`Saving as ${format.toUpperCase()} did not work`)
  }

  return (
    <Bench wide
      stage={
        <Stage ratio="16 / 10" className="model-stage"
          onDragOver={(e) => { e.preventDefault(); setOver(true) }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false) }}
          onDrop={(e) => { setOver(false); handleDrop(e) }}
          dock={
            <>
              <input ref={fileInputRef} type="file" accept={ACCEPTED} aria-label="Model file" onChange={handleFileInput} className="hidden" />
              <Button variant="primary" size="large" icon={<UploadOutlined />} loading={loading} onClick={() => fileInputRef.current?.click()}>
                {glbUrl ? 'Another file' : 'Choose a model'}
              </Button>
              {sourceLabel
                ? (
                  <span key={sourceLabel} className="mo-rise flex min-w-0 items-center gap-1 text-[15px] font-medium">
                    <span className="truncate" title={sourceLabel}>{sourceLabel}</span>
                    <Button variant="ghost" className="!min-h-[44px] !min-w-[44px]" icon={<CloseOutlined />} aria-label="Take the model away" onClick={clear} />
                  </span>
                )
                : <span className="text-[14px] text-ink-2">GLB, GLTF, OBJ, STL or PLY. Or drop one on the picture.</span>}
              {!glbUrl && <MadeBy under example={ELEPHANT} />}
            </>
          }>
          <MeshViewerCanvas
            ref={viewerRef}
            glbUrl={glbUrl || ELEPHANT.url}
            materialMode={materialMode}
            envPreset={envPreset}
            autoRotate={autoRotate}
            background={background}
          />
          <StageTools viewer={viewerRef} turning={autoRotate} onTurn={() => setAutoRotate(!autoRotate)} onShot={screenshot} />
          {!glbUrl && <MadeBy example={ELEPHANT} />}
          <div aria-hidden className="drop-here" data-on={over || undefined}>Let go to open it</div>
        </Stage>
      }
      panel={
        <Panel className="gap-6">
          <Surfaces only={MATERIALS} value={materialMode} onChange={setMaterialMode} />
          <Lighting only={LIGHTS} value={envPreset} onChange={setEnvPreset} />
          <Backdrops value={background} onChange={setBackground} />
          {glbUrl && <SaveAs onExport={exportAs} plain={exportUntextured} setPlain={setExportUntextured} />}
          <form className="mt-auto" onSubmit={(e) => { e.preventDefault(); handlePaste() }}>
            <label className="shape-field">From a web address
              <span className="mt-1.5 flex gap-2">
                <input type="text" inputMode="url" value={pasteUrl} onChange={e => setPasteUrl(e.target.value)} placeholder="https://site.com/model.glb" className="!mt-0 min-w-0 flex-1" />
                <Button htmlType="submit" size="large" icon={<LinkOutlined />} disabled={!pasteUrl.trim()}>Open</Button>
              </span>
            </label>
          </form>
        </Panel>
      }
    />
  )
}
