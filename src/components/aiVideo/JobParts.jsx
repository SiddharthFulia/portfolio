// The parts of a job's own page, the same for every studio: the stage while it
// is being made, the finished film, and what the worker wrote down.
import { useState } from 'react'
import { Modal } from 'antd'
import { DownloadOutlined, ExpandAltOutlined, LinkOutlined } from '@ant-design/icons'
import { Button, WorkerWait } from '../ui'
import { Fill, Result, Roll } from '../redesign/motion'
import { notice } from '../../lib/notice'
import { logTone, plainLog } from './logText'
import saveVideo from './saveVideo'
import '../../styles/video-studio.css'

export const fmtSec = (s) => {
  if (!Number.isFinite(s) || s < 0) s = 0
  const m = Math.floor(s / 60)
  const r = Math.floor(s % 60)
  return m > 0 ? `${m} min ${r} s` : `${r} s`
}

/** The empty screen that fills up while the job runs. `film`: strip by strip, like frames. */
export function JobStage({ film = false, pct = null, elapsed = 0, remaining = null, message = '', worker = null, working = false, sign = '', children }) {
  return (
    <section data-theme="dark" className="job-stage">
      {pct != null && <div aria-hidden className={`absolute inset-0 opacity-[0.14] ${film ? 'mo-frames' : ''}`}><Fill pct={pct} className="bg-accent" /></div>}
      <div className="relative mx-auto w-full max-w-lg space-y-5 text-center text-ink-1">
        {worker
          ? <WorkerWait size="lg" source={worker} working={working} sign={sign} />
          : children}
        {pct != null && (
          <div>
            <p className="text-6xl font-semibold tabular-nums tracking-tight"><Roll quiet value={pct} />%</p>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/15"><Fill pct={pct} className="bg-accent" /></div>
            <p className="mt-3 flex justify-between text-sm tabular-nums">
              <span>{fmtSec(elapsed)} gone</span>
              {remaining != null && <span>{remaining < 2 ? 'almost done' : `about ${fmtSec(remaining)} left`}</span>}
            </p>
          </div>
        )}
        {message && <p className="text-[15px] leading-relaxed break-words">{plainLog(message)}</p>}
      </div>
    </section>
  )
}

/** The same screen after a job that failed: the strip stops where the job did. */
export function JobStop({ film = false, pct = null, after = null, reason, children }) {
  return (
    <section data-theme="dark" role="alert" className="job-stage job-stop">
      {pct != null && <div aria-hidden className={`absolute inset-0 opacity-25 ${film ? 'mo-frames' : ''}`}><Fill pct={pct} className="bg-accent-rose" /></div>}
      <div className="relative mx-auto w-full max-w-2xl text-center text-ink-1">
        {after != null && <p className="mb-3 text-[15px] tabular-nums">Stopped after {fmtSec(after)}</p>}
        <p className={`text-balance font-semibold leading-snug break-words ${reason.length > 140 ? 'text-lg' : 'text-2xl sm:text-3xl'}`}>{reason}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">{children}</div>
      </div>
    </section>
  )
}

/** facts: [[name, value]]; empty values are left out. */
export function Facts({ facts }) {
  const shown = facts.filter(([, value]) => value)
  if (!shown.length) return null
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4">
      {shown.map(([name, value]) => (
        <div key={name}>
          <dt className="text-sm text-ink-2">{name}</dt>
          <dd className="mt-0.5 text-base font-semibold text-ink-1">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Film({ url, name, facts = [], caption, loop = true, autoPlay = false, children }) {
  return (
    <div>
      <Result on={url} how="letterbox">
        <div data-theme="dark" className="job-film">
          <video src={url} controls playsInline loop={loop} autoPlay={autoPlay} muted={autoPlay || undefined} preload="metadata" />
        </div>
      </Result>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-10 gap-y-5">
        <Facts facts={facts} />
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="large" icon={<DownloadOutlined />}
            onClick={() => saveVideo(url, name).catch((e) => notice.error(e.message))}>Save MP4</Button>
          {children}
          <Button size="large" href={url} target="_blank" rel="noreferrer" icon={<LinkOutlined />}>Open file</Button>
        </div>
      </div>
      {caption && <p className="mt-6 max-w-[62ch] whitespace-pre-line border-l-2 border-accent pl-4 text-[15px] leading-relaxed text-ink-1">{caption}</p>}
    </div>
  )
}

const textOf = (line) => (typeof line === 'string' ? line : line?.msg ?? line?.message ?? '')
const timeOf = (line) => (line?.ts ? new Date(line.ts).toLocaleTimeString('en-GB') : '')

function Lines({ logs, className = '' }) {
  return (
    <ul className={`space-y-1.5 ${className}`}>
      {logs.map((line, i) => {
        const text = textOf(line)
        return (
          <li key={`${line?.ts || i}-${i}`} className="flex items-start gap-4 text-[13px] leading-relaxed">
            <span className="hidden shrink-0 select-none tabular-nums text-ink-2 sm:block">{timeOf(line)}</span>
            {line?.shotIndex != null && <span className="w-14 shrink-0 font-semibold text-ink-1">{line.shotIndex < 0 ? 'Joining' : `Shot ${line.shotIndex + 1}`}</span>}
            <span className={`min-w-0 break-words ${/error|failed|exception/i.test(text) ? 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]' : logTone(text)}`}>{plainLog(text)}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** The worker's lines, the newest 30 here and all of them in a dialog. */
export function JobLog({ logs, live = false, paused = false, empty = 'Nothing yet. Lines appear when the job starts.', children }) {
  const [open, setOpen] = useState(false)
  return (
    <section aria-label="What the worker did" className="vs-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 pl-5 sm:pl-6">
        <h2 className="flex items-center gap-2.5 text-base font-semibold text-ink-1">
          <span aria-hidden className={`h-2 w-2 rounded-full ${!live ? 'bg-ink-3' : paused ? 'bg-accent' : 'bg-accent-emerald motion-safe:animate-pulse'}`} />
          What the worker did
          <span className="font-normal tabular-nums text-ink-2">{paused ? 'paused' : <Roll quiet value={logs.length} />}</span>
        </h2>
        <div className="flex flex-wrap items-center gap-1 max-sm:-ml-3">
          {children}
          {logs.length > 0 && <Button size="large" variant="subtle" icon={<ExpandAltOutlined />} onClick={() => setOpen(true)}>Large</Button>}
        </div>
      </div>
      {/* a terminal: dark in both themes, so its colours keep their contrast */}
      {/* col-reverse: it opens at the newest line and stays there */}
      <div data-theme="dark" className="flex max-h-80 flex-col-reverse overflow-y-auto bg-[#0c0c11] p-5 sm:px-6" data-lenis-prevent
        role="region" aria-label="Log" tabIndex={0}>
        {logs.length ? <Lines logs={logs} /> : <p className="py-6 text-center text-sm text-ink-2">{empty}</p>}
      </div>
      <Modal open={open} onCancel={() => setOpen(false)} footer={null} width={800} centered title="Everything the worker wrote">
        <div data-theme="dark" className="max-h-[65vh] overflow-y-auto rounded-2xl bg-[#0c0c11] p-5" data-lenis-prevent><Lines logs={logs} /></div>
      </Modal>
    </section>
  )
}
