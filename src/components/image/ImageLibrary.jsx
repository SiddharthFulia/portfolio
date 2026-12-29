// Every picture the image tool has made, with the clean-up tools of its owner.
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Dropdown, Modal } from 'antd'
import {
  CheckOutlined, DeleteOutlined, ExpandAltOutlined, GlobalOutlined, LockOutlined, MoreOutlined, PictureOutlined, VideoCameraOutlined,
} from '@ant-design/icons'
import { deleteEnhancedImage, imageBulkAction, listEnhancedImages } from '../../api/ai'
import { bulk } from '../../lib/bulk'
import { notice } from '../../lib/notice'
import { getVaultToken } from '../VaultGate'
import EmptyState from '../redesign/studio/EmptyState'
import CategoryRail from '../redesign/ui/CategoryRail'
import { AutoLoad, Bone, Button, useAutoLoad } from '../ui'

const STATES = [
  { key: 'completed', label: 'Finished' },
  { key: 'processing', label: 'Running', hue: 'var(--cat-eng)' },
  { key: 'queued', label: 'Waiting' },
  { key: 'failed', label: 'Failed', hue: 'var(--rose)' },
]
const SIDES = [{ key: 'public', label: 'Public' }, { key: 'vault', label: 'Vault' }]
const STATE = { processing: 'Running', queued: 'Waiting', failed: 'Failed' }

const inVault = (image) => image.vault === 1 || image.vault === true

export default function ImageLibrary({ refreshKey, onStart }) {
  const [filter, setFilter] = useState('completed')
  const [visibility, setVisibility] = useState('public') // public | vault
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [busy, setBusy] = useState(false)
  // Not Modal.confirm: this one stays in the page and follows a change of theme while open.
  const [dialog, dialogs] = Modal.useModal()

  useEffect(() => { setSelected(new Set()) }, [filter, visibility, refreshKey])
  useEffect(() => { if (!selecting) setSelected(new Set()) }, [selecting])

  const feed = useAutoLoad({
    key: `${visibility}|${filter}`, id: (it) => it.imageId, size: 24, again: refreshKey, remember: 'image library',
    load: async ({ page, limit }) => {
      const { data, error } = await listEnhancedImages({ status: filter, visibility, page, limit })
      return data ? { items: data.items, total: data.total, meta: data.counts } : { error: error || 'No answer' }
    },
  })
  const { items, meta: counts } = feed
  // Deleted, or moved to the other side: out of this list, and new counts.
  const forget = (ids) => { feed.remove(ids); feed.refresh() }

  const toggle = (id) => setSelected((was) => {
    const next = new Set(was)
    if (!next.delete(id)) next.add(id)
    return next
  })

  const askDelete = (image) => dialog.confirm({
    title: 'Delete this picture?',
    content: <p className="line-clamp-3 text-sm text-ink-2">{image.prompt?.slice(0, 200)}</p>,
    okText: 'Delete', okButtonProps: { danger: true }, cancelText: 'Keep', centered: true,
    onOk: async () => {
      const { error } = await deleteEnhancedImage(image.imageId)
      if (error) { notice.error(`Delete failed: ${error}`); return }
      notice.success('Deleted')
      forget(image.imageId)
    },
  })

  const move = async (image) => {
    const hide = !inVault(image)
    const { error } = await imageBulkAction(hide ? 'move-to-vault' : 'make-public', [image.imageId])
    if (error) { notice.error(error.includes('login') ? 'Unlock the vault first' : `Failed: ${error}`); return }
    notice.success(hide ? 'Moved to the vault' : 'Everyone can see it now')
    forget(image.imageId)
  }

  // action: 'move-to-vault' | 'make-public' | 'delete'
  const many = (action) => {
    const ids = [...selected]
    const verb = { delete: 'Delete', 'move-to-vault': 'Hide', 'make-public': 'Show' }[action]
    dialog.confirm({
      title: `${verb} ${ids.length} ${ids.length === 1 ? 'picture' : 'pictures'}?`,
      content: (
        <p className="text-sm text-ink-2">
          {{ delete: 'There is no way back.', 'move-to-vault': 'They leave the public library and stay in the vault.', 'make-public': 'Everyone can see them in the public library.' }[action]}
        </p>
      ),
      okText: verb, okButtonProps: action === 'delete' ? { danger: true } : {}, cancelText: 'Cancel', centered: true,
      onOk: async () => {
        setBusy(true)
        const { data, error, done } = await bulk(imageBulkAction, action, ids)
        setBusy(false)
        if (done.length) forget(done)
        if (error) { notice.error(error.includes('login') ? 'Unlock the vault first' : `Failed: ${error}`); return }
        notice.success(`${verb}: ${data?.affected ?? ids.length} done`)
        setSelected(new Set())
        setSelecting(false)
      },
    })
  }

  const states = STATES.map((s) => ({ ...s, count: counts?.[s.key] }))
  if (counts?.completed != null) states.push({ key: 'all', label: 'All', count: states.reduce((n, s) => n + (s.count || 0), 0) })
  else states.push({ key: 'all', label: 'All' })
  const loggedIn = !!getVaultToken()

  return (
    <div className="space-y-6">
      {dialogs}
      <div className="space-y-3">
        {loggedIn && <CategoryRail small label="Public or vault" options={SIDES} value={visibility} onChange={setVisibility} />}
        <div className="flex items-center justify-between gap-2">
          <CategoryRail small marks={false} label="Which pictures" unit={['picture', 'pictures']} options={states} value={filter} onChange={setFilter} />
          <Button className="min-h-[44px] shrink-0 !px-4" aria-pressed={selecting} onClick={() => setSelecting((s) => !s)}>{selecting ? 'Done' : 'Select'}</Button>
        </div>
        {selecting && (
          <div className="mo-rise flex items-center justify-end gap-1">
            <Button variant="subtle" className="st-link" onClick={() => setSelected(new Set(items.map((it) => it.imageId)))}>Select all</Button>
            <Button variant="subtle" className="st-link" disabled={!selected.size} onClick={() => setSelected(new Set())}>Select none</Button>
          </div>
        )}
      </div>

      <AutoLoad
        feed={feed} how="photo" layout="masonry" unit={['picture', 'pictures']} className="gap-3 [--cols:2] sm:gap-4 sm:[--cols:3] lg:[--cols:4] xl:[--cols:5]"
        skeleton={<Bone className="!aspect-[4/3] w-full !rounded-[20px]" />}
        empty={
          <EmptyState
            icon={<PictureOutlined />}
            title={{ processing: 'Nothing is running', queued: 'Nothing is waiting', failed: 'Nothing has failed' }[filter] || 'No pictures yet'}
            hint={filter === 'completed' || filter === 'all' ? 'Everything made here lands in this library.' : undefined}
            action={onStart && <Button variant="primary" className="min-h-[44px] !px-5 font-semibold" onClick={onStart}>Start with a photo</Button>}
          />
        }
      >
        {items.map((it) => (
          <Picture key={it.imageId} image={it} selecting={selecting} checked={selected.has(it.imageId)} onToggle={() => toggle(it.imageId)}
            loggedIn={loggedIn} onDelete={() => askDelete(it)} onMove={() => move(it)} />
        ))}
      </AutoLoad>

      {selecting && selected.size > 0 && (
        <div className="mo-rise sticky bottom-20 z-30 mx-auto w-fit max-w-full sm:bottom-5">
          <div className="glass-surface flex flex-wrap items-center justify-center gap-2 rounded-[22px] p-2 pl-4 shadow-2xl">
            <span className="mr-1 text-sm font-semibold tabular-nums" aria-live="polite">{selected.size} selected</span>
            {loggedIn && visibility === 'public' && <Button className="min-h-[44px]" disabled={busy} icon={<LockOutlined />} onClick={() => many('move-to-vault')}>Move to vault</Button>}
            {loggedIn && visibility === 'vault' && <Button className="min-h-[44px]" disabled={busy} icon={<GlobalOutlined />} onClick={() => many('make-public')}>Make public</Button>}
            <Button variant="danger" className="min-h-[44px]" disabled={busy} icon={<DeleteOutlined />} onClick={() => many('delete')}>Delete</Button>
          </div>
        </div>
      )}
    </div>
  )
}

