// Settings → Cloudinary: what the free plan has left, and the files there. They come as one
// goes down; those that were chosen can be deleted, at most 50 at once. Cloudinary hands out
// a cursor for the next part instead of a page number.
import { memo, useEffect, useRef, useState } from 'react'
import { Checkbox, Modal } from 'antd'
import { DeleteOutlined, FileTextOutlined, ReloadOutlined } from '@ant-design/icons'
import { adminCloudinaryDelete, adminCloudinaryResources, adminCloudinaryUsage } from '../../api/ai'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { notice } from '../../lib/notice'
import CategoryRail from '../redesign/ui/CategoryRail'
import { AutoLoad, Bone, Button, NearVideo, useAutoLoad } from '../ui'
import { Box, Figures, Find, Pad, Tools, When } from './house/parts'
import { count, number, size } from './house/say'
import { NoAnswer, Stale } from './house/States'
import useAnswer from './house/useAnswer'
import './care/care.css'
import './tabs.css'

const AT_ONCE = 50, FOLDER = 'ai-videos'
const TYPES = [{ key: 'video', label: 'Videos' }, { key: 'image', label: 'Pictures' }, { key: 'raw', label: 'Other files' }]
const WORDS = { video: ['video', 'videos'], image: ['picture', 'pictures'], raw: ['file', 'files'] }
const split = (bytes) => { const [value, unit] = size(bytes || 0).split(' '); return { value, unit } }
/** Against its limit, where the plan has one of its own. */
const against = ({ used = 0, limit } = {}, say) => (limit ? { part: used / limit, tone: used / limit > 0.9 ? 'bad' : undefined, note: `of ${say(limit)}` } : {})

function Plan({ usage: { data, error, status, busy, again } }) {
  const { storage, bandwidth, credits } = data ?? {}, age = data?.cached ? data.cacheAgeSec : 0
  return (
    <section aria-label="What is used" className="hs-panel hs-lead">
      <div className="hs-top cl-top">
        <div><h2 className="text-h3 text-ink-1">Cloudinary</h2>{data && <p className="ov-host">{data.plan || 'Free'} plan, {age < 5 ? 'as of now' : `as of ${age < 120 ? `${age} seconds` : `${Math.round(age / 60)} minutes`} ago`}</p>}</div>
        <Button variant="subtle" className="hs-icon" aria-label="Refresh what is used" title="Refresh" loading={busy && !!data} icon={<ReloadOutlined />} onClick={again} />
      </div>
      {!data ? (error && !busy ? <NoAnswer status={status} what="These numbers" onAgain={again} /> : <Bone className="h-28" />) : (
        <Figures of={[
          { name: 'Credits used', value: typeof credits?.used === 'number' ? credits.used.toFixed(2) : 'not known', ...against(credits, (n) => `${number(n)} this month`) },
          { name: 'Stored', ...split(storage?.used), ...against(storage, size) },
          { name: 'Sent this month', ...split(bandwidth?.used), ...against(bandwidth, size) },
          { name: 'Files', value: number(data.objects ?? data.resources ?? 0) },
        ]} />
      )}
      {data && <Stale error={error} />}
    </section>
  )
}

const nameOf = (id) => id.split('/').pop(), folderOf = (id) => id.split('/').slice(0, -1).join('/')
const shape = (f) => [f.width && f.height && `${f.width} × ${f.height}`, f.duration && `${f.duration.toFixed(1)} s`, f.format].filter(Boolean).join(', ')

const File = memo(function File({ file: f, type, on, onTurn }) {
  return (
    <li className="cl-file" data-on={on || undefined}>
      <div className="cl-card" onClick={(e) => { if (!e.target.closest('.ant-checkbox-wrapper')) onTurn(f.publicId) }}>
        {type !== 'raw' && <span className="cl-look">{type === 'image' ? <img src={f.url} alt="" loading="lazy" /> : <NearVideo src={f.url} muted playsInline preload="metadata" />}</span>}
        <span className="cl-what">
          <Checkbox checked={on} onChange={() => onTurn(f.publicId)} aria-label={`Choose ${f.publicId}`} />
          <span className="cl-words">
            <b title={f.publicId}>{type === 'raw' && <FileTextOutlined aria-hidden />}{nameOf(f.publicId)}</b>
            <span>{folderOf(f.publicId)}</span>
            <span>{shape(f)}</span>
          </span>
          <span className="cl-size"><b>{size(f.bytes)}</b><span><When at={f.createdAt} /></span></span>
        </span>
      </div>
    </li>
  )
})

