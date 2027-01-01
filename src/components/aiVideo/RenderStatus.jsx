// A render that is being made: its frame in the monitor with the progress on
// it, and below what the worker says, as a plan or as plain lines.
import { useEffect, useRef, useState } from 'react'
import { Modal } from 'antd'
import { CaretRightOutlined, ExpandAltOutlined, PauseOutlined } from '@ant-design/icons'
import { ThinkingOrb } from 'thinking-orbs'
import { Button, WorkerWait } from '../ui'
import OrderLog from '../order/OrderLog'
import { Fill, Roll } from '../redesign/motion'
import JobLogsAgentPlan from '../JobLogsAgentPlan'
import Monitor from './Monitor'
import { Choice } from './fields'
import { TOUCH } from './touch'
import { logTone, plainLog } from './logText'
import '../../styles/video-studio.css'

const STATUS_COPY = {
  zsky_running: { label: 'Rendering in the cloud', hint: 'This takes 60 to 90 seconds.' },
  local_queued: { label: 'In the queue', hint: 'Waiting for my PC to pick it up.' },
  queued:       { label: 'In the queue', hint: 'Waiting for the GPU to pick it up.' },
  processing:   { label: 'Rendering', hint: 'It is on the GPU now.' },
  completed:    { label: 'Done', hint: '' },
  failed:       { label: 'Failed', hint: '' },
}

// Tick every second so countdown / elapsed display updates smoothly
const useTick = (active) => {
  const [, set] = useState(0)
  useEffect(() => {
    if (!active) return undefined
    const id = setInterval(() => set(n => n + 1), 1000)
    return () => clearInterval(id)
  }, [active])
}

const fmtSec = (s) => {
  if (!Number.isFinite(s) || s < 0) s = 0
  const m = Math.floor(s / 60)
  const r = Math.floor(s % 60)
  return m > 0 ? `${m} min ${r} s` : `${r} s`
}

