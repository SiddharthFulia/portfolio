// Past sessions as a card grid: a click leads to /ai/vision/sentinel/r/:id, where one
// plays again. The server lists what this browser made, and everything with the Vault
// open, so whatever stands here can be deleted from here.

import { Link } from 'react-router-dom'
import { Modal } from 'antd'
import { DeleteOutlined, FireOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons'
import { AutoLoad, Bone, Button, NearVideo, useAutoLoad } from '../ui'
import { notice } from '../../lib/notice'
import { listRecordings, deleteRecording } from './api'
import { fmtDuration, PRESETS } from './constants'
import { useVault } from '../../contexts/VaultContext'
import { Roll } from '../redesign/motion'

const fmtDate = (iso) => {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  } catch { return String(iso) }
}

const PAGE = 24
const WHOSE = { mine: ' made in this browser', all: ' of all visitors' }
const MODE = { upload: 'Uploaded video', live: 'Live camera' }

// The recording itself is its picture: it plays while the mouse is on the card.
const run = (e) => { const v = e.currentTarget.querySelector('video'); v?.play().catch(() => {}) }
const rest = (e) => { const v = e.currentTarget.querySelector('video'); if (v) { v.pause(); v.currentTime = 0 } }

export default function RecordingsTab() {
  const { isUnlocked } = useVault()
  // The server sends no total: a part that is not full is the last one.
  const feed = useAutoLoad({
    key: isUnlocked ? 'all' : 'mine', size: PAGE, remember: 'recordings',
    load: async ({ page, limit }) => {
      const { items, scope } = await listRecordings(limit, (page - 1) * PAGE)
      return { items, done: items.length < limit, meta: scope }
    },
  })
  const { items } = feed

  const requestDelete = (rec) => {
    Modal.confirm({
      title: 'Delete this recording?',
      content: 'Raw video, annotated video and the event log are all removed. Can\'t be undone.',
      okText: 'Delete',
      okType: 'danger',
      okButtonProps: { danger: true },
      cancelText: 'Back',
      autoFocusButton: 'cancel',
      centered: true,
      onOk: async () => {
        try {
          await deleteRecording(rec.id)
          feed.remove(rec.id)
        } catch (e) {
          notice.error(e.message || 'Delete failed')
        }
      },
    })
  }

  return (
    <div className='space-y-4'>
      {items.length > 0 && (
        <div className='flex items-center justify-between gap-3'>
          <p className='text-[16px] text-ink-2'><Roll quiet value={items.length} />{feed.status === 'done' ? '' : '+'} recording{items.length === 1 ? '' : 's'}{WHOSE[feed.meta]}, newest first</p>
          <Button icon={<ReloadOutlined />} onClick={() => feed.refresh()}>Refresh</Button>
        </div>
      )}

      <AutoLoad
        feed={feed} unit={['recording', 'recordings']} first={6} className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5'
        skeleton={<div className='sight-card overflow-hidden'><Bone className='aspect-video w-full !rounded-none' /><div className='space-y-3 p-5'><Bone className='h-4 w-1/2' /><Bone className='h-3.5 w-3/4' /></div></div>}
        empty={
          <div className='sight-card grid items-center overflow-hidden md:grid-cols-2'>
            <img src='/samples/factory.webp' alt='A factory gate in Lyon, filmed in 1895' className='h-full max-h-[380px] w-full object-cover' />
            <div className='p-6 sm:p-10'>
              <h2 className='text-[clamp(1.6rem,2.6vw,2.1rem)] font-extrabold leading-tight tracking-tight'>Nothing recorded yet</h2>
              <p className='mt-3 text-[16px] leading-relaxed text-ink-2'>Each video you upload ends up here with its boxes, its curve and its alerts, ready to play again.{!isUnlocked && ' The list is only for this browser; whoever has the link of a recording can watch it.'}</p>
              <Link to='/ai/vision/sentinel' tabIndex={-1} className='mt-6 inline-block'><Button variant='primary' size='large' icon={<UploadOutlined />}>Upload the first one</Button></Link>
            </div>
          </div>
        }
      >
        {items.map(rec => {
          const src = rec.annotated_url || rec.raw_url
          const alerts = rec.alert_count ?? 0
          return (
            <article key={rec.id} className='sight-card film-card' onPointerEnter={run} onPointerLeave={rest}>
              <Link to={`/ai/vision/sentinel/r/${rec.id}`} aria-label={`Replay the recording of ${fmtDate(rec.created_at)}`}>
                <span className='film-shot' data-theme='dark'>
                  {src && <NearVideo src={src} muted playsInline loop preload='metadata' tabIndex={-1} aria-hidden />}
                  <b>{fmtDuration(rec.duration_s)}</b>
                </span>
                <span className='block px-5 pt-4'>
                  <strong className='block text-[18px] font-bold tracking-tight'>{fmtDate(rec.created_at)}</strong>
                  <span className='mt-1 block text-[15px] text-ink-2'>{MODE[rec.mode] || 'Session'}{rec.preset && `, ${PRESETS.find((p) => p.id === rec.preset)?.label || rec.preset}`}</span>
                </span>
              </Link>
              <div className='flex items-center gap-4 py-3 pl-5 pr-3 text-[15px]'>
                <span className='text-ink-2'><b className='font-semibold tabular-nums text-ink-1'>{rec.peak_people ?? 0}</b> people at most</span>
                {alerts > 0 && <span className='inline-flex items-center gap-1.5 font-semibold text-ink-1'><FireOutlined aria-hidden className='text-red-500' />{alerts} {alerts === 1 ? 'alert' : 'alerts'}</span>}
                <Button variant='subtle' aria-label='Delete recording' icon={<DeleteOutlined />} onClick={() => requestDelete(rec)} className='!ml-auto !h-11 !w-11 !rounded-full' />
              </div>
            </article>
          )
        })}
      </AutoLoad>
    </div>
  )
}
