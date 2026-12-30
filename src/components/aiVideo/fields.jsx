// The controls of the video studio's forms.
import { Switch } from 'antd'
import CategoryRail from '../redesign/ui/CategoryRail'
import '../../styles/video-studio.css'
import '../../styles/picked.css'

/** A named control. `group` for a set of buttons, otherwise the label belongs to the field in it. */
export function Field({ label, note, group = false, className = '', children }) {
  const Box = group ? 'div' : 'label'
  return (
    <Box className={`block min-w-0 ${className}`}>
      <span className="mb-2 flex items-baseline justify-between gap-3 text-sm font-medium text-ink-1">
        {label}
        {note && <span className="font-normal text-ink-2">{note}</span>}
      </span>
      {children}
    </Box>
  )
}

/** A few short choices in one connected control. options: [{ key, label }] or plain values. */
export function Choice({ label, options, value, onChange }) {
  return (
    <CategoryRail small marks={false} label={label} value={value} onChange={onChange}
      options={options.map((o) => (typeof o === 'object' ? o : { key: o, label: o }))} />
  )
}

/** The shape of the picture, each drawn as what it is. On a phone it fills the line. */
export function ShapePick({ label = 'Shape', options, value, onChange }) {
  return (
    <CategoryRail small marks={false} cell={92} label={label} value={value} onChange={onChange}
      className={options.length > 3 ? 'sm:max-w-[432px]' : 'sm:w-[324px]'}
      options={options.map(({ key, label: name }) => {
        const [w, h] = key.split(':').map(Number)
        const k = 18 / Math.max(w, h)
        return { key, label: <span className="vs-shape" title={`${name}, ${key}`}><i aria-hidden style={{ width: Math.round(w * k), height: Math.round(h * k) }} />{name}</span> }
      })} />
  )
}

export function SwitchRow({ label, note, checked, onChange, className = '' }) {
  return (
    <label className={`vs-switch ${className}`}>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink-1">{label}</span>
        {note && <span className="block text-[13px] leading-snug text-ink-2">{note}</span>}
      </span>
      <Switch aria-label={label} checked={checked} onChange={onChange} />
    </label>
  )
}
