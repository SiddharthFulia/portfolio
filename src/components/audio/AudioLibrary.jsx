// Every sound made here. Nothing is loaded until it is played.
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Dropdown, Modal } from 'antd'
import { CheckOutlined, CustomerServiceOutlined, DeleteOutlined, DownloadOutlined, FileTextOutlined, MoreOutlined } from '@ant-design/icons'
import { audioBulkAction, listAudioJobs } from '../../api/ai'
import { STEMS, kindOf } from '../../data/audioStudio'
import { useVault } from '../../contexts/VaultContext'
import useQueryState from '../../hooks/useQueryState'
import { bulk } from '../../lib/bulk'
import { notice } from '../../lib/notice'
import { saveFile } from '../../lib/saveFile'
import EmptyState from '../redesign/studio/EmptyState'
import CategoryRail from '../redesign/ui/CategoryRail'
import Player from '../studio/Player'
import { AutoLoad, Bone, Button, useAutoLoad } from '../ui'
import { unparsed } from '../../lib/plainError'

const STATES = [
  { key: 'completed', label: 'Finished' },
  { key: 'processing', label: 'Running', hue: 'var(--cat-eng)' },
  { key: 'queued', label: 'Waiting' },
  { key: 'failed', label: 'Failed', hue: 'var(--rose)' },
  { key: 'all', label: 'All' },
]
const EMPTY = {
  processing: ['Nothing is running', 'A sound that is being made shows up here.'],
  queued: ['Nothing is waiting', 'Jobs stand here while the machine is busy or off.'],
  failed: ['Nothing failed', 'A job that goes wrong lands here with its reason.'],
}

// Keep the real extension (Cloudinary URLs carry it) when saving a clip.
export const saveAudio = (url, name) => saveFile(url, `${name}.${url.split('?')[0].match(/\.(\w{2,4})$/)?.[1] || 'wav'}`)

// The list sends the tracks of a song as text, a single job sends them parsed.
export const stemsOf = (job) => {
  if (typeof job?.stems !== 'string') return job?.stems || null
  try { return JSON.parse(job.stems) } catch { return null }
}

export default function AudioLibrary({ refreshKey }) {
  const [filter, setFilter] = useQueryState('slFilter', 'completed')
  // Without the Vault the list is what this browser made, and only the Vault deletes.
  const { isUnlocked } = useVault()
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [busy, setBusy] = useState(false)
  // Not Modal.confirm: this one stays in the page and follows a change of theme while open.
  const [dialog, dialogs] = Modal.useModal()

  useEffect(() => { setSelected(new Set()) }, [filter, refreshKey])
  useEffect(() => { if (!selecting) setSelected(new Set()) }, [selecting])
  useEffect(() => { if (!isUnlocked) setSelecting(false) }, [isUnlocked])

  const feed = useAutoLoad({
    key: `${filter}|${isUnlocked}`, id: (it) => it.jobId, size: 24, again: refreshKey, remember: 'audio library',
    load: async ({ page, limit }) => {
      const { data, error } = await listAudioJobs({ status: filter, page, limit })
      return data ? { items: data.items || [], total: data.total } : { error: error || 'No answer' }
    },
  })
  const { items } = feed

  const toggle = (id) => setSelected((was) => {
    const next = new Set(was)
    if (!next.delete(id)) next.add(id)
    return next
  })

  const askDelete = (ids, what) => dialog.confirm({
    title: ids.length === 1 ? 'Delete this sound?' : `Delete ${ids.length} sounds?`,
    content: <p className="line-clamp-3 text-sm text-ink-2">{what || 'There is no way back.'}</p>,
    okText: 'Delete', okButtonProps: { danger: true }, cancelText: 'Keep', centered: true,
    onOk: async () => {
      setBusy(true)
      const { error, done } = await bulk(audioBulkAction, 'delete', ids)
      setBusy(false)
      feed.remove(done)
      if (error) { notice.error(`Delete failed: ${error}`); return }
      notice.success(ids.length === 1 ? 'Deleted' : `Deleted ${ids.length}`)
      setSelecting(false)
    },
  })

  return (
    <section className="mt-16 space-y-6 sm:mt-24" aria-labelledby="audio-library">
      {dialogs}
      <div className="space-y-4">
        <h2 id="audio-library" className="!text-h2">Made here before</h2>
        <div className="flex items-center justify-between gap-2">
          <CategoryRail small label="Which sounds" options={STATES} value={filter} onChange={setFilter} />
          {isUnlocked && <Button className="min-h-[44px] shrink-0 !px-4" aria-pressed={selecting} onClick={() => setSelecting((s) => !s)}>{selecting ? 'Done' : 'Select'}</Button>}
        </div>
        {selecting && (
          <div className="mo-rise flex flex-wrap items-center justify-end gap-1">
            <Button variant="subtle" className="st-link" onClick={() => setSelected(new Set(items.map((it) => it.jobId)))}>Select all</Button>
            <Button variant="subtle" className="st-link" disabled={!selected.size} onClick={() => setSelected(new Set())}>Select none</Button>
            <Button variant="danger" className="min-h-[44px]" icon={<DeleteOutlined />} loading={busy} disabled={!selected.size} onClick={() => askDelete([...selected])}>
              Delete{selected.size ? ` ${selected.size}` : ''}
            </Button>
          </div>
        )}
      </div>

      <AutoLoad
        feed={feed} how="row" layout="masonry" unit={['sound', 'sounds']} className="gap-3 [--cols:1] sm:gap-4 md:[--cols:2]"
        skeleton={<Bone className="!h-[132px] w-full !rounded-[22px]" />}
        empty={
          <EmptyState icon={<CustomerServiceOutlined />}
            title={EMPTY[filter]?.[0] || 'No sounds yet'}
            hint={EMPTY[filter]?.[1] || (isUnlocked ? 'What is made here is kept here when it is done.' : 'Describe one above. What this browser makes is kept here when it is done.')} />
        }>
        {items.map((it) => (
          <Clip key={it.jobId} job={it} selecting={selecting} checked={selected.has(it.jobId)}
            onToggle={() => toggle(it.jobId)} onDelete={isUnlocked ? () => askDelete([it.jobId], it.prompt?.slice(0, 200)) : undefined} />
        ))}
      </AutoLoad>
    </section>
  )
}

