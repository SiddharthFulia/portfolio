// The building blocks of the /qr editor: labelled fields, picture tiles,
// ready-made looks and the damage curve.
import { useEffect, useRef, useState } from 'react'
import { Input, InputNumber, Popover, Tooltip } from 'antd'
import { InfoCircleOutlined } from '@ant-design/icons'
import { Button, Slider } from '../ui'

const TIP = { root: { maxWidth: 380 } }

export function Field({ label, help, note, aside, children, className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <div className='mb-2 flex min-h-[24px] items-center gap-2'>
        <span className='text-sm font-medium text-ink-1'>{label}</span>
        {help && (
          <Tooltip title={help} styles={TIP}>
            <InfoCircleOutlined tabIndex={0} aria-label={`About ${label}`} className='cursor-help text-ink-3 transition-colors hover:text-accent' />
          </Tooltip>
        )}
        {aside && <span className='ml-auto'>{aside}</span>}
      </div>
      {children}
      {note && <p className='mt-1.5 text-sm leading-snug text-ink-2'>{note}</p>}
    </div>
  )
}

export function SliderNum({ min, max, step = 1, value, onChange, accent = 'amber', unit, label }) {
  return (
    <div className='flex items-center gap-3'>
      <div className='min-w-0 flex-1'>
        <Slider min={min} max={max} step={step} value={value} onChange={onChange} accent={accent} aria-label={label} />
      </div>
      <InputNumber
        min={min} max={max} step={step} value={value} aria-label={label}
        onChange={(v) => onChange(v ?? min)}
        suffix={unit}
        // Digits only, with an optional minus and decimal point.
        parser={(v) => {
          const s = String(v ?? '').replace(/[^\d.-]/g, '')
          return s === '' ? min : Number(s)
        }}
        className='!w-[92px] shrink-0'
      />
    </div>
  )
}

// Choices shown as pictures. `art` is any node; the name stands below it.
export function Tiles({ label, options, value, onChange, className = 'grid-cols-3 sm:grid-cols-6' }) {
  return (
    <div role='group' aria-label={label} className={`grid gap-2 ${className}`}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Button
            key={o.value} variant='bare' aria-pressed={on} onClick={() => onChange(o.value)}
            className={`flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-xl px-1 py-2.5 text-sm transition-[background-color,box-shadow,color] duration-200
              ${on ? 'bg-accent/10 text-ink-1 shadow-[inset_0_0_0_2px_var(--accent)]' : 'bg-surface-1/70 text-ink-2 shadow-[inset_0_0_0_1px_var(--line)] hover:bg-surface-2 hover:text-ink-1'}`}
          >
            <span className={`grid h-8 place-items-center transition-transform duration-200 motion-reduce:transform-none ${on ? 'scale-110 text-accent' : ''}`}>{o.art}</span>
            {o.label}
          </Button>
        )
      })}
    </div>
  )
}

// A colour well with its code beside it. The code can be typed too.
export function Colour({ label, value, onChange, disabled }) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  const commit = (v) => { if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toLowerCase()); else setText(value) }
  return (
    <div className={`flex items-center gap-3 rounded-xl bg-surface-1/70 p-2 shadow-[inset_0_0_0_1px_var(--line)] ${disabled ? 'opacity-40' : ''}`}>
      <span className='relative h-11 w-14 shrink-0 overflow-hidden rounded-lg shadow-[inset_0_0_0_1px_rgb(var(--ink-1-c)/0.18)]' style={{ background: value }}>
        <input type='color' aria-label={label} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className='absolute inset-0 h-full w-full cursor-pointer opacity-0' />
      </span>
      <span className='min-w-0 flex-1'>
        <span className='block text-sm font-medium text-ink-1'>{label}</span>
        <Input
          variant='borderless' className='!p-0 !text-sm !text-ink-2 !tabular-nums' value={text} disabled={disabled} maxLength={7} aria-label={`${label}, colour code`}
          onChange={(e) => setText(e.target.value)} onBlur={() => commit(text)} onPressEnter={() => commit(text)}
        />
      </span>
    </div>
  )
}

// A small drawing of the current code. `paint(canvas)` does the work.
export function MiniCode({ paint, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    paint(ref.current)
    // renderQR sizes the canvas in pixels; here the box decides.
    Object.assign(ref.current.style, { width: '100%', height: '100%' })
  }, [paint])
  return <canvas ref={ref} aria-hidden className={`block aspect-square w-full ${className}`} />
}

// How often the code still reads at each level of damage. Press a level to
// put that much damage on the code itself.
export function DamageCurve({ points, levels, value, onPick }) {
  const box = useRef(null)
  const at = (e) => {
    const r = box.current.getBoundingClientRect()
    return levels[Math.max(0, Math.min(levels.length - 1, Math.floor(((e.clientX - r.left) / r.width) * levels.length)))]
  }
  return (
    <div>
      <div
        ref={box} role='img' aria-label='How often the code still reads, from no damage to 40 percent'
        className='flex h-44 cursor-pointer items-end gap-[3px] sm:gap-1.5' onClick={(e) => onPick(at(e))}
      >
        {levels.map((d) => {
          const p = points.find((x) => x.d === d)
          const share = p ? p.ok : null
          return (
            <span key={d} className='relative flex h-full flex-1 items-end rounded-md transition-colors hover:bg-ink-1/[0.05]'>
              <span
                className='block w-full origin-bottom rounded-md transition-transform duration-500 ease-out motion-reduce:transition-none'
                style={{
                  height: '100%',
                  transform: `scaleY(${share == null ? 0.03 : 0.06 + share * 0.94})`,
                  background: share == null ? 'rgb(var(--ink-1-c) / 0.12)' : share === 1 ? 'var(--cat-game)' : share > 0 ? 'var(--accent)' : 'var(--rose)',
                }}
              />
              {d === value && <span className='absolute -inset-x-[2px] -inset-y-1 rounded-lg shadow-[inset_0_0_0_2px_rgb(var(--ink-1-c)/0.85)]' />}
            </span>
          )
        })}
      </div>
      <div className='mt-3 flex justify-between text-sm tabular-nums text-ink-2'><span>No damage</span><span>20%</span><span>40%</span></div>
    </div>
  )
}

// Saving asks for a name in place, not in a browser prompt.
export function SaveButton({ onSave, saving, disabled, children = 'Save', ...rest }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const go = () => { setOpen(false); onSave(title); setTitle('') }
  return (
    <Popover
      trigger='click' open={open} onOpenChange={(o) => !disabled && setOpen(o)} placement='top'
      content={
        <div className='flex w-[min(300px,80vw)] gap-2'>
          <Input autoFocus value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} onPressEnter={go} placeholder='Name it (optional)' aria-label='Name of this code' />
          <Button variant='primary' onClick={go}>Save</Button>
        </div>
      }
    >
      <Button loading={saving} disabled={disabled} {...rest}>{children}</Button>
    </Popover>
  )
}
