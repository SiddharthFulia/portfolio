// What Sentinel watches for and how closely. Two parts:
//
//   <PresetPicker …/>    the panel beside the picture: what to look for, the
//                        preset and, for Auto, how far behind it may fall
//   <CustomObjects …/>   anything else, named in words
//
// `locked` replaces the controls while a session runs: the preset is baked
// into the session row at create time, so changes would silently not apply.

import { useRef, useState } from 'react'
import { Switch } from 'antd'
import { CheckOutlined, CloseOutlined, LockOutlined } from '@ant-design/icons'
import { useVault } from '../../contexts/VaultContext'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Button, Slider } from '../ui'
import { Panel } from '../vision/Stage'
import '../../styles/picked.css'
import { PRESETS, CUSTOM_MAX_LABELS, VOCAB_PACKS } from './constants'

const RAIL = PRESETS.map(({ id, label }) => ({ key: id, label }))
const seconds = (ms) => `${(ms / 1000).toFixed(1).replace('.0', '')} s`

export default function PresetPicker({
  preset, onPreset,
  budgetMs, onBudgetMs,
  detect, onDetect,
  locked = false,
}) {
  const { isUnlocked, requireUnlock } = useVault()
  const chosen = PRESETS.find((p) => p.id === preset) || PRESETS[0]

  const setDetectKey = (key, value) => onDetect({ ...detect, [key]: value })

  // Faces is Vault-only (contract §12): public visitors see the toggle
  // locked; tapping it opens the site-wide vault modal instead of flipping.
  const onFacesToggle = async (value) => {
    if (isUnlocked) { setDetectKey('faces', value); return }
    const ok = await requireUnlock()
    if (ok) setDetectKey('faces', true)
  }

  return (
    <Panel>
      <h2 className='text-[20px] font-bold tracking-tight'>What to look for</h2>
      {locked && (
        <p className='mt-2 text-[14px] leading-snug text-ink-2'>
          <LockOutlined aria-hidden className='mr-1.5' />Set for this video. Pick another one to change it.
        </p>
      )}
      <div className={locked ? 'pointer-events-none select-none opacity-60' : ''} inert={locked ? '' : undefined}>
        <div className='mt-2 divide-y divide-line'>
          <ToggleRow label='People' hint='Counted and followed. Always on.' checked disabled />
          <ToggleRow label='Fire and smoke' hint='Raises an alert.' checked={!!detect.fire} onChange={(v) => setDetectKey('fire', v)} />
          <ToggleRow
            label={isUnlocked ? 'Known faces' : <>Known faces <LockOutlined aria-label='Needs the Vault' className='ml-1 text-ink-3' /></>}
            hint={isUnlocked ? 'Names the people enrolled below.' : 'Behind the Vault. Tap to unlock.'}
            checked={isUnlocked && !!detect.faces}
            onChange={onFacesToggle}
          />
          <ToggleRow
            label='Crowd heatmap'
            hint={preset === 'best' ? 'Shows where people stand close together.' : 'Needs Best.'}
            checked={!!detect.density && preset === 'best'}
            disabled={preset !== 'best'}
            onChange={(v) => setDetectKey('density', v)}
          />
        </div>

        <h2 className='mt-5 text-[20px] font-bold tracking-tight'>How closely</h2>
        <CategoryRail small cell={72} label='How closely' options={RAIL} value={preset} onChange={onPreset} marks={false} className='mt-3' />
        <div className='mt-3 min-h-[96px]'>
          <p key={preset} className='mo-rise text-[15px] leading-snug text-ink-2'>{chosen.desc}</p>
          {preset === 'auto' && (
            <div className='mt-4'>
              <p className='flex justify-between text-[14px] text-ink-2'>
                <span>May fall behind by</span><b className='font-semibold tabular-nums text-ink-1'>{seconds(budgetMs)}</b>
              </p>
              <Slider className='!mb-0' min={1000} max={5000} step={100} value={budgetMs} onChange={onBudgetMs}
                ariaLabelForHandle='How far behind it may fall' tooltip={{ formatter: seconds }} />
            </div>
          )}
        </div>
      </div>
    </Panel>
  )
}