function Clip({ job, selecting, checked, onToggle, onDelete }) {
  const navigate = useNavigate()
  const kind = kindOf(job.kind)
  const stems = stemsOf(job)
  const page = `/ai/audio/${encodeURIComponent(job.jobId)}`
  const live = job.status === 'processing' || job.status === 'queued'
  const what = [
    job.kind === kind.value ? kind.label : 'Sound',
    job.kind !== 'separate' && job.kind !== 'stt' && job.duration ? `${job.duration} s` : null,
    job.createdAt ? new Date(job.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : null,
  ].filter(Boolean).join(', ')

  const menu = {
    items: [
      { key: 'open', icon: <FileTextOutlined />, label: live ? 'Watch it work' : 'Open its page' },
      job.outputUrl && { key: 'save', icon: <DownloadOutlined />, label: 'Download' },
      onDelete && { key: 'delete', icon: <DeleteOutlined />, label: 'Delete', danger: true },
    ].filter(Boolean),
    onClick: ({ key }) => ({ open: () => navigate(page), save: () => saveAudio(job.outputUrl, job.jobId), delete: onDelete })[key](),
  }

  return (
    <article className={`st-clip ${checked ? 'is-checked' : ''}`}>
      <div className="mb-3 flex min-h-[44px] items-center gap-3">
        <div className="min-w-0 flex-1">
          {job.prompt && job.kind !== 'stt'
            ? <p className="line-clamp-2 text-[15px] font-medium leading-snug text-ink-1" title={job.prompt}>{job.prompt}</p>
            : <p className="text-[15px] font-medium text-ink-1">{kind.label}</p>}
        </div>
        {selecting
          ? <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-line-strong text-sm data-[on]:border-accent data-[on]:bg-accent data-[on]:text-accent-ink" data-on={checked || undefined}>{checked && <CheckOutlined className="mo-pop" />}</span>
          : <Dropdown menu={menu} trigger={['click']} placement="bottomRight"><Button variant="subtle" className="st-tool -mr-2 !text-xl" icon={<MoreOutlined />} aria-label="More for this sound" /></Dropdown>}
      </div>

      {job.kind === 'separate' && stems ? (
        <div className="space-y-1.5">
          {STEMS.map((s) => stems[s.key] && (
            <div key={s.key} className="st-lane" style={{ '--hue': s.hue }}><b>{s.label}</b><Player lazy src={stems[s.key]} label={s.label} /></div>
          ))}
          {stems.lyrics && <p className="line-clamp-2 pt-2 font-serif text-[17px] italic leading-snug text-ink-2" title={stems.lyrics}>{stems.lyrics}</p>}
        </div>
      ) : job.kind === 'stt' && job.transcript ? (
        <p className="line-clamp-4 font-serif text-[19px] italic leading-snug text-ink-1" title={job.transcript}>{job.transcript}</p>
      ) : job.outputUrl ? (
        <Player lazy src={job.outputUrl} seconds={job.duration || undefined} label={job.prompt?.slice(0, 60) || kind.label} />
      ) : live ? (
        <Link to={page} className="flex min-h-[48px] items-center gap-3 font-semibold text-accent">
          <span aria-hidden className={`h-2.5 w-2.5 rounded-full bg-accent ${job.status === 'processing' ? 'motion-safe:animate-pulse' : 'opacity-40'}`} />
          {job.status === 'processing' ? 'Being made, watch it' : 'In line'}
        </Link>
      ) : job.status === 'failed' ? (
        <p className="line-clamp-3 text-sm leading-relaxed st-bad" title={unparsed(job.error)}>{unparsed(job.error) || 'It failed without a reason.'}</p>
      ) : <Link to={page} className="inline-flex min-h-[44px] items-center font-semibold text-accent">Open its page</Link>}

      <p className="st-note mt-3">{what}</p>
      {selecting && (
        <Button variant="subtle" role="checkbox" aria-checked={checked} aria-label={`${kind.label}: ${job.prompt?.slice(0, 80) || job.jobId}`}
          className="!absolute inset-0 !h-full w-full !rounded-[22px] !bg-transparent" onClick={onToggle} />
      )}
    </article>
  )
}
