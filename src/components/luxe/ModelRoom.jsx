// One model of the library, large: the viewer with its words, its maker and the
// file. A job that is not finished shows how far it is, or why it stopped.
// Opens from its tile (Overlay); the still stands in until the model is there.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CloseOutlined, DeleteOutlined, DownOutlined, DownloadOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import { Overlay, still as calm } from '../redesign/motion'
import { useSiteTheme } from '../redesign/theme'
import { saveFile } from '../../lib/saveFile'
import { notice } from '../../lib/notice'
import MeshViewerCanvas from './MeshViewerCanvas'
import { StageTools } from './MeshLook'
import { ModelMark, Progress } from './ModelTile'
import { resolveGlbUrl } from './meshUrl'
import { studioCss } from './studioBackdrop'
import { dayOf, lastedFor, makerOf, momentOf, sizeOf, whyFailed } from './modelWords'
import { unparsed } from '../../lib/plainError'

function Facts({ row }) {
  const facts = [
    ['Engine', makerOf(row)],
    ['Asked for', momentOf(row.createdAt)],
    ['Finished', momentOf(row.completedAt)],
    ['Took', lastedFor(row.elapsedMs)],
    ['Steps', row.steps],
    ['Follows the words', row.guidance],
    ['Should not be', row.negativePrompt],
    ['Detail of the form', row.meshQuality],
    ['Detail of the texture', row.textureQuality],
    ['Texture size', row.textureResolution && `${row.textureResolution} pixels`],
    ['Triangles, at most', row.polygonTarget && Number(row.polygonTarget).toLocaleString()],
    ['Seed', row.seed],
    ['File', sizeOf(row.bytes)],
    ['Last report', row.status === 'completed' ? '' : row.progressMessage],
    ['What the engine said', unparsed(row.error)],
    ['Job', row.jobId],
  ].filter(([, v]) => v !== null && v !== undefined && v !== '')
  return (
    <dl className="room-facts">
      {facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      {row.imageUrl && <div><dt>Started from</dt><dd><a href={row.imageUrl} target="_blank" rel="noopener noreferrer">this picture</a></dd></div>}
      {row.glbUrl && <div><dt>Address</dt><dd><a href={resolveGlbUrl(row.glbUrl)} target="_blank" rel="noopener noreferrer">the file itself</a></dd></div>}
    </dl>
  )
}

export default function ModelRoom({ row, poster, waits, onClose, onEdit, onDelete }) {
  const theme = useSiteTheme()
  const viewer = useRef(null)
  const close = useRef(null)
  const [turning, setTurning] = useState(() => !calm())
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [room] = useState(() => window.innerWidth >= 860) // beside the model there is room for all of it

  // The page behind it stays where it is and is out of reach.
  useEffect(() => {
    const page = document.getElementById('root')
    const root = document.documentElement
    const before = root.style.overflow
    const back = document.activeElement
    root.style.overflow = 'hidden'
    if (page) page.inert = true
    close.current?.focus({ preventScroll: true })
    return () => {
      root.style.overflow = before
      if (page) page.inert = false
      back?.focus?.({ preventScroll: true })
    }
  }, [])
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('.ant-modal-confirm')) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const shot = () => {
    const picture = viewer.current?.takeScreenshot?.()
    if (!picture) { notice.error('The picture could not be saved'); return }
    const a = document.createElement('a')
    a.href = picture
    a.download = `${row.model}-${row.jobId}.png`
    document.body.appendChild(a); a.click(); a.remove()
  }
  const download = async () => {
    setSaving(true)
    await saveFile(resolveGlbUrl(row.glbUrl), `${row.model}-${row.jobId}.glb`)
    setSaving(false)
  }

  const done = !!row.glbUrl
  return createPortal(
    <Overlay>
      <div className="room sight-font" data-lenis-prevent onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
        <div role="dialog" aria-modal="true" aria-label={row.prompt} className="room-panel">
          <div className="sight-stage room-stage" data-theme="dark" style={{ background: studioCss(theme) }}>
            {done ? (
              <>
                <MeshViewerCanvas ref={viewer} glbUrl={row.glbUrl} maker={row.model} autoRotate={turning && ready} onStats={() => setReady(true)} onFail={() => setReady(true)} />
                {poster && <img src={poster} alt="" className="room-poster" data-gone={ready || undefined} />}
                <StageTools viewer={viewer} turning={turning} onTurn={() => setTurning((t) => !t)} onShot={shot} />
              </>
            ) : (
              <div className="room-wait">
                {poster ? <img src={poster} alt="" className="room-block" /> : row.imageUrl ? <img src={row.imageUrl} alt="" /> : <ModelMark state={row.status} />}
              </div>
            )}
          </div>
          <div className="room-words" data-lenis-prevent>
            <h2>{row.prompt}</h2>
            {row.status === 'failed'
              ? <p role="status">{whyFailed(row.error)}</p>
              : done
                ? <p>Made by {makerOf(row)} on {dayOf(row.completedAt || row.createdAt)}{row.elapsedMs ? `, in ${lastedFor(row.elapsedMs)}` : ''}.</p>
                : <div className="mt-3"><Progress row={row} waits={waits} large /></div>}
            {done && (
              <div className="mt-6 grid gap-2.5">
                <Button variant="primary" size="large" block icon={<DownloadOutlined />} loading={saving} onClick={download}>
                  Download{row.bytes ? `, ${sizeOf(row.bytes)}` : ''}
                </Button>
                <Button size="large" block onClick={() => onEdit(row)}>Change how it looks</Button>
              </div>
            )}
            <details className="fine mt-5 border-t border-line pt-2" open={room}>
              <summary>How it was made <DownOutlined aria-hidden /></summary>
              <Facts row={row} />
            </details>
            <Button variant="subtle" className="room-delete" icon={<DeleteOutlined />} onClick={() => onDelete(row)}>Delete it</Button>
          </div>
          <Button ref={close} variant="ghost" className="on-stage room-close" icon={<CloseOutlined />} aria-label="Close" title="Close" onClick={onClose} />
        </div>
      </div>
    </Overlay>,
    document.body,
  )
}
