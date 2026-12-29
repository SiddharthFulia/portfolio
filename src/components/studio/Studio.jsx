// The frame of the image, audio, summary and download tools, and the few form
// parts they share. Styles in studio.css.
//
//   <Studio hues={[…]}> <Heading title="Fix a photo, *or make one*" intro="…" /> … </Studio>
//   <Choices label="Model" value={id} onChange={setId} options={[{ value, label, side, text }]} />
//   <More label="Fine tuning" note="20 steps">…</More>
import { useId } from 'react'
import { ConfigProvider } from 'antd'
import SplitHeading from '../redesign/motion/SplitHeading'
import AmbientBackdrop from '../redesign/ui/AmbientBackdrop'
import './studio.css'

// antd brings its own font and small fields; the pop-ups follow this as well.
const FIELDS = {
  token: { fontFamily: '"Work Sans", sans-serif', controlHeight: 44, borderRadius: 14, fontSize: 15 },
  components: { Slider: { railSize: 8, handleSize: 20, handleSizeHover: 20, handleLineWidth: 0, handleLineWidthHover: 0, controlSize: 24 } },
}

export default function Studio({ hues = ['var(--cat-ai)', 'var(--rose)'], className = '', children }) {
  return (
    <ConfigProvider theme={FIELDS}>
      <div className={`studio relative min-h-screen bg-bg text-ink-1 page-top pb-20 px-4 sm:px-6 ${className}`}>
        <AmbientBackdrop hues={hues} />
        <div className="mx-auto min-w-0 max-w-container">{children}</div>
      </div>
    </ConfigProvider>
  )
}

/** The top of a tool: one large line, one sentence. */
export function Heading({ title, intro }) {
  return (
    <header>
      <SplitHeading text={title} />
      <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink-2 sm:text-lg">{intro}</p>
    </header>
  )
}

/** One of a few. The chosen row opens and shows its text. */
export function Choices({ label, value, onChange, options, disabled }) {
  const name = useId()
  return (
    <div role="radiogroup" aria-label={label} className="st-choices">
      {options.map((o) => (
        <label key={o.value} className="st-choice">
          <input type="radio" name={name} value={o.value} checked={o.value === value} disabled={disabled}
            onChange={() => onChange(o.value)} />
          <i aria-hidden />
          <b>{o.label}</b>
          {o.side ? <small>{o.side}</small> : <span />}
          {o.text && <p><span><span>{o.text}</span></span></p>}
        </label>
      ))}
    </div>
  )
}

/** Settings most people never need. `note` says what they are set to while closed. */
export function More({ label, note, open, children }) {
  return (
    <details className="st-more" open={open || undefined}>
      <summary>
        <span className="st-label">{label}</span>
        {note && <span className="st-note min-w-0 truncate transition-opacity">{note}</span>}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
      </summary>
      <div className="mo-unfold space-y-5 pb-5">{children}</div>
    </details>
  )
}
