// WikidataViz — wikidata search.
//
// Payload from wbsearchentities: { search: [{ id, label, description, url }] }.
// We render the top hit as a hero + up to 5 more matches as compact rows.

import { HeroLine, Chip, CollapseRawJson } from './_shared.jsx'

export default function WikidataViz({ data }) {
  const results = data?.search || []
  const top = results[0]
  if (!top) {
    return (
      <div>
        <div className='text-ink-3 text-xs'>No Wikidata entities matched.</div>
        <CollapseRawJson data={data} />
      </div>
    )
  }
  return (
    <div>
      <HeroLine
        eyebrow='Wikidata'
        value={<><span className='font-mono tone-ai'>{top.id}</span> · {top.label}</>}
        sub={top.description}
        right={<Chip tone='amber'>#1</Chip>}
      />
      {results.length > 1 && (
        <div className='space-y-1 mt-2'>
          {results.slice(1, 6).map((r) => (
            <div key={r.id} className='flex flex-wrap items-baseline gap-x-2 text-xs'>
              <span className='font-mono tone-ai min-w-16 shrink-0'>{r.id}</span>
              <span className='text-ink-1 min-w-0 flex-1 break-words'>{r.label}</span>
              <span className='w-full pl-[4.5rem] text-ink-3 break-words'>{r.description}</span>
            </div>
          ))}
        </div>
      )}
      <CollapseRawJson data={data} />
    </div>
  )
}
