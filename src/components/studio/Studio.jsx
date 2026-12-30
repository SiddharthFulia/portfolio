// The frame of the image, audio, summary and download tools, and the few form
// parts they share. Styles in studio.css.
//
//   <Studio hues={[…]}> <Heading title="Fix a photo, *or make one*" intro="…" /> … </Studio>
//   <Choices label="Model" value={id} onChange={setId} options={[{ value, label, side, text }]} />
//   <Dial label="Length" min={3} max={30} value={n} show="10 s" onChange={setN} />
//   <More label="Fine tuning" note="20 steps">…</More>
//   <Bench deck={…}> the settings </Bench>
import { useId } from 'react'
import { ConfigProvider } from 'antd'
import { play, still } from '../redesign/motion'
import SplitHeading from '../redesign/motion/SplitHeading'
import AmbientBackdrop from '../redesign/ui/AmbientBackdrop'
import { Slider } from '../ui'
import '../../styles/picked.css'
import './studio.css'

// antd brings its own font and small fields; the pop-ups follow this as well.
const FIELDS = {
  token: { fontFamily: '"Work Sans", sans-serif', controlHeight: 44, borderRadius: 14, fontSize: 15 },
  components: { Modal: { boxShadow: '0 0 0 1px var(--line-strong), 0 40px 90px -30px rgb(0 0 0 / 0.8)' }, Slider: { railSize: 8, handleSize: 20, handleSizeHover: 20, handleLineWidth: 0, handleLineWidthHover: 0, controlSize: 24 } },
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
      <p className="mt-4 [text-wrap:pretty] max-w-[62ch] text-base leading-relaxed text-ink-2 sm:text-lg">{intro}</p>
    </header>
  )
}

/** What is worked on, beside the settings for it. It stays in view next to a long
    form; on a phone it comes first. */
export function Bench({ deck, deckRef, children }) {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] lg:gap-12">
      <div ref={deckRef} className="min-w-0 lg:sticky lg:top-24">{deck}</div>
      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  )
}

/** On a phone the main button is far below what it changes. */
export function bringUp(el) {
  const { top } = el.getBoundingClientRect()
  if (top < 60) window.scrollBy({ top: top - 100, behavior: still() ? 'instant' : 'smooth' })
}

/** Something is missing here. */
export const nudge = (el) =>
  play(el, [{ translate: '0' }, { translate: '-6px' }, { translate: '5px' }, { translate: '-3px' }, { translate: '0' }], { duration: 320, id: 'nudge' })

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

/** A slider with its name and what it is set to. */
export function Dial({ label, value, show = value, ...slider }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="st-label">{label}</span>
        <span className="text-sm tabular-nums text-ink-2">{show}</span>
      </div>
      <Slider {...slider} value={value} tooltip={{ open: false }} ariaLabelForHandle={label} />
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
