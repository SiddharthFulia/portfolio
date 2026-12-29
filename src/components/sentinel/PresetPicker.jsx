// Preset cards + the Advanced disclosure (budget slider, detection
// toggles). Card chrome copies the AI Video provider picker (luxe-card
// + ring on active + check badge) — the house pattern for preset grids.
//
// `locked` greys the whole picker while a session is running: the preset
// is baked into the session row at create time, so mid-run changes would
// silently not apply.

import { useRef, useState } from 'react'
import { Switch } from 'antd'
import { CheckOutlined, LockOutlined } from '@ant-design/icons'
import { useVault } from '../../contexts/VaultContext'
import Button from '../ui/Button'
import Slider from '../ui/Slider'
import { PRESETS, CUSTOM_MAX_LABELS, VOCAB_PACKS } from './constants'

export default function PresetPicker({
  preset, onPreset,
  budgetMs, onBudgetMs,
  detect, onDetect,
  custom, onCustom,
  locked = false,
}) {
  const { isUnlocked, requireUnlock } = useVault()

  const setDetectKey = (key, value) => onDetect({ ...detect, [key]: value })

  // Faces is Vault-only (contract §12): public visitors see the toggle
  // locked; tapping it opens the site-wide vault modal instead of flipping.
  const onFacesToggle = async (value) => {
    if (isUnlocked) { setDetectKey('faces', value); return }
    const ok = await requireUnlock()
    if (ok) setDetectKey('faces', true)
  }

  return (
    <div className={locked ? 'opacity-60 pointer-events-none select-none' : ''} aria-disabled={locked}>
      <div className='flex items-baseline justify-between gap-2 mb-2'>
        <label className='block text-[11px] uppercase tracking-wider text-ink-2'>Detection preset</label>
        {locked && (
          <span className='text-[10px] font-mono text-ink-3 inline-flex items-center gap-1'>
            <LockOutlined aria-hidden /> locked while a session runs
          </span>
        )}
      </div>

      <div data-mo-tabs='frame' className='grid grid-cols-2 lg:grid-cols-4 gap-3'>
        {PRESETS.map(p => {
          const active = preset === p.id
          return (
            <button
              key={p.id}
              type='button'
              onClick={() => onPreset(p.id)}
              aria-pressed={active}
              className={`luxe-card luxe-card-hover relative p-4 text-left overflow-hidden min-h-[44px] ${
                active ? 'ring-2 ring-accent/70' : ''
              }`}>
              {active && (
                <div className='mo-pop absolute top-1.5 right-1.5 w-5 h-5 rounded-lg bg-accent flex items-center justify-center text-accent-ink z-10'>
                  <CheckOutlined className='text-[9px] font-bold' />
                </div>
              )}
              <div className='relative flex items-start justify-between gap-1 mb-1'>
                <span className={`text-sm font-bold ${active ? 'text-ink-1' : 'text-ink-2'}`}>{p.label}</span>
                <span className='text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-lg bg-accent/12 border border-accent/40 text-accent whitespace-nowrap'>
                  {p.badge}
                </span>
              </div>
              <p className={`relative text-[11px] leading-snug ${active ? 'text-ink-2' : 'text-ink-3'}`}>{p.desc}</p>
            </button>
          )
        })}
      </div>

      <details className='mt-3 text-[10px] font-mono text-ink-3'>
        <summary className='cursor-pointer hover:text-ink-2 select-none py-1.5 min-h-[44px] flex items-center'>
          Advanced · budget = <span className='text-ink-2 ml-1'>{budgetMs}ms</span>
          <span className='mx-1.5' aria-hidden>·</span>
          detect = <span className='text-ink-2 ml-1'>
            {['people', detect.faces && 'faces', detect.fire && 'fire', detect.density && 'density'].filter(Boolean).join(' + ')}
          </span>
          {(custom?.everything || custom?.labels?.length > 0) && (
            <>
              <span className='mx-1.5' aria-hidden>·</span>
              custom = <span className='text-violet-500 ml-1'>
                {custom.everything ? 'everything' : `${custom.labels.length} label${custom.labels.length === 1 ? '' : 's'}`}
              </span>
            </>
          )}
        </summary>

        <div className='mt-2 rounded-lg border border-line bg-surface-1/40 p-4 space-y-4'>
          <div>
            <div className='flex items-baseline justify-between gap-2'>
              <span className='text-[11px] uppercase tracking-wider text-ink-2'>Latency budget</span>
              <span className='text-ink-1 tabular-nums'>{budgetMs}ms</span>
            </div>
            <Slider
              min={1000}
              max={5000}
              step={100}
              value={budgetMs}
              onChange={onBudgetMs}
              disabled={preset !== 'auto'}
              tooltip={{ formatter: (v) => `${v}ms` }}
            />
            <p className='text-[10px] text-ink-3'>
              {preset === 'auto'
                ? 'Auto starts at the strongest model that fits this budget and steps down when latency breaches it.'
                : 'Only the Auto preset uses the budget — Fast / Balanced / Best have fixed targets.'}
            </p>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3'>
            <ToggleRow
              label='People + tracking'
              hint='Always on — the core detector'
              checked
              disabled
              onChange={() => {}}
            />
            {isUnlocked ? (
              <ToggleRow
                label='Face recognition'
                hint='Matches enrolled faces · Vault'
                checked={!!detect.faces}
                onChange={onFacesToggle}
              />
            ) : (
              <ToggleRow
                label={<span className='inline-flex items-center gap-1.5'>Face recognition <LockOutlined aria-hidden className='text-ink-3' /></span>}
                hint='Vault only — tap to unlock'
                checked={false}
                onChange={onFacesToggle}
              />
            )}
            <ToggleRow
              label='Fire / smoke alerts'
              hint='Checks every 3rd analysed frame'
              checked={!!detect.fire}
              onChange={(v) => setDetectKey('fire', v)}
            />
            <ToggleRow
              label='Crowd density'
              hint={preset === 'best' ? 'Heatmap pass on top of detection' : 'Needs the Best preset'}
              checked={!!detect.density && preset === 'best'}
              disabled={preset !== 'best'}
              onChange={(v) => setDetectKey('density', v)}
            />
          </div>

          <CustomObjects preset={preset} custom={custom} onCustom={onCustom} />
        </div>
      </details>
    </div>
  )
}

