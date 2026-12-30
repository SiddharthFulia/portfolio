// How a model is shown and what it can be saved as. Shared by the Model tab
// (PromptToMesh) and the tab for your own files (MeshVisualize).
import {
  AimOutlined, CameraOutlined, CompressOutlined, DownloadOutlined, ExpandOutlined, SyncOutlined,
} from '@ant-design/icons'
import { Button, Slider } from '../ui'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Toggle } from '../vision/Stage'
import { useSiteTheme } from '../redesign/theme'
import { BACKGROUND_PRESETS, CAMERA_VIEWS, ENV_PRESETS, MATERIAL_MODES } from './MeshViewerCanvas'
import { STUDIO, studioCss } from './studioBackdrop'
import bustFile from '../../assets/3d/bust.glb'
import elephantFile from '../../assets/3d/elephant.glb'
import '../../styles/picked.css'

// Something to look at while there is no model. Both are from Poly Haven, free
// for any use (CC0), made smaller here. The full address, because the viewer
// reads one that starts with a slash as a file on the backend.
const here = (file) => new URL(file, window.location.href).href
export const BUST = { url: here(bustFile), by: 'Rico Cilliers', source: 'https://polyhaven.com/a/marble_bust_01' }
export const ELEPHANT = { url: here(elephantFile), by: 'Greg Zaal', source: 'https://polyhaven.com/a/carved_wooden_elephant' }

/** Who made the example. On the picture, and under it where the picture is small. */
export function MadeBy({ example, under = false }) {
  return (
    <p className={under ? 'px-1 text-[15px] text-ink-2 sm:hidden' : 'sight-note scene-note max-sm:hidden'}>
      An example by {example.by}, <a href={example.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Poly Haven</a>
    </p>
  )
}

export const Title = ({ children }) => <h3 className="mb-3 text-[16px] font-semibold tracking-tight">{children}</h3>

export function Dial({ label, value, show = value, ...rest }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[14px] font-medium text-ink-2">
        <span>{label}</span><span className="tabular-nums text-ink-1">{show}</span>
      </div>
      <Slider className="!mb-0" ariaLabelForHandle={label} value={value} {...rest} />
    </div>
  )
}

/** The surface, as the ball it makes. */
export function Surfaces({ value, onChange, only }) {
  return (
    <div>
      <Title>Surface</Title>
      <div className="look-balls">
        {MATERIAL_MODES.filter((m) => !only || only.includes(m.id)).map((m) => (
          <Button key={m.id} variant="ghost" className="look-ball picked-glass aria-pressed:!text-ink-1" aria-pressed={value === m.id} onClick={() => onChange(m.id)}>
            <span aria-hidden data-look={m.id} />
            <span>{m.label}</span>
          </Button>
        ))}
      </div>
    </div>
  )
}

export function Lighting({ value, onChange }) {
  return (
    <div>
      <Title>Light from</Title>
      <CategoryRail small marks={false} cell={92} label="Light from" value={value} onChange={onChange}
        options={ENV_PRESETS.map((e) => ({ key: e.id, label: e.id === 'none' ? 'Lamps' : e.label }))} />
    </div>
  )
}

export function Backdrops({ value, onChange }) {
  const theme = useSiteTheme()
  return (
    <div>
      <Title>Background</Title>
      <div className="grid grid-cols-[repeat(5,44px)] gap-2">
        {BACKGROUND_PRESETS.map((b) => (
          <Button key={b.id} variant="ghost" className="sight-paint" aria-label={b.label} title={b.label} aria-pressed={value === b.value} onClick={() => onChange(b.value)}>
            <span style={{ '--paint': b.value === STUDIO ? studioCss(theme) : b.value }} />
          </Button>
        ))}
        <label className="shape-colour col-span-2 !min-h-[44px] !py-1 !pl-1" title="Your own colour">
          <input type="color" aria-label="Your own colour" value={value === STUDIO ? '#38253f' : value} onChange={(e) => onChange(e.target.value)} />Own
        </label>
      </div>
    </div>
  )
}

const FORMATS = [
  { id: 'glb', label: 'GLB', hint: 'everything' },
  { id: 'obj', label: 'OBJ', hint: 'for Blender' },
  { id: 'stl', label: 'STL', hint: 'to print' },
  { id: 'ply', label: 'PLY', hint: 'for scans' },
]
export function SaveAs({ onExport, plain, setPlain }) {
  return (
    <div>
      <Title>Save the model</Title>
      <div className="grid grid-cols-2 gap-2">
        {FORMATS.map((f) => (
          <Button key={f.id} className="look-save" icon={<DownloadOutlined />} aria-label={`Save as ${f.label}, ${f.hint}`} onClick={() => onExport(f.id)}>
            <b>{f.label}</b> <span className="text-ink-2">{f.hint}</span>
          </Button>
        ))}
      </div>
      <div className="mt-2"><Toggle on={plain} onChange={setPlain}>Without colours, as plain clay</Toggle></div>
    </div>
  )
}

/** The buttons on the picture. Leave a handler out and its button is gone. */
export function StageTools({ viewer, turning, onTurn, onShot, large, onLarge }) {
  return (
    <>
      <div className="absolute right-3 top-3 z-[2] flex gap-1.5">
        <Button variant="ghost" className="on-stage" icon={<SyncOutlined spin={turning} />} aria-pressed={turning} aria-label="Turn by itself" title="Turn by itself" onClick={onTurn} />
        <Button variant="ghost" className="on-stage" icon={<AimOutlined />} aria-label="Back to the middle" title="Back to the middle" onClick={() => viewer.current?.resetCamera()} />
        {onShot && <Button variant="ghost" className="on-stage" icon={<CameraOutlined />} aria-label="Save a picture" title="Save a picture" onClick={onShot} />}
        {onLarge && <Button variant="ghost" className="on-stage" icon={large ? <CompressOutlined /> : <ExpandOutlined />} aria-pressed={large} aria-label="Large view" title="Large view" onClick={onLarge} />}
      </div>
      <div role="group" aria-label="Look from" className="look-from">
        {CAMERA_VIEWS.map((v) => (
          <Button key={v.id} variant="ghost" className="on-stage" onClick={() => viewer.current?.setCameraView(v.id)}>{v.id === 'iso' ? 'Corner' : v.label}</Button>
        ))}
      </div>
    </>
  )
}