// "Custom objects": YOLOE open-vocabulary detection (contract §4). Chips,
// curated packs and an everything switch, all violet, the colour of custom
// finds on every overlay and in the replay too.
export function CustomObjects({ preset, custom = { labels: [], everything: false }, onCustom = () => {} }) {
  const [draft, setDraft] = useState('')
  const inputRef = useRef(null)
  const labels = custom.labels || []
  const everything = !!custom.everything
  const atCap = labels.length >= CUSTOM_MAX_LABELS

  const setLabels = (next) => onCustom({ ...custom, labels: next })

  // Merge raw text / arrays into the chip list: trim, drop empties,
  // dedupe case-insensitively, hard-stop at the 1000-label contract cap.
  const addLabels = (raw) => {
    const parts = (Array.isArray(raw) ? raw : String(raw).split(','))
      .map((s) => s.trim())
      .filter(Boolean)
    if (!parts.length) return
    const next = [...labels]
    const seen = new Set(next.map((l) => l.toLowerCase()))
    for (const p of parts) {
      if (next.length >= CUSTOM_MAX_LABELS) break
      const key = p.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      next.push(p)
    }
    if (next.length !== labels.length) setLabels(next)
  }

  const removeLabel = (label) => setLabels(labels.filter((l) => l !== label))

  const commitDraft = () => {
    if (draft.trim()) addLabels(draft)
    setDraft('')
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      commitDraft()
    } else if (e.key === 'Backspace' && !draft && labels.length) {
      removeLabel(labels[labels.length - 1])
    }
  }

  // Pasting "a, b, c" lands here as one change: commit the complete
  // parts, keep whatever trails the last comma as the live draft.
  const onChange = (e) => {
    const v = e.target.value
    if (v.includes(',')) {
      const parts = v.split(',')
      const rest = parts.pop()
      addLabels(parts)
      setDraft(rest.trimStart())
    } else {
      setDraft(v)
    }
  }

  const lower = new Set(labels.map((l) => l.toLowerCase()))
  const isPackActive = (pack) => pack.items.every((it) => lower.has(it.toLowerCase()))

  const togglePack = (pack) => {
    if (isPackActive(pack)) {
      const packSet = new Set(pack.items.map((it) => it.toLowerCase()))
      setLabels(labels.filter((l) => !packSet.has(l.toLowerCase())))
    } else {
      addLabels(pack.items)
    }
  }

  return (
    <Panel className='film-custom'>
      <div className='flex flex-wrap items-start justify-between gap-x-8 gap-y-3'>
        <div className='min-w-0 max-w-[56ch]'>
          <h2 className='text-[20px] font-bold tracking-tight'>Anything else, in your own words</h2>
          <p className='mt-1.5 text-[15px] leading-snug text-ink-2'>
            {preset === 'fast'
              ? 'Fast skips this part. Choose Balanced, Best or Auto to use it.'
              : 'Name a thing and it is looked for in every second picture. Try Street or Animals: the old film has a bicycle and a dog in it.'}
          </p>
        </div>
        <label className='sight-toggle inline-flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px] font-medium text-ink-1'>
          <Switch checked={everything} onChange={(v) => onCustom({ ...custom, everything: v })} />
          Everything it knows, about 4,500 things
        </label>
      </div>

      <div className={`mt-5 ${everything ? 'pointer-events-none select-none opacity-40' : ''}`} inert={everything ? '' : undefined}>
        <div className='film-words' onClick={() => inputRef.current?.focus()}>
          {labels.map((l) => (
            <Button key={l} variant='subtle' onClick={() => removeLabel(l)} aria-label={`Remove ${l}`} className='film-word'>
              {l}<CloseOutlined aria-hidden className='ml-2 !text-[10px] opacity-70' />
            </Button>
          ))}
          <input
            ref={inputRef}
            type='text'
            value={draft}
            onChange={onChange}
            onKeyDown={onKeyDown}
            onBlur={commitDraft}
            disabled={everything || atCap}
            placeholder={atCap ? 'The list is full' : labels.length ? 'Add another' : 'drone, stroller, ladder'}
            aria-label='Things to look for, separated by commas'
          />
          {labels.length > 0 && <span className={`film-tally ${atCap ? 'text-ink-1' : 'text-ink-3'}`}>{labels.length} of {CUSTOM_MAX_LABELS}</span>}
        </div>

        <div className='mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4'>
          {VOCAB_PACKS.map((pack) => {
            const active = isPackActive(pack)
            return (
              <Button key={pack.id} variant='subtle' onClick={() => togglePack(pack)} aria-pressed={active} className='film-pack picked-glass'>
                <b>{pack.label}{active && <CheckOutlined aria-hidden className='mo-pop ml-2 !text-[12px]' />}</b>
                <span>{pack.items.slice(0, 3).join(', ')} and {pack.items.length - 3} more</span>
              </Button>
            )
          })}
        </div>
      </div>
    </Panel>
  )
}

function ToggleRow({ label, hint, checked, disabled = false, onChange }) {
  return (
    <label className={`sight-toggle flex min-h-[60px] items-center justify-between gap-4 py-2 ${disabled ? '' : 'cursor-pointer'}`}>
      <span className='min-w-0'>
        <span className='block text-[16px] font-medium text-ink-1'>{label}</span>
        <span className='block text-[14px] leading-snug text-ink-2'>{hint}</span>
      </span>
      <Switch checked={checked} disabled={disabled} onChange={onChange} />
    </label>
  )
}
