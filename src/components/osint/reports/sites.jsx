// Domains, their mail, and what others found out about them.
import { registered } from '../clue'
import { lookUp } from '../api'
import { hrefFor } from '../tools'
import { country, day, ending, holder, many, num, shortDay, span } from '../say'
import { AutoLoad, Bone, useAutoLoad } from '../../ui'
import { B, Fact, Facts, Lead, Note, Out, Part, Rows } from './parts'

/* ── Registration ── */
const LOCKS = [['delete', 'deletion'], ['transfer', 'a move'], ['update', 'changes']]
const ALARMS = { 'client hold': 'Switched off by its registrar', 'server hold': 'Switched off by the registry', 'redemption period': 'Not paid, about to be deleted', 'pending delete': 'About to be deleted', inactive: 'Points nowhere' }
const and = (list) => new Intl.ListFormat('en').format(list)

/* A life on one line: from the first day, past today, to the day it is paid until. */
function Life({ from, to }) {
  const now = Date.now()
  const [a, b] = [+new Date(from), +new Date(to)]
  if (!(b > a)) return null
  const part = Math.min(1, (now - a) / (b - a)) * 100
  return (
    <div>
      <div className="relative h-3 rounded-full bg-ink-1/10">
        <span data-grow="x" className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,var(--cat-sim),var(--accent))]" style={{ width: `${part}%` }} />
        <span data-pop className="absolute top-1/2 h-7 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-1" style={{ left: `${part}%` }} />
      </div>
      <div className="mt-4 flex items-start justify-between gap-6">
        <p className="text-sm text-ink-2"><span className="block text-body font-medium text-ink-1">{shortDay(from)}</span>registered</p>
        <p className="text-right text-sm text-ink-2"><span className="block text-body font-medium text-ink-1">{shortDay(to)}</span>{b > now ? `paid until then, ${span(now, b)} to go` : 'ran out'}</p>
      </div>
    </div>
  )
}

export function DomainReport({ data: d }) {
  const name = (d.unicodeName || d.ldhName || '').toLowerCase()
  const on = (what) => (d.events || []).find((e) => e.eventAction === what)?.eventDate
  const [from, to, changed] = [on('registration'), on('expiration'), on('last changed')]
  const registrar = (d.entities || []).find((e) => e.roles?.includes('registrar'))?.vcardArray?.[1]?.find((v) => v[0] === 'fn')?.[3]
  const servers = (d.nameservers || []).map((n) => n.ldhName?.toLowerCase()).filter(Boolean)
  const status = d.status || []
  const locks = LOCKS.filter(([k]) => status.some((s) => s.includes(`${k} prohibited`))).map(([, say]) => say)
  const alarm = Object.keys(ALARMS).find((k) => status.includes(k))
  const daysLeft = to ? (new Date(to) - Date.now()) / 86_400_000 : null
  const young = from && Date.now() - new Date(from) < 60 * 86_400_000
  return (
    <>
      <Lead
        verdict={alarm ? ALARMS[alarm] : daysLeft != null && daysLeft < 30 ? (daysLeft < 0 ? 'Ran out' : 'Runs out soon') : young ? 'Brand new' : from ? 'Registered and paid' : null}
        tone={alarm || daysLeft < 0 ? 'bad' : (daysLeft != null && daysLeft < 30) || young ? 'warn' : 'good'}
      >
        <B>{name}</B> {from ? <>has been registered for <B>{span(from)}</B>{registrar && <>, through <B>{ending(registrar)}</B></>}</> : <>is registered{registrar && <> through <B>{ending(registrar)}</B></>}</>}.
      </Lead>
      {from && to && <Life from={from} to={to} />}
      <Facts>
        {!(from && to) && <Fact label="Registered">{from && day(from)}</Fact>}
        {!(from && to) && <Fact label="Paid until">{to && day(to)}</Fact>}
        <Fact label="Last change">{changed && day(changed)}</Fact>
        <Fact label="Registrar">{registrar}</Fact>
        <Fact label="Signed (DNSSEC)">{d.secureDNS?.delegationSigned == null ? null : d.secureDNS.delegationSigned ? 'Yes, answers can be checked' : 'No'}</Fact>
        <Fact label="Locked against">{locks.length > 0 && and(locks)}</Fact>
        <Fact label="Mail" to={hrefFor('mxrecords', { domain: name })}>Who takes its mail</Fact>
      </Facts>
      {servers.length > 0 && (
        <Part title={many(servers.length, 'name server')} aside="They say which address the domain leads to">
          <ul className="grid gap-x-12 sm:grid-cols-2">{servers.map((s) => <li key={s} className="border-t border-line-strong py-3.5 text-body font-medium text-ink-1 [overflow-wrap:anywhere]">{s}</li>)}</ul>
        </Part>
      )}
    </>
  )
}