function Picture({ image, selecting, checked, onToggle, loggedIn, onDelete, onMove }) {
  const navigate = useNavigate()
  const [broken, setBroken] = useState(false)
  const url = image.outputUrl || image.sourceUrl
  const seen = url && !broken
  const state = STATE[image.status]

  const menu = {
    items: [
      url && state && { key: 'full', icon: <ExpandAltOutlined />, label: 'Open full size' },
      url && { key: 'animate', icon: <VideoCameraOutlined />, label: 'Turn into a video' },
      loggedIn && { key: 'move', icon: inVault(image) ? <GlobalOutlined /> : <LockOutlined />, label: inVault(image) ? 'Make public' : 'Move to vault' },
      { key: 'delete', icon: <DeleteOutlined />, label: 'Delete', danger: true },
    ].filter(Boolean),
    onClick: ({ key }) => ({
      full: () => window.open(url, '_blank', 'noopener'),
      animate: () => navigate(`/ai/video?image=${encodeURIComponent(url)}&fromImage=1&provider=optimized&mode=balanced${inVault(image) ? '&vault=1' : ''}`),
      move: onMove,
      delete: onDelete,
    })[key](),
  }

  const label = image.prompt?.slice(0, 120) || 'Picture'
  // A finished picture opens as just the picture. Its words are shown neither
  // here nor one click further: this list is public.
  const done = url && !state
  // Tall ones are cut to a square, so that none is larger than the others.
  const shape = image.width && image.height ? Math.max(1, image.width / image.height) : 1
  const face = (
    <>
      {seen
        ? <img src={url} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className={state ? 'opacity-50' : ''} />
        : <span className="absolute inset-0 grid place-items-center text-3xl text-ink-3" aria-hidden><PictureOutlined /></span>}
      {state && <span className="st-tag" data-side="left">{state}</span>}
    </>
  )

  return (
    <article className={`st-shot group ${checked ? 'is-checked' : ''}`} style={{ aspectRatio: shape }}>
      {selecting
        ? <div role="checkbox" aria-checked={checked} aria-label={label} tabIndex={0} className="st-shot-hit cursor-pointer" onClick={onToggle}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggle() } }}>{face}</div>
        : done
          ? <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} className="st-shot-hit">{face}</a>
          : <Link to={`/ai/image/${encodeURIComponent(image.imageId)}`} aria-label={label} className="st-shot-hit">{face}</Link>}
      {selecting
        ? <span aria-hidden className="st-check">{checked && <CheckOutlined className="mo-pop" />}</span>
        : (
          <Dropdown menu={menu} trigger={['click']} placement="bottomRight">
            <Button variant="subtle" className="st-tool st-shot-more" icon={<MoreOutlined />} aria-label="More for this picture" />
          </Dropdown>
        )}
    </article>
  )
}
