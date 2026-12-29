// The whole log of an image job.
import { useEffect, useRef } from 'react'
import { Modal } from 'antd'
import { CloseOutlined } from '@ant-design/icons'
import { Button } from '../ui'

// The worker starts its lines with a sign for what kind of line it is.
export const logTone = (text = '') => {
  if (/^✗/.test(text)) return 'text-rose-brand'
  if (/^(🖼|✓)/u.test(text)) return 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'
  if (/^(⚡|→|↑)/u.test(text)) return 'text-accent'
  return 'text-ink-2'
}
export const logText = (text = '') => text.replace(/^[\p{Extended_Pictographic}\uFE0F✓✗\s]+/u, '')

const clock = (ts) => (ts ? new Date(ts).toLocaleTimeString('en-GB') : '')

export default function ImageLog({ open, onClose, job }) {
  const list = useRef(null)
  const logs = Array.isArray(job?.logs) ? job.logs : []
  useEffect(() => {
    if (open && list.current) list.current.scrollTop = list.current.scrollHeight
  }, [open, logs.length])

  return (
    <Modal open={open} onCancel={onClose} footer={null} closable={false} centered width={720}
      styles={{ container: { padding: 0, borderRadius: 24, overflow: 'hidden' }, body: { padding: 0 }, mask: { backdropFilter: 'blur(6px)' } }}>
      <div className="studio st-dialog">
        <header className="flex items-start gap-3 p-5 pb-4 sm:px-7 sm:pt-7">
          <div className="min-w-0 flex-1">
            <h2>What the machine did</h2>
            {job?.imageId && <p className="st-note mt-1 break-all">Job {job.imageId}</p>}
          </div>
          <Button variant="subtle" className="st-tool -mr-2 -mt-2" icon={<CloseOutlined />} aria-label="Close" onClick={onClose} />
        </header>
        <div ref={list} data-lenis-prevent className="max-h-[65dvh] overflow-y-auto border-t border-line p-5 sm:px-7">
          {logs.length ? (
            <ul className="space-y-2.5">
              {logs.map((entry, i) => (
                <li key={`${entry?.ts || i}-${i}`} className="flex items-baseline gap-4 text-sm leading-relaxed">
                  <time className="shrink-0 tabular-nums text-ink-3">{clock(entry?.ts)}</time>
                  <span className={`min-w-0 break-words ${logTone(entry?.msg)}`}>{logText(entry?.msg)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="py-12 text-center text-sm text-ink-2">Nothing yet. The first line comes when the job starts.</p>}
        </div>
      </div>
    </Modal>
  )
}
