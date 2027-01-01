// One setting of a model, drawn from its entry in `params` of model.js:
// { id, label, sign, kind: number | whole | choice | switch | text, min, max, step, log, choices, most (letters of a text), def, say }.
//
//   <Param of={p} value={v} onChange={(v) => …} />        `say`: with the sentence below it
//
// The pages show all settings through this, so that they look and work the same.
import { useId, useMemo } from 'react'
import { Input, Select, Switch, Tooltip } from 'antd'
import { Slider } from '../../../components/ui'
import { readable, say as inWords } from '../../core/fit.js'
import Tex from './Tex'

/** 0.00012 → "0.00012", −1234567 → "−1,234,567", 0.1 + 0.2 → "0.3". To be read, not to calculate with. */
export function shown(v, digits = 3) {
  if (typeof v !== 'number') return String(v ?? '')
  if (!Number.isFinite(v)) return Number.isNaN(v) ? 'not a number' : v > 0 ? '∞' : '−∞'
  if (Number.isInteger(v)) return readable(v.toLocaleString('en-US'))
  if (Math.abs(v) < 1e-4 || Math.abs(v) >= 1e6) return inWords(v, 2)
  return readable(+v.toPrecision(digits))
}

/** The start values of a list of params. */
export const startValues = (params) => Object.fromEntries(params.map((p) => [p.id, p.def]))

/** The numbers a slider with a log scale stops at: round ones, and the one it starts with. Each is another one than its neighbour, so a key always moves on. */
export function stopsOf({ min, max, def, kind }) {
  const all = new Set([min, max, def]), TICKS = 200
  for (let i = 1; i < TICKS; i++) { const v = +(min * (max / min) ** (i / TICKS)).toPrecision(2); all.add(kind === 'whole' ? Math.round(v) : v) }
  return [...all].filter((v) => v >= min && v <= max).sort((a, b) => a - b)
}

export default function Param({ of: p, value = p.def, onChange, say = false, accent, disabled }) {
  const id = useId()
  const stops = useMemo(() => (p.log ? stopsOf(p) : null), [p])
  const name = <span className="ml-param-name" id={id}>{p.label}{p.sign && <Tex>{p.sign}</Tex>}</span>
  const words = p.say && !say ? <Tooltip title={p.say} placement="topLeft" mouseEnterDelay={0.4}>{name}</Tooltip> : name
  const note = say && p.say && <small>{p.say}</small>

  if (p.kind === 'switch') return <label className="ml-param ml-param-switch">{words}<Switch checked={!!value} onChange={onChange} disabled={disabled} aria-labelledby={id} />{note}</label>
  if (p.kind === 'choice') return (
    <div className="ml-param">{words}
      <Select value={value} onChange={onChange} disabled={disabled} aria-labelledby={id} size="large" popupMatchSelectWidth={false} options={p.choices.map(([v, label]) => ({ value: v, label }))} />{note}
    </div>
  )
  if (p.kind === 'text') return <div className="ml-param">{words}<Input className="ml-param-wide" size="large" value={value} maxLength={p.most} disabled={disabled} aria-labelledby={id} onChange={(e) => onChange(e.target.value)} />{note}</div>
  const whole = p.kind === 'whole'
  const at = stops ? stops.reduce((best, v, i) => (Math.abs(Math.log(v / value)) < Math.abs(Math.log(stops[best] / value)) ? i : best), 0) : value
  const valueAt = (v) => (stops ? stops[v] : v), heard = (v) => shown(v === at ? value : valueAt(v))
  return (
    <div className="ml-param">{words}<output>{shown(value)}</output>
      <Slider accent={accent} disabled={disabled} min={stops ? 0 : p.min} max={stops ? stops.length - 1 : p.max} step={stops ? 1 : p.step ?? (whole ? 1 : (p.max - p.min) / 100)} value={at} onChange={(v) => onChange(valueAt(v))}
        tooltip={{ open: false }} aria-label={p.label} ariaValueTextFormatterForHandle={heard} />
      {note}
    </div>
  )
}
