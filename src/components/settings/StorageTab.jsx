// Settings → Storage: how full the disk is, what fills it and what can go, and how much of it
// belongs to the site. The page asks (pages/Settings.jsx); `onAsk` asks at once.
import { Bone } from '../ui'
import DiskUsage from './DiskUsage'
import Full from './care/Full'
import useCleaning from './care/useCleaning'
import { Box, Figures, Meter } from './house/parts'
import { count, number, size } from './house/say'
import { Nothing } from './house/States'
import Table from './house/Table'
import './tabs.css'

/** Two places after the point for GB, so that what was freed can be seen. */
const exactly = (b) => { const gb = (b || 0) / 1024 ** 3; return gb < 1 ? size(b || 0) : gb < 1024 ? `${gb.toFixed(2)} GB` : `${(gb / 1024).toFixed(1)} TB` }
const split = (b) => { const [value, unit] = exactly(b).split(' '); return { value, unit } }

const Places = ({ buckets, all }) => {
  const most = Math.max(1, ...buckets.map((b) => b.sizeBytes || 0))
  return (
    <Box title="What belongs to the site" note={buckets.length > 0 && `${exactly(all)} in ${count(buckets.length, 'place', 'places')}`}>
      <Table
        label="What belongs to the site" rows={buckets} start={['size', 'desc']} empty="There is nothing yet."
        columns={[
          { key: 'label', name: 'What', sort: true, cell: (b) => <>{b.label}<small>{b.path}</small></> },
          { key: 'share', name: 'Against the largest', card: false, width: '26%', cell: (b) => <Meter part={(b.sizeBytes || 0) / most} /> },
          { key: 'files', name: 'Files', num: true, sort: (b) => b.fileCount, cell: (b) => number(b.fileCount) },
          { key: 'size', name: 'Size', num: true, side: true, sort: (b) => b.sizeBytes, cell: (b) => exactly(b.sizeBytes) },
        ]}
      />
    </Box>
  )
}

const Domains = ({ domains }) => (
  <Box title="Rows in the database" note={count(domains.reduce((n, d) => n + d.rows, 0), 'row', 'rows')}>
    <Table
      label="Rows in the database" rows={domains} start={['rows', 'desc']} cards={0} dense
      columns={[{ key: 'label', name: 'What', sort: true }, { key: 'rows', name: 'Rows', num: true, side: true, sort: true, cell: (d) => number(d.rows) }]}
    />
  </Box>
)

export default function StorageTab({ data, loading, onAsk, refresh }) {
  const { card, wait, cleaning, disk: room, foot } = useCleaning({ usage: data?.usage, onAsk }), ready = data && !wait
  const { disk, buckets = [], trackedBytes = 0, domains = [], usage } = data ?? {}
  return (
    <div className="hs">
      {ready && card}
      <section aria-label="Disk" className="hs-panel hs-lead">
        <div className="hs-top"><h2 className="text-h3 text-ink-1">Disk</h2>{refresh}</div>
        {!ready ? (loading || wait ? <Bone className="h-80" /> : <Nothing head="The numbers of the disk didn't come">The page keeps asking.</Nothing>) : disk ? (
          <div className="space-y-7">
            <Figures of={[
              { name: 'Used', ...split(disk.usedBytes) },
              { name: 'Free', ...split(disk.freeBytes) },
              { name: 'In total', ...split(disk.totalBytes) },
            ]} />
            <Full disk={room} />
            <DiskUsage disk={disk} usage={usage} size={exactly} onAsk={onAsk} care={cleaning} />
          </div>
        ) : <Nothing head="This server can't say how full its disk is" />}
      </section>
      {ready && <div className={domains.length ? 'ov-two' : 'hs'}><Places buckets={buckets} all={trackedBytes} />{domains.length > 0 && <Domains domains={domains} />}</div>}
      {foot}
    </div>
  )
}
