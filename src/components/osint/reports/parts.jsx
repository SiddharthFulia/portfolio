// What a report is made of. The answer comes first, as a sentence; then a
// picture of it, then the facts, then the long lists.
//
//   <Lead verdict="On the net now" tone="good"><B>AS13335</B> belongs to <B>Cloudflare</B>.</Lead>
//   <Facts><Fact label="Provider">…</Fact><Fact label="Network" to={hrefFor('bgpview', { asn })}>AS13335</Fact></Facts>
//   <Part title="Reports">…</Part>
//
// A fact without a value is left out. A fact with `to` is a clue itself: it opens
// the lookup that goes on from there.
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import WorldMap, { Dot, Pin } from '../../science/WorldMap'
import { AutoLoad, useReveal } from '../../ui'
import OutsidePicture from '../OutsidePicture'

const TONES = { good: 'var(--cat-game)', warn: 'var(--cat-ai)', bad: 'var(--rose)', plain: 'var(--text-3)' }

export const B = ({ children }) => <b className="font-semibold text-ink-1 [overflow-wrap:anywhere]">{children}</b>

export function Lead({ verdict, tone = 'plain', picture, children }) {
  return (
    <div className="flex items-start gap-5 sm:gap-7">
      {picture}
      <div className="min-w-0 flex-1">
        {verdict && (
          <p className="mb-3 flex items-center gap-2.5 text-body font-medium text-ink-1">
            <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: TONES[tone], boxShadow: `0 0 0 4px color-mix(in srgb, ${TONES[tone]} 22%, transparent)` }} />
            {verdict}
          </p>
        )}
        <h2 className="text-balance text-[clamp(1.5rem,1.1rem+1.6vw,2.25rem)] font-medium leading-[1.16] tracking-[-0.02em] text-ink-2">{children}</h2>
      </div>
    </div>
  )
}

/** A flag. A picture, because Windows has no flags in its fonts. */
export const Flag = ({ code, className = 'rep-flag' }) => (/^[a-z]{2}$/i.test(code || '')
  ? <OutsidePicture src={`https://flagcdn.com/${code.toLowerCase()}.svg`} className={className} /> : null)
export const BIG_FLAG = 'mt-1 aspect-[4/3] w-20 shrink-0 rounded-lg sm:w-28'
export const Country = ({ code, name }) => <span className="inline-flex items-center gap-2.5"><Flag code={code} />{name}</span>

export const Facts = ({ one, children }) => <dl className={`rep-facts ${one ? 'rep-facts-one' : ''}`}>{children}</dl>

export function Fact({ label, to, out, children }) {
  if (children == null || children === '' || children === false) return null
  const Icon = to ? ArrowRight : ArrowUpRight
  const link = 'rep-link'
  return (
    <div className="rep-fact">
      <dt>{label}</dt>
      <dd>
        {to ? <Link to={to} className={link}><span>{children}</span><Icon aria-hidden size={16} /></Link>
          : out ? <a href={out} target="_blank" rel="noopener noreferrer" className={link}><span>{children}</span><Icon aria-hidden size={16} /></a>
            : children}
      </dd>
    </div>
  )
}

export function Part({ title, aside, children }) {
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-xl font-semibold leading-tight tracking-tight text-ink-1">{title}</h3>
        {aside && <p className="text-sm text-ink-2">{aside}</p>}
      </div>
      {children}
    </section>
  )
}

export const Note = ({ children }) => <p className="max-w-2xl text-pretty text-body leading-relaxed text-ink-2">{children}</p>

/** A way out of the site. */
export function Out({ href, children }) {
  if (!/^https?:\/\//.test(href || '')) return null
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="rep-out">
      {children}<ArrowUpRight aria-hidden size={18} />
    </a>
  )
}

/** Where it is, on the Earth at night. */
export function PlaceMap({ lat, lng, label, hue = '#ffb454' }) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  return (
    <div data-theme="dark" className="overflow-hidden rounded-2xl bg-[#05060a]">
      <WorldMap look="night" focus={[lng, lat]} label={label}>
        <circle className="osint-ping" cx={lng + 180} cy={84 - lat} r="9" fill="none" stroke={hue} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <Pin at={[lng, lat]} hue={hue} size={10} active />
        <Dot at={[lng, lat]} size={4} stroke="#fff" />
      </WorldMap>
    </div>
  )
}

/** A bar from 0 to 1. */
export const Bar = ({ part, hue = 'var(--accent)' }) => (
  <span aria-hidden className="block h-2 overflow-hidden rounded-full bg-ink-1/10">
    <span data-grow="x" className="block h-full rounded-full" style={{ width: `${Math.max(1.5, Math.min(1, part) * 100)}%`, background: hue }} />
  </span>
)

/** A long list: the next rows come by themselves. In a report of several lookups only the first three. */
export function Rows({ list, brief, unit, step = 12, render }) {
  const feed = useReveal(list, { step, key: list })
  if (brief) return <ul className="rep-rows">{list.slice(0, 3).map(render)}</ul>
  return <AutoLoad feed={feed} as="ul" how="row" unit={unit} className="rep-rows">{feed.items.map(render)}</AutoLoad>
}
