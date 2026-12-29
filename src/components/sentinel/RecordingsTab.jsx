// Past sessions as a card grid — click through to /ai/vision/sentinel/r/:id for
// the synced replay (B4's page). Every card gets a Delete per the
// contract's "every session/recording has Delete" rule.

import { Link } from 'react-router-dom'
import { Modal } from 'antd'
import {
  PlayCircleOutlined, DeleteOutlined, TeamOutlined, FireOutlined,
  ClockCircleOutlined, VideoCameraOutlined, ReloadOutlined,
} from '@ant-design/icons'
import { AutoLoad, Bone, Button, useAutoLoad } from '../ui'
import { notice } from '../../lib/notice'
import { listRecordings, deleteRecording } from './api'
import { fmtDuration } from './constants'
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

export default function RecordingsTab() {
  // The server sends no total: a part that is not full is the last one.
  const feed = useAutoLoad({
    key: 'recordings', size: PAGE, remember: 'recordings',
    load: async ({ page, limit }) => {
      const items = await listRecordings(limit, (page - 1) * PAGE)
      return { items, done: items.length < limit }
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
        <div className='flex items-center justify-between gap-2'>
          <p className='text-[10px] uppercase tracking-wider text-ink-3 font-mono'><Roll quiet value={items.length} />{feed.status === 'done' ? '' : '+'} recording{items.length === 1 ? '' : 's'}</p>
          <Button icon={<ReloadOutlined />} onClick={() => feed.refresh()} className='min-h-[44px]'>Refresh</Button>
        </div>
      )}

      <AutoLoad
        feed={feed} unit={['recording', 'recordings']} first={6} className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
        skeleton={<div className='space-y-3 p-4'><Bone className='h-3.5 w-1/2' /><Bone className='h-2.5 w-1/3' /><Bone className='h-3 w-2/5' /><Bone className='h-11 w-full' /></div>}
        empty={
          <div className='glass-surface rounded-card py-14 px-6 text-center'>
            <VideoCameraOutlined aria-hidden className='text-3xl text-ink-3 mb-2' />
            <p className='text-sm text-ink-2'>No recordings yet.</p>
            <p className='text-xs text-ink-3 mt-1'>Process an upload or run a live session — every run lands here, replayable.</p>
          </div>
        }
      >
        {items.map(rec => (
          <div key={rec.id} className='glass-surface rounded-card p-4 flex flex-col gap-3'>
            <div className='flex items-start justify-between gap-2'>
              <div className='min-w-0'>
                <p className='text-sm font-semibold text-ink-1'>{fmtDate(rec.created_at)}</p>
                <p className='text-[10px] font-mono text-ink-3 mt-0.5 uppercase tracking-wider'>
                  {rec.mode || 'session'} · {rec.preset || '—'}
                </p>
              </div>
              {(rec.alert_count ?? 0) > 0 && (
                <span className='shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-red-500/40 bg-red-500/10 text-[10px] font-bold text-red-500'>
                  <FireOutlined aria-hidden /> {rec.alert_count}
                </span>
              )}
            </div>

            <div className='flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-ink-2 tabular-nums'>
              <span className='inline-flex items-center gap-1'>
                <ClockCircleOutlined aria-hidden className='text-ink-3' /> {fmtDuration(rec.duration_s)}
              </span>
              <span className='inline-flex items-center gap-1'>
                <TeamOutlined aria-hidden className='text-ink-3' /> peak {rec.peak_people ?? 0}
              </span>
            </div>

            <div className='mt-auto flex items-center gap-2'>
              <Link to={`/ai/vision/sentinel/r/${rec.id}`} className='flex-1'>
                <Button variant='primary' block icon={<PlayCircleOutlined />} className='min-h-[44px]'>
                  Replay
                </Button>
              </Link>
              <Button
                variant='danger'
                aria-label='Delete recording'
                icon={<DeleteOutlined />}
                onClick={() => requestDelete(rec)}
                className='min-h-[44px] min-w-[44px]'
              />
            </div>
          </div>
        ))}
      </AutoLoad>
    </div>
  )
}
