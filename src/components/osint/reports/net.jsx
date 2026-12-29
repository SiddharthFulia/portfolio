// Addresses and networks.
import { useEffect, useState } from 'react'
import { hrefFor } from '../tools'
import { Extra } from '../pictures'
import { country, degrees, ending, holder, many, num, shortDay } from '../say'
import { B, Country, Fact, Facts, Lead, Note, Out, Part, PlaceMap } from './parts'

const KINDS = { hosting: 'A data centre', isp: 'An internet provider', business: 'A company', education: 'A school or university', government: 'An authority' }

// ipwho.is and ipapi.co say the same in different words.
const readIp = (d) => ('connection' in d ? {
  ip: d.ip, city: d.city, region: d.region, code: d.country_code, lat: d.latitude, lng: d.longitude, zone: d.timezone?.id, postal: d.postal,
  by: d.connection?.isp || d.connection?.org, org: d.connection?.org, asn: d.connection?.asn, type: KINDS[d.connection?.type], site: d.connection?.domain,
} : {
  ip: d.ip, city: d.city, region: d.region, code: d.country_code, lat: d.latitude, lng: d.longitude, zone: d.timezone, postal: d.postal,
  by: d.org, asn: d.asn && +d.asn.replace(/\D/g, ''),
})

function Clock({ zone }) {
  const read = () => { try { return new Date().toLocaleTimeString('en', { timeZone: zone, hour: 'numeric', minute: '2-digit' }) } catch { return '' } }
  const [now, setNow] = useState(read)
  useEffect(() => { const t = setInterval(() => setNow(read()), 15_000); return () => clearInterval(t) }, [zone]) // eslint-disable-line react-hooks/exhaustive-deps
  return now
}

export function IpReport({ data }) {
  const d = readIp(data)
  const place = [d.city, country(d.code)].filter(Boolean).join(', ')
  return (
    <>
      <Lead>
        <B>{d.ip}</B> {place ? <>is registered in <B>{place}</B></> : 'has no known place'}{d.by && <>, on the network of <B>{ending(d.by)}</B></>}.
      </Lead>
      <PlaceMap lat={d.lat} lng={d.lng} label={`World map, ${place} is marked`} />
      <Facts>
        <Fact label="Country">{d.code && <Country code={d.code} name={country(d.code)} />}</Fact>
        <Fact label="Region">{[d.postal, d.region].filter(Boolean).join(' ')}</Fact>
        <Fact label="Network" to={d.asn && hrefFor('bgpview', { asn: d.asn })}>{d.asn && `AS${d.asn}`}</Fact>
        <Fact label="Provider">{d.by}</Fact>
        <Fact label="Kind">{d.type}</Fact>
        <Fact label="Its website" to={d.site && hrefFor('rdap', { domain: d.site })}>{d.site}</Fact>
        <Fact label="Time there">{d.zone && <><Clock zone={d.zone} /> <span className="text-ink-2">{d.zone.replace(/_/g, ' ')}</span></>}</Fact>
        <Fact label="Coordinates" to={d.lat != null && hrefFor('open-meteo', { lat: d.lat, lng: d.lng })}>{d.lat != null && degrees(d.lat, d.lng)}</Fact>
      </Facts>
      <Note>This is where the provider says the address belongs. The device behind it can be in another town, and with a VPN in another country.</Note>
    </>
  )
}

export function MyIpReport({ data }) {
  return (
    <>
      <Lead verdict="Every site you open sees this">Your address on the net is <B>{data.ip}</B>.</Lead>
      <Note>It belongs to your provider and points to your area, not to your door. It changes when you use mobile data, another Wi-Fi or a VPN.</Note>
      <Facts><Fact label="On the map" to={hrefFor('ipwho', { ip: data.ip })}>Where it leads</Fact><Fact label="Provider" to={hrefFor('dnslytics', { ip: data.ip })}>Whose network it is</Fact></Facts>
    </>
  )
}

/* Where the number lies in the block it was handed out from. */
function BlockLine({ range, at }) {
  const [from, to] = range.split('-').map(Number)
  if (!(to > from)) return null
  const part = ((at - from) / (to - from)) * 100
  return (
    <div role="img" aria-label={`AS${at} in the block from AS${from} to AS${to}`}>
      <div className="relative h-14">
        <span className="absolute inset-x-0 top-1/2 h-8 -translate-y-1/2 rounded-lg bg-[repeating-linear-gradient(90deg,rgb(var(--ink-1-c)/0.22)_0_1px,transparent_1px_10px)]" />
        <span data-pop className="absolute top-0 h-14 w-1 -translate-x-1/2 rounded-full bg-[var(--cat-eng)] shadow-[0_0_24px_2px_var(--cat-eng)]" style={{ left: `${part}%` }} />
      </div>
      <p className="mt-2 flex justify-between text-sm tabular-nums text-ink-2"><span>AS{num(from).replace(/,/g, '')}</span><span>AS{num(to).replace(/,/g, '')}</span></p>
    </div>
  )
}

