// A video in the library: the film in its own shape, with its words on it. It
// plays without sound while the mouse rests on it. Unfinished ones say where
// their job stands and lead to its page.
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckOutlined, DeleteOutlined } from '@ant-design/icons'
import { NearVideo } from '../ui'
import { still } from '../redesign/motion'
import JobTile from './JobTile'
import '../../styles/video-studio.css'

const shapeOf = ({ videoUrl, width, height, aspectRatio }) => {
  if (!videoUrl) return 16 / 9
  const [w, h] = width && height ? [width, height] : String(aspectRatio || '16:9').split(':').map(Number)
  return w > 0 && h > 0 ? w / h : 16 / 9
}

export default function LibraryCard({ video, film, poster, made, onOpen, onDelete, selectMode, checked, onToggleSelect }) {
  const navigate = useNavigate()
  const [playing, setPlaying] = useState(false)
  const soon = useRef(0)
  useEffect(() => () => clearTimeout(soon.current), [])

  const ready = !video.status || video.status === 'completed'
  const date = new Date(video.createdAt)
  const day = isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  const name = video.prompt || (day ? `Video from ${day}` : 'Video')

  const open = () => {
    if (selectMode) onToggleSelect()
    else if (ready) onOpen()
    else navigate(`/ai/video/${encodeURIComponent(video.videoId)}`)
  }
  // Not for a mouse on its way to somewhere else.
  const enter = (e) => {
    if (e.pointerType !== 'mouse' || !ready || !film || still()) return
    soon.current = setTimeout(() => setPlaying(true), 140)
  }
  const leave = () => { clearTimeout(soon.current); setPlaying(false) }

  return (
    <article data-theme="dark" className="vs-film" style={{ '--ratio': shapeOf(video) }} data-checked={checked || undefined}
      onPointerEnter={enter} onPointerLeave={leave}>
      <button type="button" onClick={open} aria-pressed={selectMode ? !!checked : undefined} className="vs-film-open"
        aria-label={`${selectMode ? 'Select' : ready ? 'Play' : 'Open job'}: ${name}`}>
        {ready ? (
          <>
            {poster
              ? <img src={poster} alt="" loading="lazy" decoding="async" />
              : film && <NearVideo src={`${film}#t=0.1`} muted playsInline preload="metadata" />}
            {playing && <video src={film} className="vs-film-live" autoPlay muted loop playsInline onPlaying={(e) => { e.currentTarget.dataset.on = '' }} />}
          </>
        ) : <JobTile job={video} />}
        <span className="vs-film-text">
          {video.prompt && <span className="line-clamp-2 break-words text-[15px] font-semibold leading-snug" title={video.prompt}>{video.prompt}</span>}
          <span className="block truncate text-[13.5px] leading-snug text-white/85">{[day, made].filter(Boolean).join(', ')}</span>
        </span>
      </button>
      {selectMode
        ? <span aria-hidden className="vs-film-mark" data-on={checked || undefined}>{checked && <CheckOutlined className="mo-pop" />}</span>
        : <button type="button" onClick={onDelete} title="Delete video" aria-label={`Delete: ${name}`} className="vs-film-del"><DeleteOutlined /></button>}
    </article>
  )
}