/* ── Mail servers ── */
const POST = [
  [/google(mail)?\.com$|\.psmtp\.com$/, 'Google'], [/outlook\.com$|\.mx\.microsoft$/, 'Microsoft'], [/protonmail\.ch$/, 'Proton'], [/zoho/, 'Zoho'], [/messagingengine\.com$/, 'Fastmail'],
  [/icloud\.com$/, 'Apple'], [/yandex/, 'Yandex'], [/pphosted\.com$|ppe-hosted\.com$/, 'Proofpoint'], [/mimecast/, 'Mimecast'], [/barracuda/, 'Barracuda'], [/amazonaws\.com$|awsapps\.com$/, 'Amazon'],
  [/cloudflare\.net$/, 'Cloudflare'], [/secureserver\.net$/, 'GoDaddy'], [/registrar-servers\.com$|privateemail\.com$/, 'Namecheap'], [/ovh\.(net|ca)$/, 'OVH'], [/gandi\.net$/, 'Gandi'], [/ionos|1and1|kundenserver/, 'IONOS'], [/mailgun\.org$/, 'Mailgun'], [/iphmx\.com$/, 'Cisco'], [/yahoodns\.net$/, 'Yahoo'], [/qq\.com$/, 'Tencent'], [/hostinger/, 'Hostinger'], [/improvmx\.com$/, 'ImprovMX'],
]
const ORDER = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth']

export function MailReport({ data, inputs, brief }) {
  const domain = inputs.domain
  const list = (data.Answer || []).filter((a) => a.type === 15).map((a) => {
    const [rank, host = ''] = a.data.split(/\s+/)
    return { rank: +rank, host: host.replace(/\.$/, '').toLowerCase(), ttl: a.TTL }
  }).sort((a, b) => a.rank - b.rank)
  const real = list.filter((s) => s.host)
  const by = [...new Set(real.map((s) => POST.find(([is]) => is.test(s.host))?.[1] || registered(s.host)))]
  const ranks = [...new Set(real.map((s) => s.rank))]
  if (!real.length) {
    return (
      <>
        <Lead verdict="No mail here" tone="warn"><B>{domain}</B> {list.length ? 'says that it takes no mail at all' : 'names no mail server'}.</Lead>
        <Note>{list.length ? 'Its owner has published that on purpose, so nobody can pretend to write from this domain. A message to it comes back.' : 'A message to it most likely comes back. If the domain is new, look again in an hour.'}</Note>
        <Facts><Fact label="The domain" to={hrefFor('rdap', { domain })}>When it was registered</Fact></Facts>
      </>
    )
  }
  return (
    <>
      <Lead verdict="Takes mail" tone="good">Mail for <B>{domain}</B> goes to <B>{and(by.slice(0, 2))}</B>{real.length > 1 && <>, to one of <B>{real.length} servers</B></>}.</Lead>
      <Part title={real.length === 1 ? 'The mail server' : 'In the order they are tried'}>
        <Rows
          brief={brief} list={real} unit={['server', 'servers']}
          render={(s) => (
            <li key={`${s.rank}${s.host}`} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1 py-4 sm:grid-cols-[6rem_minmax(0,1fr)_auto]">
              <span className="text-body font-medium" style={{ color: 'var(--hue-text)' }}>{ORDER[ranks.indexOf(s.rank)] || `No. ${ranks.indexOf(s.rank) + 1}`}</span>
              <span className="text-body font-medium text-ink-1 [overflow-wrap:anywhere]">{s.host}</span>
              <span className="col-start-2 text-sm text-ink-2 sm:col-start-3">kept {s.ttl >= 7200 ? many(Math.round(s.ttl / 3600), 'hour') : many(Math.max(1, Math.round(s.ttl / 60)), 'minute')}</span>
            </li>
          )}
        />
      </Part>
      <Facts>
        <Fact label="The domain" to={hrefFor('rdap', { domain })}>When it was registered</Fact>
        <Fact label="Its reputation" to={hrefFor('otx', { indicator: domain })}>Threat reports</Fact>
      </Facts>
    </>
  )
}

/* ── Scans ──
   Scanned pages are often harmful, so their addresses are shown as plain text
   and only the report on urlscan.io is a link. */