// "Custom objects" — YOLOE open-vocabulary detection (contract §4). Tag
// chips + curated vocab packs + an Everything-mode switch, all violet —
// the custom-detection accent across overlays and replay too.
function CustomObjects({ preset, custom = { labels: [], everything: false }, onCustom = () => {} }) {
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

  // Pasting "a, b, c" lands here as one change — commit the complete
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
    <div className='pt-4 border-t border-line space-y-3'>
      <div className='flex items-baseline justify-between gap-2'>
        <span className='text-[11px] uppercase tracking-wider text-ink-2 inline-flex items-center gap-2'>
          Custom objects
          <span className='normal-case text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded-lg bg-violet-500/12 border border-violet-400/40 text-violet-500'>
            open vocab
          </span>
        </span>
        <span className={`tabular-nums ${atCap ? 'text-violet-500' : 'text-ink-2'}`}>
          {labels.length} / {CUSTOM_MAX_LABELS}
        </span>
      </div>

      <p className='text-[10px] text-ink-3'>
        Type anything — YOLOE detects it by name. Runs on Balanced / Best only (Auto counts while it sits there), every 2nd analysed frame.
      </p>
      {preset === 'fast' && (everything || labels.length > 0) && (
        <p className='text-[10px] text-accent'>
          The Fast preset skips custom objects — switch to Balanced, Best or Auto for them to run.
        </p>
      )}

      <ToggleRow
        label='Everything mode'
        hint='Prompt-free — ~4,500 built-in classes, no typed labels'
        checked={everything}
        onChange={(v) => onCustom({ ...custom, everything: v })}
      />
      {everything && (
        <p className='text-[10px] text-violet-500'>
          Everything mode scans YOLOE's full built-in vocabulary — typed labels and packs below are ignored.
        </p>
      )}

      <div className={everything ? 'opacity-40 pointer-events-none select-none space-y-3' : 'space-y-3'} aria-disabled={everything}>
        <div
          className='flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-surface-1/60 p-2 cursor-text focus-within:border-violet-400/60 transition-colors'
          onClick={() => inputRef.current?.focus()}>
          {labels.map((l) => (
            <Button
              key={l}
              size='small'
              onClick={() => removeLabel(l)}
              aria-label={`Remove ${l}`}
              className='!h-auto !min-h-[32px] !px-2.5 !py-1 !rounded-full !text-[11px] !bg-violet-500/12 !border-violet-400/40 !text-violet-500 hover:!bg-violet-500/25 hover:!border-violet-300/70'>
              {l}
              <span aria-hidden className='ml-1.5 opacity-70'>×</span>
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
            placeholder={atCap ? 'Label cap reached' : labels.length ? 'Add more…' : 'drone, stroller, ladder… Enter or comma to add'}
            aria-label='Custom object labels'
            className='flex-1 min-w-[140px] min-h-[36px] bg-transparent outline-none border-0 text-xs text-ink-1 placeholder:text-ink-3'
          />
        </div>

        <div>
          <p className='text-[10px] uppercase tracking-wider text-ink-3 mb-1.5'>Quick packs</p>
          <div className='flex flex-wrap gap-1.5'>
            {VOCAB_PACKS.map((pack) => {
              const active = isPackActive(pack)
              return (
                <Button
                  key={pack.id}
                  size='small'
                  variant={active ? 'accent' : 'ghost'}
                  onClick={() => togglePack(pack)}
                  aria-pressed={active}
                  className={`min-h-[44px] !rounded-full !text-[11px] ${
                    active ? '!bg-violet-500/15 !border-violet-400/50 !text-violet-500 hover:!bg-violet-500/25' : ''
                  }`}>
                  {pack.label}
                  <span className='ml-1 opacity-60 tabular-nums'>
                    {active ? <CheckOutlined aria-hidden className='text-[9px]' /> : pack.items.length}
                  </span>
                </Button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

function ToggleRow({ label, hint, checked, disabled = false, onChange }) {
  return (
    <label className={`flex items-center justify-between gap-3 min-h-[44px] ${disabled ? 'opacity-70' : 'cursor-pointer'}`}>
      <span className='min-w-0'>
        <span className='block text-xs font-semibold text-ink-2'>{label}</span>
        <span className='block text-[10px] text-ink-3'>{hint}</span>
      </span>
      <Switch size='small' checked={checked} disabled={disabled} onChange={onChange} />
    </label>
  )
}
