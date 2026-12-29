// What statistics say about a first name.
import { country, inside, num } from '../say'
import { B, BIG_FLAG, Bar, Country, Flag, Lead, Note } from './parts'

const nice = (name = '') => name.replace(/^\p{L}/u, (c) => c.toUpperCase())
const base = (n) => <Note>Counted from {num(n)} {n === 1 ? 'person' : 'people'} with this name. It says nothing about the one you have in mind.</Note>

/* A hundred people called that. */
export function GenderReport({ data }) {
  const woman = data.gender === 'female'
  const part = Math.round(data.probability * 100)
  const hue = woman ? 'var(--cat-tool)' : 'var(--cat-eng)'
  return (
    <>
      <Lead>{part === 100 ? 'Everybody' : <B>{part} of 100</B>} {part === 100 ? '' : 'people '}called <B>{nice(data.name)}</B> {part === 1 ? 'is a' : 'are'} <B>{woman ? 'women' : 'men'}</B>.</Lead>
      <div role="img" aria-label={`${part} of 100 are ${woman ? 'women' : 'men'}`} className="grid max-w-2xl grid-cols-[repeat(20,minmax(0,1fr))] gap-1 sm:gap-1.5">
        {Array.from({ length: 100 }, (_, i) => (
          <svg key={i} viewBox="0 0 20 30" aria-hidden data-pop style={{ color: i < part ? hue : 'rgb(var(--ink-1-c) / 0.18)' }}>
            <circle cx="10" cy="7" r="5.5" fill="currentColor" /><path d="M1 30c0-9 3-14 9-14s9 5 9 14z" fill="currentColor" />
          </svg>
        ))}
      </div>
      {base(data.count)}
    </>
  )
}

export function AgeReport({ data }) {
  const at = Math.min(100, data.age)
  return (
    <>
      <Lead>People called <B>{nice(data.name)}</B> are about <B>{data.age} years</B> old.</Lead>
      <div role="img" aria-label={`${data.age} on a line from 0 to 100`} className="pt-12">
        <div className="relative h-10 rounded-lg bg-[repeating-linear-gradient(90deg,rgb(var(--ink-1-c)/0.28)_0_1px,transparent_1px_1%)]">
          <span data-grow="x" className="absolute inset-y-0 left-0 rounded-l-lg bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--cat-tool)_45%,transparent))]" style={{ width: `${at}%` }} />
          <span data-pop className="absolute -top-2 h-14 w-1 -translate-x-1/2 rounded-full bg-[var(--cat-tool)]" style={{ left: `${at}%` }} />
          <span className="absolute -top-11 -translate-x-1/2 text-2xl font-semibold tabular-nums text-ink-1" style={{ left: `clamp(1.5rem, ${at}%, calc(100% - 1.5rem))` }}>{data.age}</span>
        </div>
        <p className="mt-2 flex justify-between text-sm tabular-nums text-ink-2">{[0, 20, 40, 60, 80, 100].map((n) => <span key={n}>{n}</span>)}</p>
      </div>
      {base(data.count)}
    </>
  )
}

export function OriginReport({ data }) {
  const [top] = data.country
  const pct = (p) => `${p < 0.01 ? 'under 1' : Math.round(p * 100)}%`
  return (
    <>
      <Lead picture={<Flag code={top.country_id} className={BIG_FLAG} />}>{top.probability >= 0.5
        ? <>Somebody called <B>{nice(data.name)}</B> is most likely from <B>{inside(top.country_id)}</B>.</>
        : <><B>{nice(data.name)}</B> is at home in many countries, most of all in <B>{inside(top.country_id)}</B>.</>}</Lead>
      <ul className="space-y-6">
        {data.country.map((c) => (
          <li key={c.country_id}>
            <p className="mb-2.5 flex items-center justify-between gap-4 text-body"><span className="font-medium text-ink-1"><Country code={c.country_id} name={country(c.country_id)} /></span><span className="tabular-nums text-ink-2">{pct(c.probability)}</span></p>
            <Bar part={c.probability} hue="var(--cat-tool)" />
          </li>
        ))}
      </ul>
      {base(data.count)}
    </>
  )
}
