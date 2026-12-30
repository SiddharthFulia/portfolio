// Time control picker — the usual presets, minutes plus seconds per move.
// 'none' plays without clocks.

import Segmented from './Segmented'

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
    <Segmented
      label="Time control" cell={52} className="tabular-nums"
      value={value?.id}
      onChange={(id) => onChange(TIME_CONTROLS.find(t => t.id === id))}
      options={TIME_CONTROLS.map(t => ({
        value: t.id, title: t.label, wide: !t.baseMs,
        label: t.baseMs ? t.short : t.label,
      }))}
    />
  )
}
