// Past sessions as a card grid — click through to /sentinel/r/:id for
// the synced replay (B4's page). Every card gets a Delete per the
// contract's "every session/recording has Delete" rule.

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Modal } from 'antd'
import {
  PlayCircleOutlined, DeleteOutlined, TeamOutlined, FireOutlined,
  ClockCircleOutlined, VideoCameraOutlined, ReloadOutlined,
} from '@ant-design/icons'
import Button from '../ui/Button'
import LuxeLoader from '../loaders/LuxeLoader'
import { notice } from '../../lib/notice'
import { listRecordings, deleteRecording } from './api'
import { fmtDuration } from './constants'

const fmtDate = (iso) => {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    })
  } catch { return String(iso) }
}

export default function RecordingsTab() {
  const [items, setItems] = useState(null)

  const load = async () => {
    try {
      setItems(await listRecordings())
    } catch (e) {
      setItems([])
      notice.error(e.message || 'Could not load recordings')
    }
  }

  useEffect(() => { load() }, [])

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
          load()
        } catch (e) {
          notice.error(e.message || 'Delete failed')
        }
      },
    })
  }

  if (items === null) {
    return (
      <div className='py-16 flex justify-center'>
        <LuxeLoader variant='orbital' size='lg' label='Loading recordings…' />
      </div>
    )
  }

  if (!items.length) {
    return (
      <div className='glass-surface rounded-card py-14 px-6 text-center'>
        <VideoCameraOutlined aria-hidden className='text-3xl text-ink-3 mb-2' />
        <p className='text-sm text-ink-2'>No recordings yet.</p>
        <p className='text-xs text-ink-3 mt-1'>Process an upload or run a live session — every run lands here, replayable.</p>
      </div>
    )
  }

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between gap-2'>
        <p className='text-[10px] uppercase tracking-wider text-ink-3 font-mono'>{items.length} recording{items.length === 1 ? '' : 's'}</p>
        <Button size='small' icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
      </div>

      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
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
                <span className='shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-red-500/40 bg-red-500/10 text-[10px] font-bold text-red-400'>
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
              <Link to={`/sentinel/r/${rec.id}`} className='flex-1'>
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
      </div>
    </div>
  )
}