export function OwnerReport({ data }) {
  const d = data.data
  const [name, handle] = holder(d.holder)
  const live = d.announced === true || d.announced === 'true'
  return (
    <>
      <Lead verdict={live ? 'In use right now' : 'Not in use right now'} tone={live ? 'good' : 'warn'}><B>AS{d.resource}</B> belongs to <B>{ending(name)}</B>.</Lead>
      {d.block?.resource && <BlockLine range={d.block.resource} at={+d.resource} />}
      <Facts>
        <Fact label="Short name">{handle}</Fact>
        <Fact label="Handed out by">{d.block?.desc?.replace(/^Assigned by /, '')}</Fact>
        <Fact label="From the block">{d.block?.resource?.replace('-', ' to ')}</Fact>
        <Fact label="Checked">{d.query_endtime && shortDay(d.query_endtime)}</Fact>
        <Fact label="Connections" to={hrefFor('peeringdb', { asn: d.resource })}>Who it connects to</Fact>
      </Facts>
      <Note>An AS number stands for one network on the internet. {live ? 'This one tells the others which addresses it can reach.' : 'This one announces no addresses, so nobody can reach anything behind it.'}</Note>
    </>
  )
}

const Count = ({ n, children }) => (
  <p className="min-w-0">
    <span className="block text-[2.5rem] font-semibold leading-none tracking-tight tabular-nums text-ink-1 sm:text-[3.25rem]">{num(n)}</span>
    <span className="mt-2 block text-body text-ink-2">{children}</span>
  </p>
)

export function PeeringReport({ data }) {
  const d = data.data[0]
  const says = d.policy_general
  return (
    <>
      <Lead
        verdict={says === 'Open' ? 'Connects with everybody' : says === 'Selective' ? 'Chooses who it connects with' : says ? 'Connects with few' : null}
        tone={says === 'Open' ? 'good' : says === 'Selective' ? 'warn' : 'plain'}
        picture={d.logo && <Extra src={d.logo} className="border-[6px] border-transparent object-contain [&[data-op=up]]:border-white [&[data-op=up]]:bg-white h-16 w-16 shrink-0 rounded-2xl sm:h-20 sm:w-20" />}
      >
        <B>{d.name}</B> meets other networks in <B>{many(d.ix_count ?? 0, 'exchange point')}</B>.
      </Lead>
      <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
        <Count n={d.ix_count ?? 0}>exchange points</Count>
        <Count n={d.fac_count ?? 0}>data centres</Count>
        <Count n={d.info_prefixes4 ?? 0}>IPv4 blocks at most</Count>
        <Count n={d.info_prefixes6 ?? 0}>IPv6 blocks at most</Count>
      </div>
      <Facts>
        <Fact label="Network" to={hrefFor('bgpview', { asn: d.asn })}>AS{d.asn}</Fact>
        <Fact label="Also called">{d.aka || d.name_long}</Fact>
        <Fact label="Kind">{d.info_type}</Fact>
        <Fact label="Reach">{d.info_scope}</Fact>
        <Fact label="Traffic">{[d.info_traffic, d.info_ratio].filter(Boolean).join(', ')}</Fact>
        <Fact label="Rules" out={d.policy_url}>{d.policy_url ? `${says} policy` : says}</Fact>
        <Fact label="Website" out={d.website}>{d.website?.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</Fact>
        <Fact label="Status page" out={d.status_dashboard}>{d.status_dashboard?.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</Fact>
        <Fact label="Routing set">{d.irr_as_set}</Fact>
        <Fact label="Updated">{shortDay(d.updated)}</Fact>
      </Facts>
      {d.notes && <Part title="In their own words"><p className="max-w-3xl whitespace-pre-line text-pretty text-body leading-relaxed text-ink-2 [overflow-wrap:anywhere]">{d.notes.replace(/[*_#`]+/g, '').trim()}</p></Part>}
      <Out href={`https://www.peeringdb.com/net/${d.id}`}>Open on PeeringDB</Out>
    </>
  )
}

export function RangeReport({ data: d }) {
  const bits = +(d.cidr || '').split('/')[1]
  return (
    <>
      <Lead verdict={d.announced ? 'In use right now' : 'Not in use right now'} tone={d.announced ? 'good' : 'warn'}>
        <B>{d.ip}</B> {d.shortname ? <>is part of the network of <B>{ending(d.shortname)}</B></> : 'belongs to no network that is known'}.
      </Lead>
      <Facts>
        <Fact label="Network" to={d.asn && hrefFor('bgpview', { asn: d.asn })}>{d.asn && `AS${d.asn}`}</Fact>
        <Fact label="Range">{d.cidr}</Fact>
        <Fact label="Size">{bits > 0 && bits <= 32 && many(2 ** (32 - bits), 'address', 'addresses')}</Fact>
        <Fact label="Registered in">{d.country && <Country code={d.country} name={country(d.country)} />}</Fact>
        <Fact label="Place" to={hrefFor('ipwho', { ip: d.ip })}>Where it is</Fact>
      </Facts>
    </>
  )
}
