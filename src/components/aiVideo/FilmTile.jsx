// A film in a library. Its first frame is the picture; it plays without sound
// while the mouse is on it, and with sound by its button.
//
//   <FilmTile film={url} to="/ai/video/cinema/…" title="…" facts="4 shots, 20 s"
//     save={url} onDelete={…} selectMode checked onToggleSelect={…} />
//
// Without a film it says `word` (Rendering, Failed) and `note`, and fills up with
// `pct`. `save` is a link; `saveAs` is a file name and fetches the film first.
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CaretRightFilled, CheckOutlined, DeleteOutlined, DownloadOutlined, PauseOutlined } from '@ant-design/icons'
import { notice } from '../../lib/notice'
import { Button, NearVideo } from '../ui'
import { Fill } from '../redesign/motion'
import saveVideo from './saveVideo'
import '../../styles/video-studio.css'

export default function FilmTile({
  film, poster, to, title, facts, word = '', note = '', hue = 'var(--cat-ai)', pct = null,
  save, saveAs, onDelete, deleteLabel = 'Delete', selectMode, checked, onToggleSelect, children,
}) {
  const pic = useRef(null)
  const [playing, setPlaying] = useState(false)   // with sound, by its button
  const player = () => pic.current?.querySelector('video')

  const toggle = () => {
    const v = player()
    if (!v) return
    if (playing) { v.pause(); setPlaying(false); return }
    v.muted = false
    v.play().then(() => setPlaying(true)).catch(() => {})
  }
  const preview = (on) => {
    const v = player()
    if (!v || playing) return
    if (!on) { v.pause(); return }
    v.muted = true
    v.play().catch(() => {})
  }

  const inside = film
    ? <NearVideo src={film.includes('#') ? film : `${film}#t=0.1`} poster={poster || undefined} className="h-full w-full object-cover" muted loop playsInline preload="metadata" />
    : (
      <>
        {poster && <img src={poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
        <span className="vs-job-wait">
          {pct != null && <span aria-hidden className="mo-frames absolute inset-0 opacity-30"><Fill pct={pct} className="bg-accent-cyan" /></span>}
          <span className="relative text-lg font-semibold tabular-nums text-ink-1">{word}</span>
          {note && <span className="relative mt-1 line-clamp-3 max-w-full break-words text-sm leading-snug text-ink-1" title={note}>{note}</span>}
        </span>
      </>
    )

  return (
    <article className="vs-job group" data-checked={checked || undefined} onMouseEnter={() => preview(true)} onMouseLeave={() => preview(false)}>
      <div ref={pic} data-theme="dark" className="vs-job-pic" style={{ '--hue': hue }}>
        {to
          ? <Link to={to} aria-label={`Open: ${title}`} className="block h-full w-full">{inside}</Link>
          : film ? <button type="button" tabIndex={-1} aria-hidden onClick={toggle} className="block h-full w-full">{inside}</button> : inside}
        {film && !selectMode && (
          <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : 'Play here, with sound'} title={playing ? 'Pause' : 'Play here, with sound'}
            className="vs-job-btn left-3" data-on={playing || undefined}>
            {playing ? <PauseOutlined /> : <CaretRightFilled />}
          </button>
        )}
        {selectMode && (
          <button type="button" onClick={onToggleSelect} aria-pressed={!!checked} aria-label={checked ? 'Unselect' : 'Select'} className="absolute inset-0">
            <span aria-hidden className="vs-job-btn left-3" data-on={checked || undefined} style={{ opacity: 1 }}>
              {checked ? <CheckOutlined className="mo-pop" /> : <span className="h-5 w-5 rounded-md border-2 border-white/90" />}
            </span>
          </button>
        )}
      </div>
      <p className="mt-3 line-clamp-2 min-h-[2.75em] break-words text-[15px] leading-snug text-ink-1" title={title}>{title}</p>
      <div className="mt-1 flex min-h-[44px] items-center justify-between gap-2">
        <p className="min-w-0 truncate text-sm text-ink-2">{facts}</p>
        {!selectMode && (
          <div className="-mr-3 flex shrink-0">
            {film && save && <Button size="large" variant="subtle" className="!w-11 !px-0" href={save} title="Save MP4" aria-label="Save MP4" icon={<DownloadOutlined />} />}
            {film && saveAs && <Button size="large" variant="subtle" className="!w-11 !px-0" onClick={() => saveVideo(film, saveAs).catch((e) => notice.error(e.message))} title="Save MP4" aria-label="Save MP4" icon={<DownloadOutlined />} />}
            {onDelete && <Button size="large" variant="subtle" className="!w-11 !px-0" onClick={onDelete} title={deleteLabel} aria-label={deleteLabel} icon={<DeleteOutlined />} />}
          </div>
        )}
      </div>
      {children}
    </article>
  )
}
