// <CodeExportPanel> — tabbed, ready-to-paste code export for Lab demos.
// Takes `files` = [{ id, label, filename, code }] where `code` is real
// working source generated from the demo's live params. No highlighter
// dependency exists in package.json, so rendering is a token-less dark
// <pre> (deliberate — no new npm deps).
//
// Also exports the small shared pieces every Lab customizer uses:
//   Field           — label + live value readout above a control
//   SwatchRow       — color / option chips built on the ui <Button>
//   CustomizerShell — "Customize & Export" section chrome
//   hexToRgba       — tiny color helper for code generators

import { useState } from 'react'
import { DownloadOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import CopyButton from './CopyButton'

export const hexToRgba = (hex, a = 1) => {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  const n = parseInt(full, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

export const Field = ({ label, value, children }) => (
  <div>
    <div className='flex items-baseline justify-between gap-3 mb-1.5'>
      <span className='text-xs font-semibold text-ink-2'>{label}</span>
      {value != null && (
        <span className='text-xs font-mono text-accent tabular-nums'>{value}</span>
      )}
    </div>
    {children}
  </div>
)

export const SwatchRow = ({ label, options, value, onChange }) => (
  <Field label={label} value={options.find(o => o.value === value)?.name}>
    <div className='flex flex-wrap gap-2'>
      {options.map(o => (
        <Button
          key={o.value}
          size='small'
          variant={value === o.value ? 'tonal' : 'ghost'}
          onClick={() => onChange(o.value)}
          className='!min-h-[44px]'
          icon={
            <span
              aria-hidden
              className='inline-block h-3 w-3 rounded-full border border-white/20'
              style={{ background: o.swatch || o.value }}
            />
          }
        >
          {o.name}
        </Button>
      ))}
    </div>
  </Field>
)

const download = (file) => {
  const blob = new Blob([file.code], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

const CodeExportPanel = ({ files = [], note, className = '' }) => {
  const [activeId, setActiveId] = useState(files[0]?.id)
  const active = files.find(f => f.id === activeId) || files[0]
  if (!active) return null
  const lineCount = active.code.split('\n').length

  return (
    <div className={`rounded-card border border-line overflow-hidden ${className}`.trim()}>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-2 px-3 sm:px-4 py-2.5 bg-surface-1 border-b border-line'>
        <span className='text-xs font-semibold text-ink-2'>Export as</span>
        <div className='flex flex-wrap gap-1.5'>
          {files.map(f => (
            <Button
              key={f.id}
              size='small'
              variant={f.id === active.id ? 'tonal' : 'subtle'}
              onClick={() => setActiveId(f.id)}
              className='!min-h-[44px]'
            >
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      <div className='bg-[#0a0a0e]'>
        <div className='flex flex-wrap items-center gap-x-3 gap-y-2 px-3 sm:px-4 py-2 border-b border-white/[0.06]'>
          <span className='font-mono text-[11px] text-white/45'>{active.filename}</span>
          <span className='font-mono text-[11px] text-white/25 tabular-nums'>{lineCount} lines</span>
          <div className='ml-auto flex flex-wrap items-center gap-2'>
            <Button
              size='small'
              variant='ghost'
              icon={<DownloadOutlined />}
              onClick={() => download(active)}
              className='!min-h-[44px]'
            >
              Download
            </Button>
            <CopyButton getText={() => active.code} label='Copy code' />
          </div>
        </div>
        <pre data-lenis-prevent className='m-0 px-4 py-4 overflow-auto max-h-[420px] whitespace-pre font-mono text-[12.5px] leading-[1.75] text-[#d9d9e3]'>
          <code>{active.code}</code>
        </pre>
      </div>

      {note && (
        <div className='px-4 py-2 bg-surface-1 border-t border-line text-caption text-ink-3'>
          {note}
        </div>
      )}
    </div>
  )
}

export const CustomizerShell = ({ preview, controls, files, note }) => (
  <section className='mt-6 rounded-card border border-line bg-surface-1 p-4 sm:p-5'>
    <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-4'>
      <h3 className='text-sm font-semibold text-ink-1'>Customize &amp; Export</h3>
      <p className='text-caption text-ink-3'>
        Tune the controls — the generated code updates live. Copy or download it in any flavour.
      </p>
    </div>
    <div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
      <div className='min-w-0'>{preview}</div>
      <div className='min-w-0 space-y-4'>{controls}</div>
    </div>
    <CodeExportPanel files={files} note={note} className='mt-5' />
  </section>
)

export default CodeExportPanel