const fmtTs = (ts) => {
  if (!ts) return ''
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export default function RenderStatus({ jobId, status, job, worker, aspect, paused = false, onTogglePause }) {
  const [logsOpen, setLogsOpen] = useState(false)
  // 'plan' is the tree the other studios use too, 'flat' the raw lines.
  const [logsView, setLogsView] = useState('plan')
  const modalScrollRef = useRef(null)
  useEffect(() => {
    if (logsOpen && modalScrollRef.current) {
      modalScrollRef.current.scrollTop = modalScrollRef.current.scrollHeight
    }
  }, [logsOpen, job?.logs?.length])

  const allLogs = Array.isArray(job?.logs) ? job.logs : []
  const copy = STATUS_COPY[status] || STATUS_COPY.queued
  const waiting = status === 'queued' || status === 'local_queued'

  useTick(true)

  // Progress: startedAt and estimatedSeconds come from the worker
  const startedAt = job?.startedAt ? new Date(job.startedAt).getTime() : null
  const estTotal = Number(job?.estimatedSeconds) || null
  const elapsed = startedAt ? Math.max(0, (Date.now() - startedAt) / 1000) : 0
  const remaining = estTotal ? Math.max(0, estTotal - elapsed) : null
  const pct = (estTotal && elapsed > 0)
    ? Math.min(99, Math.round((elapsed / estTotal) * 100))
    : null

  const pauseButton = onTogglePause && (
    <Button size="large" variant="subtle" onClick={onTogglePause} icon={paused ? <CaretRightOutlined /> : <PauseOutlined />}>
      {paused ? 'Resume' : 'Pause'}
    </Button>
  )

  return (
    <div className="space-y-4">
      <Monitor aspect={aspect || job?.aspectRatio}
        left={copy.label}
        right={pct != null ? `${fmtSec(remaining)} left` : estTotal ? `about ${fmtSec(estTotal)}` : ''}>
        {/* the frame is exposed strip by strip as the render moves on */}
        {pct != null && <div aria-hidden className="mo-frames absolute inset-0 opacity-[0.16]"><Fill pct={pct} className="bg-accent" /></div>}
        <div className="mon-over text-center">
          <div className="w-full max-w-[17rem] space-y-4">
            {worker && waiting ? (
              <WorkerWait source={worker} />
            ) : (
              <>
                <div className="flex justify-center">
                  <ThinkingOrb state={waiting ? 'weaving' : 'shaping'} size={64} theme="dark" aria-label={copy.label} />
                </div>
                {pct != null && <p className="text-5xl font-semibold tabular-nums tracking-tight"><Roll quiet value={pct} />%</p>}
              </>
            )}
            <p className="text-[15px] leading-snug">{plainLog(job?.progressMessage) || copy.hint}</p>
            {pct != null && (
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15"><Fill pct={pct} className="bg-accent" /></div>
            )}
          </div>
        </div>
      </Monitor>

      {worker && <OrderLog queue="video" job={jobId} state={status} />}

      {(allLogs.length > 0 || onTogglePause) && (
        <section aria-label="What the worker says" className="vs-panel overflow-hidden">
          {onTogglePause && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-3">
              <Choice label="Worker messages" value={logsView} onChange={setLogsView} options={[{ key: 'plan', label: 'Plan' }, { key: 'flat', label: 'Lines' }]} />
              <div className="flex items-center gap-1">
                {pauseButton}
                {allLogs.length > 0 && logsView === 'flat' && (
                  <Button size="large" variant="subtle" onClick={() => setLogsOpen(true)} icon={<ExpandAltOutlined />}>Expand</Button>
                )}
              </div>
            </div>
          )}
          <div className="p-3">
            {logsView === 'plan' && jobId && (
              // col-reverse: it opens at the newest step and stays there
              <div className="flex max-h-96 flex-col-reverse overflow-y-auto [&>*]:shrink-0" data-lenis-prevent role="region" aria-label="Render plan" tabIndex={0}>
                <JobLogsAgentPlan
                  lane="video"
                  jobId={jobId}
                  status={status}
                  progressMessage={job?.progressMessage}
                  error={job?.error}
                />
              </div>
            )}
            {logsView === 'flat' && (
              <div className="flex max-h-80 flex-col-reverse overflow-y-auto" data-lenis-prevent role="region" aria-label="Worker messages" tabIndex={0}>
                {allLogs.length ? (
                  <ul className="space-y-1.5">
                    {allLogs.map((entry, i) => (
                      <li key={`${entry?.ts || i}-${i}`} className={`text-[13px] leading-relaxed break-words ${logTone(entry?.msg || '')}`}>
                        {plainLog(entry?.msg)}
                      </li>
                    ))}
                  </ul>
                ) : <p className="py-6 text-center text-sm text-ink-2">Nothing yet. Lines appear when the render starts.</p>}
              </div>
            )}
          </div>
        </section>
      )}

      {/* The whole history with times; stays at the newest line while it is open. */}
      <Modal open={logsOpen} onCancel={() => setLogsOpen(false)} footer={null} width={760} centered title="Everything the worker said" className={TOUCH}>
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-sm text-ink-2">{allLogs.length} {allLogs.length === 1 ? 'line' : 'lines'}{paused ? ', paused' : ''}</span>
          {pauseButton}
        </div>
        <div ref={modalScrollRef} className="max-h-[62vh] overflow-y-auto rounded-2xl bg-surface-2 p-4" data-lenis-prevent>
          <ul className="space-y-1.5">
            {allLogs.map((entry, i) => (
              <li key={`${entry?.ts || i}-${i}`} className="flex items-start gap-4">
                <span className="shrink-0 select-none pt-px text-[13px] tabular-nums text-ink-2">{fmtTs(entry?.ts)}</span>
                <span className={`text-[13px] leading-relaxed break-words ${logTone(entry?.msg || '')}`}>{plainLog(entry?.msg)}</span>
              </li>
            ))}
          </ul>
        </div>
      </Modal>
    </div>
  )
}
