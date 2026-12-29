// LocationViz — nominatim.
//
// Returns an array of { display_name, lat, lon, address: { country_code, city, road, … } }.
// We take the top hit, drop a pulse on the mini world map and list the rest.

import { flagEmoji, HeroLine, KV, KVGrid, MiniWorldMap, CollapseRawJson } from './_shared.jsx'

export default function LocationViz({ data }) {
  const top = Array.isArray(data) ? data[0] : null
  if (!top) {
    return (
      <div>
        <div className='text-ink-3 text-xs'>No results — try a broader place name.</div>
        <CollapseRawJson data={data} />
      </div>
    )
  }
  const addr = top.address || {}
  const cc = (addr.country_code || '').toUpperCase()
  return (
    <div>
      <HeroLine
        eyebrow='Location'
        value={top.name || addr.city || addr.town || addr.village || top.display_name}
        sub={<span className='truncate inline-block max-w-full'>{cc && flagEmoji(cc)} {top.display_name}</span>}
      />
      <div className='flex flex-wrap gap-3'>
        <div className='min-w-0 flex-[1_1_15rem]'>
          <KVGrid>
            <KV label='Type'    value={top.type} />
            <KV label='Class'   value={top.class} />
            <KV label='Country' value={addr.country} />
            <KV label='Region'  value={addr.state || addr.region} />
            <KV label='Lat'     value={(+top.lat).toFixed(5)} mono />
            <KV label='Lng'     value={(+top.lon).toFixed(5)} mono />
          </KVGrid>
        </div>
        <div className='min-w-0 flex-[1_1_15rem] rounded-lg overflow-hidden border border-white/5'>
          <MiniWorldMap lat={+top.lat} lng={+top.lon} />
        </div>
      </div>
      {data.length > 1 && (
        <ul className='mt-2 max-h-40 overflow-y-auto divide-y divide-line text-xs' data-lenis-prevent>
          {data.slice(1).map((r) => (
            <li key={r.place_id} className='py-1'>
              <div className='text-ink-1 truncate' title={r.display_name}>{r.display_name}</div>
              <div className='text-[10px] text-ink-3 font-mono'>{(+r.lat).toFixed(4)}, {(+r.lon).toFixed(4)} · {r.type}</div>
            </li>
          ))}
        </ul>
      )}
      <CollapseRawJson data={data} />
    </div>
  )
}
