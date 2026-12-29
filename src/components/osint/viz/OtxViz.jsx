// OtxViz — AlienVault OTX.
//
// `general` returns { indicator, type_title, asn, country_name, validation: [],
// pulse_info: { count, pulses: [{ id, name, created }] } }. A "pulse" is a
// community threat report that names this indicator.

import { HeroLine, KV, KVGrid, Chip, CollapseRawJson } from './_shared.jsx'

export default function OtxViz({ data }) {
  if (!data?.indicator) return null
  const pulses = data.pulse_info?.pulses || []
  const count = data.pulse_info?.count ?? 0
  const trusted = (data.validation || []).map((v) => v.name).join(', ')
  return (
    <div>
      <HeroLine
        eyebrow={data.type_title || data.type}
        value={<span className='font-mono'>{data.indicator}</span>}
        sub={count ? `Named in ${count} threat report${count === 1 ? '' : 's'}` : 'No threat reports name this indicator'}
        right={<Chip tone={count ? 'rose' : 'emerald'}>{count ? 'reported' : 'clean'}</Chip>}
      />
      <KVGrid>
        <KV label='Network' value={data.asn} />
        <KV label='Country' value={data.country_name} />
        <KV label='Known as' value={trusted || null} />
      </KVGrid>
      {pulses.length > 0 && (
        <ul className='mt-2 max-h-40 overflow-y-auto divide-y divide-line text-xs' data-lenis-prevent>
          {pulses.map((p) => (
            <li key={p.id} className='py-1 text-ink-2 break-words [overflow-wrap:anywhere]'>{p.name}</li>
          ))}
        </ul>
      )}
      <CollapseRawJson data={data} />
    </div>
  )
}
