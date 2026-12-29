// ImageViz — picsum.
//
// picsum /v2/list returns an array of { id, author, width, height, url, download_url }.
// We show every returned image in a small scrollable grid.

import { Arrive } from '../../redesign/motion'
import { HeroLine, CollapseRawJson } from './_shared.jsx'

export default function ImageViz({ data }) {
  const list = Array.isArray(data) ? data : []
  if (list.length === 0) {
    return (
      <div>
        <div className='text-ink-3 text-xs'>No images returned.</div>
        <CollapseRawJson data={data} />
      </div>
    )
  }
  return (
    <div>
      <HeroLine
        eyebrow='Lorem Picsum'
        value={`${list.length} images`}
        sub='Public-domain placeholder gallery'
      />
      <Arrive how='photo'>
      <div className='grid grid-cols-3 gap-1.5 max-h-64 overflow-y-auto' data-lenis-prevent>
        {list.map((img) => (
          <div key={img.id} className='relative rounded overflow-hidden border border-white/5 group'>
            <img
              src={`https://picsum.photos/id/${img.id}/200/140`}
              alt={img.author || ''}
              className='w-full h-20 object-cover'
              loading='lazy'
            />
            <div data-theme='dark' className='absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-1 text-[9px] text-ink-1 truncate opacity-0 group-hover:opacity-100 transition-opacity'>
              {img.author}
            </div>
          </div>
        ))}
      </div>
      </Arrive>
      <CollapseRawJson data={data} />
    </div>
  )
}
