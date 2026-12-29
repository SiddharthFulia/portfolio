// Photos and jokes.
import { AutoLoad, Bone, useAutoLoad } from '../../ui'
import { lookUp } from '../api'
import OutsidePicture, { NoPhoto } from '../OutsidePicture'
import { B, Lead } from './parts'

const SIZE = 12
const PHOTOS = ['photo', 'photos']
export function PhotosReport({ data, tool, brief }) {
  const feed = useAutoLoad({
    key: 'photos', size: SIZE, endless: true, remember: 'osint-photos',
    load: async ({ page }) => {
      const list = page === 1 ? data.slice(0, SIZE) : (await lookUp(tool, { page, limit: SIZE })).data
      return { items: list, done: !list.length }
    },
  })
  const photo = (p) => (
    <li key={p.id}>
      <a href={p.url} target="_blank" rel="noopener noreferrer" className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-surface-2">
        <OutsidePicture src={`https://picsum.photos/id/${p.id}/640/480`} alt={`Photo by ${p.author}`} loading="lazy" fallback={<NoPhoto />} className="absolute inset-0" imgClassName="object-cover group-hover:scale-105 !transition-[opacity,transform] !duration-500" />
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pb-3 pt-12 text-sm font-medium text-white">{p.author}</span>
      </a>
    </li>
  )
  const grid = 'grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3'
  return (
    <>
      <Lead>Photos that <B>anybody may use</B>. Each opens where its photographer put it.</Lead>
      {brief ? <ul className={grid}>{data.slice(0, 3).map(photo)}</ul> : <AutoLoad feed={feed} as="ul" how="photo" unit={PHOTOS} className={grid} skeleton={<Bone className="aspect-[4/3] w-full !rounded-2xl" />}>{feed.items.map(photo)}</AutoLoad>}
    </>
  )
}

export function JokeReport({ data }) {
  const text = data.joke || ''
  // The question first, the answer below it.
  const [, ask, answer] = /^(.+?\?)\s+(\S.+)$/s.exec(text) || []
  return (
    <blockquote className="py-6 sm:py-12">
      <p className="text-balance text-[clamp(1.75rem,1.2rem+3vw,3.5rem)] font-semibold leading-[1.12] tracking-tight text-ink-1">{ask || text}</p>
      {answer && <p className="serif-accent mt-6 text-balance text-[clamp(1.75rem,1.2rem+3vw,3.5rem)] leading-[1.12]" style={{ color: 'var(--hue-text)' }}>{answer}</p>}
    </blockquote>
  )
}
