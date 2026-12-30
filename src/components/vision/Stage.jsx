// The layout every camera page shares: a picture with its controls in one bar
// under it, and one panel beside it with what was read.
//
//   <Bench stage={<Stage dock={…}>picture, overlay, notes</Stage>} panel={<Panel>…</Panel>} />
//   <Toggle on={mesh} onChange={setMesh}>Mesh</Toggle>
//   <Meter label="Mouth open" value={0.2} hue="var(--rose)" />
import { Switch } from 'antd'
import '../../styles/sight.css'

// steady: beside a panel that grows long, the stage keeps its size and stays in view
export function Bench({ stage, panel, wide = false, steady = false }) {
  return (
    <div className="grid items-stretch gap-4 lg:grid-cols-12 lg:gap-5">
      <div className={`min-w-0 ${wide ? 'lg:col-span-8' : 'lg:col-span-7'} ${steady ? 'lg:sticky lg:top-24 lg:self-start' : ''}`}>{stage}</div>
      <div className={`min-w-0 ${wide ? 'lg:col-span-4' : 'lg:col-span-5'}`}>{panel}</div>
    </div>
  )
}

export function Stage({ children, dock, ratio = '4 / 3', className = '', ...rest }) {
  return (
    <section className={`sight-card flex h-full flex-col ${className}`} {...rest}>
      <div className="sight-stage flex-1" data-theme="dark" style={{ aspectRatio: ratio }}>{children}</div>
      {dock && <div className="flex flex-wrap items-center gap-2 p-3 sm:p-4">{dock}</div>}
    </section>
  )
}

export function Panel({ children, className = '', ...rest }) {
  return <section className={`sight-card flex h-full flex-col p-5 sm:p-6 ${className}`} {...rest}>{children}</section>
}

export function Toggle({ on, onChange, children }) {
  return (
    <label className="sight-toggle inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-2.5 text-[14px] font-medium text-ink-2 hover:text-ink-1">
      <Switch size="small" checked={on} onChange={onChange} />
      {children}
    </label>
  )
}

export function Meter({ label, value = 0, hue }) {
  const pct = Math.min(100, Math.max(0, Math.round(value <= 1 ? value * 100 : value)))
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[15px]">
        <span className="text-ink-2">{label}</span>
        <span className="font-semibold tabular-nums text-ink-1">{pct}%</span>
      </div>
      <div className="sight-meter" style={{ '--h': hue }}><span style={{ transform: `scaleX(${pct / 100})` }} /></div>
    </div>
  )
}