export default function CloudinaryTab() {
  const usage = useAnswer('usage', adminCloudinaryUsage), [type, setType] = useState('video'), [folder, setFolder] = useState(FOLDER), [round, setRound] = useState(0)
  const [chosen, setChosen] = useState(() => new Set()), [deleting, setDeleting] = useState(false), cursor = useRef(null)
  const at = useDebouncedValue(folder, 400), prefix = at.trim() || FOLDER, one = WORDS[type]
  const feed = useAutoLoad({
    key: `${type}|${prefix}|${round}`, id: (f) => f.publicId,
    load: async ({ page, signal }) => {
      const { data, error } = await adminCloudinaryResources({ type, prefix, max: 30, next: page > 1 ? cursor.current : undefined })
      if (error) return { error }
      if (!signal.aborted) cursor.current = data?.nextCursor || null // a late answer for the list before says nothing about this one
      return { items: data?.items || [], done: !data?.nextCursor }
    },
  })
  const { items } = feed, picked = items.filter((f) => chosen.has(f.publicId)), every = items.length > 0 && picked.length === items.length
  // What isn't on show any more isn't chosen either.
  useEffect(() => setChosen(new Set()), [type, prefix, round])
  const [turn] = useState(() => (id) => setChosen((was) => { const next = new Set(was); if (!next.delete(id)) next.add(id); return next }))

  const remove = () => {
    const ids = picked.slice(0, AT_ONCE).map((f) => f.publicId)
    Modal.confirm({
      title: ids.length === 1 ? `Delete this ${one[0]}?` : `Delete ${ids.length} ${one[1]}?`,
      content: `${ids.length === 1 ? 'It is' : 'They are'} gone from Cloudinary for good, there is no trash. Pages that show ${ids.length === 1 ? 'it' : 'them'} will have a gap.`,
      okText: 'Delete', cancelText: 'Keep', okButtonProps: { danger: true, style: { minHeight: 44 } }, cancelButtonProps: { style: { minHeight: 44 } }, focusable: { autoFocusButton: 'cancel' }, centered: true,
      onOk: async () => {
        setDeleting(true)
        const { data, error } = await adminCloudinaryDelete({ publicIds: ids, resourceType: type })
        setDeleting(false)
        if (error) { notice.error(`Not deleted: ${error}`); return }
        const how = Object.entries(data?.deleted || {}), gone = how.filter(([, v]) => v === 'deleted' || v === 'ok').length
        notice[gone ? 'success' : 'info'](gone === ids.length ? `${count(gone, ...one)} deleted` : `${number(gone)} of ${number(ids.length)} deleted`)
        feed.remove(how.filter(([, v]) => ['deleted', 'ok', 'not_found'].includes(v)).map(([id]) => id)) // the others stay where they are
        setChosen(new Set()); usage.again()
      },
    })
  }

  return (
    <div className="hs">
      <Plan usage={usage} />
      <Box title="Files" label="Files" tools={<CategoryRail small label="Kind of file" value={type} onChange={setType} options={TYPES} />}>
        <Tools>
          <Find label="Folder, or the beginning of a name" placeholder={FOLDER} value={folder} onChange={setFolder} spellCheck={false} autoCapitalize="off" />
          {items.length > 0 && <Button variant="secondary" onClick={() => setChosen(every ? new Set() : new Set(items.map((f) => f.publicId)))}>{every ? 'Choose none' : `Choose all ${items.length}`}</Button>}
          <Button variant="subtle" className="hs-icon" aria-label="Refresh the files" title="Refresh the files" icon={<ReloadOutlined />} onClick={() => setRound((n) => n + 1)} />
        </Tools>
        <Pad>
          <AutoLoad
            feed={feed} as="ul" unit={one} first={6} className={type === 'raw' ? 'cl-list' : 'cl-files'}
            skeleton={<div className="space-y-3 p-3">{type !== 'raw' && <Bone className="aspect-video w-full" />}<Bone className="h-3 w-4/5" /><Bone className="h-3 w-1/2" /></div>}
            empty={<div className="hs-state"><p className="hs-state-head">No {one[1]} here</p><p>Nothing begins with &quot;{prefix}&quot;.</p></div>}
          >
            {items.map((f) => <File key={f.publicId} file={f} type={type} on={chosen.has(f.publicId)} onTurn={turn} />)}
          </AutoLoad>
        </Pad>
      </Box>
      {picked.length > 0 && (
        <div className="cr-dock" data-own-corner role="region" aria-label="What was chosen">
          <div className="cr-pick">
            <p aria-live="polite"><b>{count(picked.length, ...one)} chosen</b>, {size(picked.reduce((n, f) => n + (f.bytes || 0), 0))}{picked.length > AT_ONCE && `. Only the first ${AT_ONCE} go at once.`}</p>
            <div><Button variant="ghost" onClick={() => setChosen(new Set())}>Choose none</Button><Button variant="danger" loading={deleting} icon={<DeleteOutlined />} onClick={remove}>Delete {Math.min(picked.length, AT_ONCE)}</Button></div>
          </div>
        </div>
      )}
    </div>
  )
}
