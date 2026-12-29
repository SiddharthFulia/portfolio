// <CodeExportPanel> — tabbed, ready-to-paste code export for Lab demos.
// Takes `files` = [{ id, label, filename, code }] where `code` is real
// working source generated from the demo's live params. No highlighter
// dependency exists in package.json, so rendering is a token-less dark
// <pre> (deliberate — no new npm deps).
//
// Also exports the small shared pieces every Lab customizer uses:
//   Field           — label + live value readout above a control
//   SwatchRow       — one of several colours
//   CustomizerShell — the "make your own" section below a demo
//   hexToRgba       — tiny color helper for code generators

import { useState } from 'react'
import { DownloadOutlined } from '@ant-design/icons'
import CategoryRail from '../redesign/ui/CategoryRail'
import CopyButton from './CopyButton'
import { Act, Choice, Deck, Label } from './kit'

export const hexToRgba = (hex, a = 1) => {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  const n = parseInt(full, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

export const Field = ({ label, value, children }) => (
  <div>
    <Label say={value}>{label}</Label>
    {children}
  </div>
)

export const SwatchRow = ({ label, options, value, onChange }) => (
  <Choice label={label} cell={110} value={value} onChange={onChange} options={options.map((o) => ({ key: o.value, label: o.name, swatch: o.swatch || o.value }))} />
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

  return (
    <div className={`min-w-0 ${className}`.trim()}>
      <div className='mb-3 flex flex-wrap items-center justify-between gap-3'>
        <CategoryRail small label='Export as' value={active.id} onChange={setActiveId} options={files.map((f) => ({ key: f.id, label: f.label }))} className='max-w-full' />
        <div className='flex flex-wrap items-center gap-3'>
          <Act variant='ghost' icon={<DownloadOutlined />} onClick={() => download(active)}>Download</Act>
          <CopyButton getText={() => active.code} label='Copy code' />
        </div>
      </div>
      <pre data-lenis-prevent tabIndex={0} aria-label={active.filename} className='m-0 max-h-[420px] overflow-auto whitespace-pre rounded-2xl bg-bg px-5 py-5 font-mono text-sm leading-[1.75] text-ink-1'>
        <code>{active.code}</code>
      </pre>
      {note && <p className='mt-3 max-w-[70ch] text-[15px] leading-relaxed text-ink-2'>{note}</p>}
    </div>
  )
}

export const CustomizerShell = ({ preview, controls, files, note }) => (
  <section className='mt-12'>
    <h2 className='mb-6 text-h2 font-semibold'>Make your <span className='serif-accent text-grad'>own</span></h2>
    <Deck side={controls}>{preview}</Deck>
    <CodeExportPanel files={files} note={note} className='mt-10' />
  </section>
)

export default CodeExportPanel