const SCANS = ['scan', 'scans']
export function ScanReport({ data, inputs, tool, brief }) {
  const what = inputs.query.replace(/^(page\.)?\w+:"?([^"\s]+)"?$/, '$2')
  const key = `scans|${inputs.query}`
  const most = Math.min(100, data.total)
  const feed = useAutoLoad({
    key,
    id: (r) => r._id,
    load: async ({ count }) => {
      if (!count) return { items: data.results, total: most }
      const more = await lookUp(tool, { ...inputs, size: Math.min(100, count + 20) })
      return { items: more.data.results.slice(count), total: most }
    },
  })
  const list = brief ? data.results.slice(0, 3) : feed.items
  const row = (r) => (
    <li key={r._id} className="flex items-center gap-4 py-4">
      <div className="min-w-0 flex-1">
        <p className="truncate text-body font-medium text-ink-1">{r.page?.title || r.page?.domain || 'A page without a title'}</p>
        <p className="mt-0.5 line-clamp-2 text-sm text-ink-2 [overflow-wrap:anywhere]">{r.task?.url}</p>
        <p className="mt-1.5 text-sm text-ink-2">{[shortDay(r.task?.time), country(r.page?.country), r.page?.asnname && holder(r.page.asnname)[0], r.page?.status && r.page.status !== '200' && `answered ${r.page.status}`].filter(Boolean).join(' · ')}</p>
      </div>
      <Out href={`https://urlscan.io/result/${r._id}/`}>Report</Out>
    </li>
  )
  return (
    <>
      <Lead><B>{data.has_more || data.total >= 10000 ? `More than ${num(data.total)}` : num(data.total)}</B> public {data.total === 1 ? 'scan has' : 'scans have'} come across <B>{what}</B>{data.search_date_limit_days && <> in the last {data.search_date_limit_days} days</>}.</Lead>
      <Part title="The newest scans" aside="Addresses are not links here, some of them are harmful">
        {brief ? <ul className="rep-rows">{list.map(row)}</ul> : (
          <AutoLoad feed={feed} as="ul" how="row" className="rep-rows" unit={SCANS} skeleton={<div className="space-y-3 py-5"><Bone className="h-4 w-1/3" /><Bone className="h-3.5 w-2/3" /></div>}>{list.map(row)}</AutoLoad>
        )}
      </Part>
    </>
  )
}

/* ── Threat reports ── */
export function ThreatReport({ data: d, brief }) {
  const reports = d.pulse_info?.pulses || []
  const count = d.pulse_info?.count ?? reports.length
  const famous = (d.validation || []).length > 0
  const tally = (list) => Object.entries(list.reduce((n, x) => ({ ...n, [x]: (n[x] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1])
  const families = tally(reports.flatMap((p) => (p.malware_families || []).map((f) => f.display_name || f)).filter(Boolean)).slice(0, 4).map(([n]) => n)
  const topics = tally(reports.flatMap((p) => p.tags || []).map((t) => t.toLowerCase())).slice(0, 6).map(([n]) => n)
  const years = tally(reports.map((p) => p.created?.slice(0, 4)).filter(Boolean)).sort((a, b) => a[0] - b[0])
  const most = Math.max(...years.map(([, n]) => n), 1)
  const short = /^[\da-f]{40,}$/i.test(d.indicator) ? `${d.indicator.slice(0, 12)}…` : d.indicator
  return (
    <>
      <Lead
        verdict={!count ? 'Nobody has reported it' : famous ? 'Reported, but also on a list of well-known sites' : 'Be careful with it'}
        tone={!count ? 'good' : famous ? 'warn' : 'bad'}
      >
        <B>{short}</B> {count ? <>is named in <B>{count >= 50 ? 'at least 50' : num(count)} threat {count === 1 ? 'report' : 'reports'}</B></> : 'is in no threat report'}.
      </Lead>
      <Note>
        {!count ? 'That is a good sign, not a promise: new attacks take a while to be reported.'
          : famous ? 'Big sites turn up in many reports, because attackers imitate them or link to them. That alone does not make this one dangerous.'
            : 'Security people have seen it in attacks. Don\u2019t open it, and don\u2019t type a password there.'}
      </Note>
      {!brief && years.length > 1 && (
        <Part title="When they were written">
          <div className="flex h-40 items-end gap-2 sm:gap-4" role="img" aria-label={years.map(([y, n]) => `${y}: ${n}`).join(', ')}>
            {years.map(([y, n]) => (
              <div key={y} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2 text-center text-sm tabular-nums text-ink-2">
                <span className="font-medium text-ink-1">{n}</span>
                <span data-grow className="mx-auto w-full max-w-16 rounded-t-lg bg-[var(--rose)]" style={{ height: `${(n / most) * 62}%`, opacity: 0.45 + 0.55 * (n / most) }} />
                <span>{y}</span>
              </div>
            ))}
          </div>
        </Part>
      )}
      <Facts>
        <Fact label="Network">{d.asn}</Fact>
        <Fact label="Country">{d.country_name}</Fact>
        <Fact label="Malware named">{families.join(', ')}</Fact>
        <Fact label="Often about">{topics.join(', ')}</Fact>
      </Facts>
      {reports.length > 0 && (
        <Part title="The reports" aside={count >= 50 ? 'The newest 50' : undefined}>
          <Rows
            list={reports} brief={brief} unit={['report', 'reports']}
            render={(p) => (
              <li key={p.id} className="flex items-center gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-body font-medium text-ink-1 [overflow-wrap:anywhere]">{p.name}</p>
                  <p className="mt-1 text-sm text-ink-2 [overflow-wrap:anywhere]">{[shortDay(p.created), p.author?.username && `by ${p.author.username}`, many(p.indicator_count ?? 0, 'address', 'addresses')].filter(Boolean).join(' · ')}</p>
                </div>
                <Out href={`https://otx.alienvault.com/pulse/${p.id}`}>Read</Out>
              </li>
            )}
          />
        </Part>
      )}
    </>
  )
}
