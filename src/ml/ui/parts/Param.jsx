// One setting of a model, drawn from its entry in `params` of model.js:
// { id, label, sign, kind: number | whole | choice | switch | text, min, max, step, log, choices, most (letters of a text), def, say }.
//
//   <Param of={p} value={v} onChange={(v) => …} />        `say`: with the sentence below it
//
// The pages show all settings through this, so that they look and work the same.
import { useId, useMemo } from 'react'
import { Input, Select, Switch, Tooltip } from 'antd'
import { Slider } from '../../../components/ui'
import Tex from './Tex'

/** 0.00012 → "0.00012", 1234567 → "1,234,567", 0.1 + 0.2 → "0.3" */
export function shown(v, digits = 3) {
  if (typeof v !== 'number') return String(v ?? '')
  if (!Number.isFinite(v)) return Number.isNaN(v) ? 'not a number' : v > 0 ? '∞' : '-∞'
  if (Number.isInteger(v)) return v.toLocaleString('en-US')
  const a = Math.abs(v)
  if (a < 1e-4 || a >= 1e6) return v.toExponential(1).replace('e', ' · 10^').replace('+', '').replace(/\^(-?\d+)/, (_, n) => [...n].map((c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])).join(''))
  return String(+v.toPrecision(digits))
}

/** The start values of a list of params. */
export const startValues = (params) => Object.fromEntries(params.map((p) => [p.id, p.def]))

const TICKS = 200
export default function Param({ of: p, value = p.def, onChange, say = false, accent, disabled }) {
  const id = useId()
  const logs = useMemo(() => (p.log ? [Math.log10(p.min), Math.log10(p.max)] : null), [p])
  const name = <span className="ml-param-name" id={id}>{p.label}{p.sign && <Tex>{p.sign}</Tex>}</span>
  const words = p.say && !say ? <Tooltip title={p.say} placement="topLeft" mouseEnterDelay={0.4}>{name}</Tooltip> : name
  const note = say && p.say && <small>{p.say}</small>

  if (p.kind === 'switch') return <div className="ml-param">{words}<Switch checked={!!value} onChange={onChange} disabled={disabled} aria-labelledby={id} />{note}</div>
  if (p.kind === 'choice') return (
    <div className="ml-param">{words}
      <Select value={value} onChange={onChange} disabled={disabled} aria-labelledby={id} size="large" popupMatchSelectWidth={false} options={p.choices.map(([v, label]) => ({ value: v, label }))} />{note}
    </div>
  )
  if (p.kind === 'text') return <div className="ml-param">{words}<Input className="ml-param-wide" size="large" value={value} maxLength={p.most} disabled={disabled} aria-labelledby={id} onChange={(e) => onChange(e.target.value)} />{note}</div>
  const whole = p.kind === 'whole'
  const toSlider = (v) => (logs ? Math.round(((Math.log10(v) - logs[0]) / (logs[1] - logs[0])) * TICKS) : v)
  const fromSlider = (v) => {
    if (!logs) return v
    const raw = 10 ** (logs[0] + (v / TICKS) * (logs[1] - logs[0]))
    return v <= 0 ? p.min : v >= TICKS ? p.max : whole ? Math.round(raw) : +raw.toPrecision(2)
  }
  return (
    <div className="ml-param">{words}<output>{shown(value)}</output>
      <Slider accent={accent} disabled={disabled} min={logs ? 0 : p.min} max={logs ? TICKS : p.max} step={logs ? 1 : p.step ?? (whole ? 1 : (p.max - p.min) / 100)} value={toSlider(value)} onChange={(v) => onChange(fromSlider(v))}
        tooltip={{ open: false }} aria-label={p.label} ariaValueTextFormatterForHandle={(v) => shown(fromSlider(v))} />
      {note}
    </div>
  )
}
