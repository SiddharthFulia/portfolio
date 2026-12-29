// Time control picker — the usual presets, minutes plus seconds per move.
// 'none' plays without clocks.

import { stepFocus } from './Segmented'

export const TIME_CONTROLS = [
  { id: 'none',     label: 'No clock', short: '∞',     baseMs: null,   incMs: 0   },
  { id: 'bullet1',  label: 'Bullet',   short: '1+0',   baseMs: 60_000, incMs: 0   },
  { id: 'bullet21', label: 'Bullet',   short: '2+1',   baseMs: 120_000, incMs: 1_000 },
  { id: 'blitz30',  label: 'Blitz',    short: '3+0',   baseMs: 180_000, incMs: 0   },
  { id: 'blitz32',  label: 'Blitz',    short: '3+2',   baseMs: 180_000, incMs: 2_000 },
  { id: 'blitz50',  label: 'Blitz',    short: '5+0',   baseMs: 300_000, incMs: 0   },
  { id: 'rapid100', label: 'Rapid',    short: '10+0',  baseMs: 600_000, incMs: 0   },
  { id: 'rapid155', label: 'Rapid',    short: '15+10', baseMs: 900_000, incMs: 10_000 },
  { id: 'classic',  label: 'Classical',short: '30+0',  baseMs: 1_800_000, incMs: 0 },
]

export default function TimeControlPicker({ value, onChange }) {
  return (
    <div role="radiogroup" onKeyDown={stepFocus} aria-label="Time control" className="grid grid-cols-5 gap-1.5">
      {TIME_CONTROLS.map(t => {
        const on = value?.id === t.id
        return (
          <button key={t.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(t)}
            aria-label={t.baseMs ? `${t.label}, ${t.short}` : 'No clock'}
            title={t.label}
            className={`min-h-[34px] rounded-lg border text-[12.5px] font-semibold tabular-nums transition-colors [@media(pointer:coarse)]:min-h-[44px] ${
              t.id === 'none' ? 'col-span-2' : ''
            } ${on ? 'border-accent bg-accent/15 text-accent' : 'border-line bg-surface-1/40 text-ink-2 hover:border-line-strong hover:text-ink-1'}`}>
            {t.id === 'none' ? 'No clock' : t.short}
          </button>
        )
      })}
    </div>
  )
}
