// The controls of the lab demos, so that thirty small tools feel like one lab.
//
//   <Deck side={<>controls</>}>drawing</Deck>   drawing on the left, controls on the right
//   <Choice label="Wave" options={['Sine', { key, label, swatch }]} value onChange />
//   <Dial label="Speed" say="1.5x" min max step value onChange />
//   <Act variant="primary" onClick>Play</Act>
//   <Words label value onChange />   one line of text        <Ink label value onChange />   a colour
//   <Facts items={[['Swaps', 12]]} />                        <Legend items={[['#fbbf24', 'Comparing']]} />
//   <Say tone="good">Found 25</Say>   what just happened, in one line
//   useSettings({ speed })            puts the settings into the code of the demo
import { useId } from 'react'
import { Button, Slider } from '../ui'
import CategoryRail from '../redesign/ui/CategoryRail'
import '../../styles/lab.css'

export { useSettings } from './code/settings'

export const Deck = ({ children, side, className = '' }) => (
  <div className={`lab-deck grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8 ${className}`}>
    <div className='min-w-0'>{children}</div>
    <div className='flex min-w-0 flex-col gap-6'>{side}</div>
  </div>
)

export const Label = ({ children, say, ...rest }) => (
  <div className='mb-2 flex items-baseline justify-between gap-3 text-[15px]'>
    <span className='font-medium text-ink-1' {...rest}>{children}</span>
    {say != null && <span className='tabular-nums text-ink-2'>{say}</span>}
  </div>
)

export function Choice({ label, options, value, onChange, cell = 84, className = '' }) {
  const list = options.map((o) => (typeof o === 'object' ? o : { key: o, label: o }))
  return (
    <div className={`min-w-0 ${className}`}>
      <Label aria-hidden>{label}</Label>
      <CategoryRail
        small label={label} cell={cell} value={value} onChange={onChange}
        options={list.map(({ swatch, ...o }) => (swatch ? { ...o, label: <span className='inline-flex items-center gap-1.5'><i aria-hidden className='h-3 w-3 shrink-0 rounded-full' style={{ background: swatch }} />{o.label}</span> } : o))}
      />
    </div>
  )
}

export const Dial = ({ label, say, value, accent = 'amber', ...rest }) => (
  <div className='min-w-0'>
    <Label aria-hidden say={say ?? value}>{label}</Label>
    <Slider accent={accent} value={value} tooltip={{ open: false }} ariaLabelForHandle={label} {...rest} />
  </div>
)

// The icon is only for the eye: its own label would become part of the button's name.
export const Act = ({ className = '', icon, ...rest }) => <Button {...rest} icon={icon && <span aria-hidden className='inline-flex'>{icon}</span>} className={`!min-h-[48px] !px-5 ${className}`} />

const FIELD = 'min-h-[48px] w-full rounded-xl border border-line-strong bg-bg px-4 text-base text-ink-1 placeholder:text-ink-3 focus:border-accent focus:outline-none'

export function Words({ label, say, hidden, onChange, className = '', ...rest }) {
  const id = useId()
  return (
    <div className='min-w-0'>
      {hidden ? <label htmlFor={id} className='sr-only'>{label}</label> : (
        <label htmlFor={id} className='mb-2 flex items-baseline justify-between gap-3 text-[15px]'>
          <span className='font-medium text-ink-1'>{label}</span>
          {say != null && <span className='tabular-nums text-ink-2'>{say}</span>}
        </label>
      )}
      <input id={id} type='text' autoComplete='off' spellCheck={false} onChange={(e) => onChange(e.target.value)} className={`${FIELD} ${className}`} {...rest} />
    </div>
  )
}

export const Ink = ({ label, value, onChange, className = '' }) => (
  <label className={`flex min-h-[48px] min-w-0 cursor-pointer items-center gap-3 text-[15px] font-medium text-ink-1 ${className}`}>
    <input type='color' value={value} onChange={(e) => onChange(e.target.value)} className='lab-ink h-12 w-12 shrink-0 cursor-pointer' />
    {label}
  </label>
)

export const Facts = ({ items, className = '' }) => (
  <dl className={`flex flex-wrap gap-x-8 gap-y-3 ${className}`}>
    {items.map(([label, value]) => (
      <div key={label} className='flex min-w-0 flex-col-reverse justify-end'>
        <dt className='text-[15px] text-ink-2'>{label}</dt>
        <dd className='text-2xl font-semibold tabular-nums text-ink-1'>{value}</dd>
      </div>
    ))}
  </dl>
)

export const Legend = ({ items, className = '' }) => (
  <ul className={`flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-ink-2 ${className}`}>
    {items.map(([color, label]) => (
      <li key={label} className='flex items-center gap-2'><i aria-hidden className='h-3 w-3 rounded-[4px]' style={{ background: color }} />{label}</li>
    ))}
  </ul>
)

const TONES = { good: 'text-accent-emerald', bad: 'text-accent-rose', busy: 'text-accent', plain: 'text-ink-1' }
export const Say = ({ children, tone = 'plain', className = '' }) => (
  <p role='status' className={`min-h-[28px] text-lg font-medium leading-snug ${TONES[tone]} ${className}`}>{children}</p>
)

// The dark screen a canvas fills: as tall as the controls beside it, or most of
// a phone. `fit` gives the canvas the pixels of that screen.
export const Screen = ({ children, className = '', ...rest }) => (
  <div className={`lab-screen relative h-[56svh] min-h-[320px] w-full overflow-hidden rounded-2xl bg-bg lg:h-full lg:min-h-[560px] ${className}`} {...rest}>{children}</div>
)
export const fit = (canvas) => {
  const { width, height } = canvas.parentElement.getBoundingClientRect()
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
}
