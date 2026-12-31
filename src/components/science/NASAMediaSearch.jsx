// NASAMediaSearch: the NASA Image and Video Library, as a wall of pictures.
//
//   search    asks while typing; ?q= in the address opens it on a search
//   wall      every picture in its own shape; a video shows a play mark
//   dialog    the picture large or the video playing, what it is, who took it

import { memo, useState, useEffect } from 'react'
import useKind from '../../hooks/useKind'
import { useSearchParams } from 'react-router-dom'
import { fetchMediaSearch, fetchMediaAsset } from '../../api/nasa'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { AutoLoad, Bone, Button, OutsidePicture, useAutoLoad } from '../ui'
import { ModuleHero, FilterChips, SearchField, Notice, Dialog, dialogTitle, dialogBox } from './ModuleShell'
import { DrawnSpace } from './drawn'

const SUGGESTIONS = ['nebula', 'mars', 'hubble', 'earth', 'saturn', 'jupiter', 'astronaut', 'apollo', 'galaxy', 'space station']
const upper = (s) => s[0].toUpperCase() + s.slice(1)

// Each result lists the same asset in several sizes, tagged by `rel`.
const linkOf = (item, rel) => item?.links?.find(l => l.rel === rel)?.href
const thumbOf = (item) => linkOf(item, 'preview') || item?.links?.[0]?.href
// The size of the picture, so its card has its height before the picture is here.
const shapeOf = (item) => {
  const { width, height } = item.links.find(l => l.width && l.height && l.rel === 'preview') || item.links.find(l => l.width && l.height) || {}
  return { aspectRatio: width ? `${width} / ${height}` : '4 / 3' }
}

const PAGE = 24
const REACH = 10_000 // the library answers no further than this

const Play = ({ className = '' }) => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}><path d="M8 5v14l11-7z" /></svg>

const DetailModal = ({ item, onClose, onKeyword }) => {
  const data = item?.data?.[0]
  const isVideo = data?.media_type === 'video'
  const thumb = thumbOf(item)
  const [clip, setClip] = useState(null) // { play, hd } once the video's file list is in

  useEffect(() => {
    if (!isVideo) return
    const controller = new AbortController()
    fetchMediaAsset(data.nasa_id, { signal: controller.signal }).then(({ data: files }) => {
      const mp4 = (files || []).filter(f => /\.mp4$/i.test(f))
      if (!mp4.length) return
      const pick = (size) => mp4.find(f => f.includes(`~${size}.`))
      setClip({ play: pick('medium') || pick('small') || pick('mobile') || mp4[0], hd: pick('orig') || pick('large') || mp4[0] })
    })
    return () => controller.abort()
  }, [isVideo, data?.nasa_id])

  const image = item?.links?.find(l => l.rel === 'alternate' && /~(large|medium)\./.test(l.href))?.href || thumb
  const original = linkOf(item, 'canonical') // sometimes a TIFF, which browsers can't show
  const link = isVideo ? clip?.hd : (/\.(jpe?g|png|gif|webp)$/i.test(original) ? original : image)

  if (!data) return null
  const facts = [
    data.date_created && new Date(data.date_created).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }),
    data.center && `NASA ${data.center}`,
    data.photographer && `Photo by ${data.photographer}`,
    data.secondary_creator && `Credit: ${data.secondary_creator}`,
  ].filter(Boolean)

  return (
    <Dialog
      label={data.title} onClose={onClose}
      picture={clip ? <Clip key={clip.play} src={clip.play} poster={thumb} name={data.nasa_id} />
        : image && <OutsidePicture src={image} alt={data.title} className={dialogBox} fallback={<DrawnSpace name={data.nasa_id} />} />}
    >
      <h2 className={`${dialogTitle} break-words`}>{data.title}</h2>
      <p className="text-body leading-relaxed text-ink-2">{facts.join(' · ')}</p>
      {link && (
        <Button variant="primary" className="min-h-[48px] !rounded-full !px-6 !font-semibold" href={link} target="_blank" rel="noopener noreferrer">
          {isVideo ? 'Open the HD video' : 'Open it full size'}
        </Button>
      )}
      {data.description && <p className="break-words text-body leading-[1.7] text-ink-1">{data.description}</p>}
      {data.keywords?.length > 0 && (
        <p className="text-body leading-relaxed text-ink-2">
          More on{' '}
          {data.keywords.slice(0, 8).map((kw, i) => (
            <span key={`${kw}${i}`}>{i > 0 && ', '}<button type="button" onClick={() => onKeyword(kw)} className="break-words py-1 text-left text-ink-1 underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent">{kw}</button></span>
          ))}
        </p>
      )}
    </Dialog>
  )
}

