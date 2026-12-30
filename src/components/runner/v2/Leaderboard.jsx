// Leaderboard — top scores filtered by difficulty.
// Backed by the existing /api/games/scores endpoint.

import { useEffect, useState } from 'react'
import { Table, Spin } from 'antd'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../../ui'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { getGameLeaderboard } from '../../../api/ai'

const fmtRelative = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  const diff = Date.now() - d.getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const days = Math.floor(h / 24)
  if (days < 30) return `${days}d ago`
  return d.toLocaleDateString()
}

const DIFF_TONE = {
  easy:    'border-emerald-500/40 bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]',
  medium:  'border-amber-500/40   bg-amber-500/10   text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]',
  hard:    'border-rose-500/40    bg-rose-500/10    text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]',
  classic: 'border-fuchsia-500/40 bg-fuchsia-500/10 text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]',
}

export default function Leaderboard({ onBack }) {
  const [filter, setFilter]   = useState('all')
  const [rows,   setRows]     = useState([])
  const [loading, setLoading] = useState(true)
  const [err,    setErr]      = useState(null)

  useEffect(() => {
    setLoading(true)
    setErr(null)
    getGameLeaderboard({
      difficulty: filter === 'all' ? '' : filter,
      limit: 20,
    }).then(({ data, error }) => {
      setLoading(false)
      if (error) { setErr(error); return }
      setRows(Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [])
    })
  }, [filter])

  const columns = [
    { title: '#',        dataIndex: 'rank', key: 'rank', width: 50, render: (_v, _r, idx) => <span className='font-mono text-ink-2'>{idx + 1}.</span> },
    { title: 'Player',   dataIndex: 'playerName', key: 'playerName', render: (v) => <span className='font-semibold text-ink-1'>{v}</span> },
    { title: 'Score',    dataIndex: 'score', key: 'score', align: 'right', render: (v) => <span className='font-mono tabular-nums text-accent'>{Number(v || 0).toLocaleString()}</span> },
    { title: 'Distance', dataIndex: 'distance', key: 'distance', align: 'right', responsive: ['sm'], render: (v) => <span className='font-mono tabular-nums text-ink-2'>{Math.floor(Number(v || 0)).toLocaleString()} m</span> },
    { title: 'Diff',     dataIndex: 'difficulty', key: 'difficulty', responsive: ['sm'], render: (v) => (
      <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border font-semibold ${DIFF_TONE[v] || 'border-line bg-surface-1/60 text-ink-2'}`}>{v || '—'}</span>
    )},
    { title: 'When',     dataIndex: 'createdAt', key: 'createdAt', responsive: ['md'], render: (v) => <span className='text-[11px] font-mono text-ink-3'>{fmtRelative(v)}</span> },
  ]

  return (
    <div className='min-h-screen bg-bg text-ink-1 pt-24 pb-16 px-4 sm:px-6'>
      <div className='max-w-3xl mx-auto'>
        <header className='mb-5 flex items-center justify-between gap-2 flex-wrap'>
          <div>
            <h1 className='text-title font-semibold pb-1 text-grad'>
              Leaderboard
            </h1>
          </div>
          <Button onClick={onBack} icon={<ArrowLeft size={16} aria-hidden />} className='!min-h-[44px]'>Back</Button>
        </header>

        <div className='mb-4'>
          <CategoryRail
            small
            cell={52}
            className='max-w-[440px]'
            label='Difficulty'
            value={filter}
            onChange={setFilter}
            options={[
              { key: 'all',     label: 'All' },
              { key: 'easy',    label: 'Easy' },
              { key: 'medium',  label: 'Medium' },
              { key: 'hard',    label: 'Hard' },
              { key: 'classic', label: 'Classic' },
            ]}
          />
        </div>

        {err && (
          <p className='mo-nudge text-rose-brand text-xs font-mono mb-3'>{err}</p>
        )}

        <Spin spinning={loading}>
          <Table
            dataSource={rows}
            columns={columns}
            rowKey={(r, i) => `${r.id || ''}-${i}`}
            // The table comes in from first place down.
            rowClassName='mo-rise'
            onRow={(_, i) => ({ style: { animationDelay: `${i * 12}ms` } })}
            pagination={false}
            size='middle'
            locale={{ emptyText: 'No scores yet for this difficulty. Be the first.' }}
          />
        </Spin>
      </div>
    </div>
  )
}