/** A film of the library, its still picture behind it until it plays. */
function Clip({ src, poster, name }) {
  const [played, setPlayed] = useState(false)
  return (
    <div className={`relative ${dialogBox}`}>
      {!played && <OutsidePicture src={poster} className="absolute inset-0 object-contain" fallback={<DrawnSpace name={name} />} />}
      <video src={src} poster={poster} controls playsInline onPlaying={() => setPlayed(true)} className="absolute inset-0 h-full w-full object-contain" />
    </div>
  )
}

// Hundreds of these can be on the page: only new ones are drawn.
const Hit = memo(function Hit({ item, onOpen }) {
  const data = item.data[0]
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="group relative block w-full overflow-hidden rounded-2xl bg-surface-2 text-left"
    >
      <OutsidePicture
        src={thumbOf(item)}
        alt={data.title}
        style={shapeOf(item)}
        className="w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        loading="lazy"
        decoding="async"
        fallback={<DrawnSpace name={data.nasa_id} />}
      />
      {data.media_type === 'video' && (
        <span aria-hidden className="absolute left-1/2 top-1/2 flex h-14 w-14 [translate:-50%_-50%] items-center justify-center rounded-full bg-black/60 text-white transition-transform duration-200 group-hover:scale-110"><Play className="ml-0.5 h-7 w-7" /></span>
      )}
      <span aria-hidden className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pb-4 pt-14 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
        <span className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug text-white">{data.title}</span>
        {data.date_created && <span className="mt-1 block text-sm text-white/85">{new Date(data.date_created).getFullYear()}</span>}
      </span>
    </button>
  )
})

const MEDIA = ['image', 'video']

const NASAMediaSearch = () => {
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || 'nebula')
  const [mediaType, setMediaType] = useKind(MEDIA)
  const [asked, setAsked] = useState(query.trim())
  const [selectedItem, setSelectedItem] = useState(null)

  const feed = useAutoLoad({
    key: `${mediaType}|${asked}`, id: (item) => item.data[0].nasa_id,
    load: async ({ page, signal }) => {
      const { data, error } = await fetchMediaSearch({ q: asked, media_type: mediaType, page, page_size: PAGE }, { signal })
      if (!data?.collection) return { error: error || 'No answer' }
      const hits = data.collection.metadata?.total_hits || 0
      const done = page * PAGE >= Math.min(hits, REACH)
      return {
        items: (data.collection.items || []).filter(item => item.data?.[0] && thumbOf(item)),
        total: done ? null : hits, // some have no picture, so the end counts what is shown
        done,
        meta: { hits, updated: new Date() },
      }
    },
  })
  const results = feed.items
  const totalHits = feed.meta?.hits
  const first = feed.busy && !results.length

  // Searches while typing; Enter and the suggestions do not wait.
  const ask = (q) => { if (q.trim()) setAsked(q.trim()) }
  const typed = useDebouncedValue(query, 400)
  useEffect(() => { ask(typed) }, [typed])
  const onSuggest = (s) => { setQuery(s); ask(s) }
  const onKeyword = (kw) => { setSelectedItem(null); onSuggest(kw) }

  return (
    <div className="space-y-8">
      <ModuleHero
        title="Media *library*"
        subtitle="Photos and films from every NASA mission, telescope and centre, back to the first rockets."
        updated={feed.meta?.updated}
        loading={first}
        facts={[{ label: `${mediaType === 'video' ? 'videos' : 'pictures'} of ${asked}`.slice(0, 40), value: totalHits ? totalHits.toLocaleString() : null }]}
      />

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <SearchField value={query} onChange={setQuery} onSubmit={ask} label="Search NASA media library" placeholder="Nebula, Hubble, Saturn, Apollo" />
          <FilterChips
            label="Kind of media"
            options={[
              { key: 'image', label: 'Images' },
              { key: 'video', label: 'Videos' },
            ]}
            value={mediaType}
            onChange={setMediaType}
          />
        </div>
        <FilterChips
          label="Suggested searches"
          options={SUGGESTIONS.map(s => ({ key: s, label: upper(s) }))}
          value={query.toLowerCase()}
          onChange={onSuggest}
        />
      </div>

      <AutoLoad
        feed={feed} how="photo" layout="masonry" first={12}
        className="gap-3 [--cols:2] sm:gap-4 sm:[--cols:3] lg:[--cols:4]"
        unit={mediaType === 'video' ? ['video', 'videos'] : ['image', 'images']}
        skeleton={<Bone className="aspect-[4/3] w-full !rounded-2xl" />}
        empty={<Notice title={`Nothing found for "${asked}"`}>Try a shorter word, or one of the suggestions.</Notice>}
      >
        {results.map((item) => <Hit key={item.data[0].nasa_id} item={item} onOpen={setSelectedItem} />)}
      </AutoLoad>

      {selectedItem && <DetailModal item={selectedItem} onClose={() => setSelectedItem(null)} onKeyword={onKeyword} />}
    </div>
  )
}

export default NASAMediaSearch
