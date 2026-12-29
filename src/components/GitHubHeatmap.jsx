import { useEffect, useMemo, useState } from 'react'
import { ArrowUpOutlined, ForkOutlined, StarFilled } from '@ant-design/icons'
import { get } from '../api/request'
import { ENDPOINTS } from '../api/endpoints'
import { Arrive, Draw, Roll } from './redesign/motion'

// All three upstream calls (api.github.com + github-contributions-api.jogruber.de)
// are routed through our BE proxy so the user agent never sees those hostnames
// in DevTools. BE adds a User-Agent (GitHub rejects requests without one) and
// caches responses for 10 min, which also dodges the 60-req/h unauth rate limit.
// The API returns one flat list of days. The grid draws a column per week,
// Sunday on top, so the first week is padded to its weekday.
const toWeeks = (days) => {
  if (!Array.isArray(days) || !days.length) return []
  const cells = [...Array(new Date(days[0].date).getUTCDay()).fill(null), ...days]
  return Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7))
}
// Before the answer is in: the same grid, empty, so nothing moves when it comes.
const EMPTY_YEAR = Array.from({ length: 53 }, () => Array(7).fill({}))

// The owner's own figure: the public API cannot see private repos.
const PRIVATE_REPOS = 12

// Cell colours derive from theme tokens (--cat-game = the emerald category
// hue) so the heatmap reads correctly on both dark and paper backgrounds —
// low counts are translucent washes, the top band is the full hue.
const BANDS = [[0, 'rgb(var(--ink-1-c) / 0.08)'], [2, 'color-mix(in srgb, var(--cat-game) 30%, transparent)'], [5, 'color-mix(in srgb, var(--cat-game) 55%, transparent)'], [10, 'color-mix(in srgb, var(--cat-game) 80%, transparent)'], [Infinity, 'var(--cat-game)']]
const colorOf = (count = 0) => BANDS.find(([most]) => count <= most)[1]

// Language dots mapped onto the site's category hues (theme tokens), not
// GitHub's hex palette — keeps light mode legible and greps clean.
const LANG_COLORS = {
  JavaScript: 'var(--cat-ai)',
  TypeScript: 'var(--cat-eng)',
  Python: 'var(--cat-sim)',
  HTML: 'var(--rose)',
  CSS: 'var(--fuchsia)',
  Java: 'var(--cat-ai)',
  'C++': 'var(--cat-tool)',
  Go: 'var(--cat-eng)',
  Rust: 'var(--accent)',
  Shell: 'var(--cat-game)',
}

const readable = (date, options) => new Date(date).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options })
const sayDay = ({ date, count }) => `${count || 'No'} contribution${count === 1 ? '' : 's'} on ${readable(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`

// The picture comes from GitHub, which can fail or never answer: the initials
// stand there from the start and the picture fades in over them once it is there.
function Avatar({ src, name }) {
  const [shown, setShown] = useState(null)
  const initials = name.split(/[\s-]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
  return (
    <span aria-hidden className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--cat-game)_24%,rgb(var(--surface-1-c)))] text-lg font-semibold">
      {initials}
      {src && <img src={src} alt="" onLoad={() => setShown(src)} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${shown === src ? 'opacity-100' : 'opacity-0'}`} />}
    </span>
  )
}

// A row of weeks. The month stands over the week it begins in.
function Weeks({ weeks, name, onPoint }) {
  const months = weeks.map((week) => week.find((d) => d?.date)?.date.slice(0, 7))
  return (
    <div className="grid min-w-0 gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`, flex: `${weeks.length} 1 0%` }} role="img" aria-label={name} onPointerOver={onPoint} onPointerDown={onPoint}>
      {weeks.map((week, i) => {
        // Not when the next month follows at once: the two names would touch.
        const starts = months[i] && months[i] !== months[i - 1] && months[i + 2] === months[i]
        return (
          <div key={i} data-pop className="min-w-0 space-y-[3px]">
            <span className="block h-6 w-0 whitespace-nowrap text-sm text-ink-2">{starts && readable(`${months[i]}-01`, { month: 'short' })}</span>
            {week.map((day, j) => (
              <i key={j} data-day={day?.date ? sayDay(day) : undefined} className="block aspect-square rounded-[22%] transition-transform duration-150 hover:scale-150" style={{ background: day ? colorOf(day.count) : 'transparent' }} />
            ))}
          </div>
        )
      })}
    </div>
  )
}

const GitHubHeatmap = ({ username = 'Sid-passion' }) => {
  const [contributions, setContributions] = useState(null)
  const [profile, setProfile] = useState(null)
  const [repos, setRepos] = useState([])
  const [failed, setFailed] = useState(false)
  const [pointed, setPointed] = useState(null)

  useEffect(() => {
    let here = true
    get(ENDPOINTS.GITHUB_CONTRIBUTIONS, { user: username, year: 'last' })
      .then((d) => { if (here) d?.contributions?.length ? setContributions(d.contributions) : setFailed(true) }, () => here && setFailed(true))
    get(ENDPOINTS.GITHUB_USER, { user: username }).then((d) => here && setProfile(d), () => {})
    get(ENDPOINTS.GITHUB_REPOS, { user: username, sort: 'updated', per_page: 6 }).then((d) => { if (here && Array.isArray(d)) setRepos(d) }, () => {})
    return () => { here = false }
  }, [username])

  const { weeks, total, streak, best } = useMemo(() => {
    let total = 0, streak = 0, run = 0, best = null
    for (const day of contributions ?? []) {
      total += day.count
      run = day.count > 0 ? run + 1 : 0
      streak = Math.max(streak, run)
      if (!best || day.count > best.count) best = day
    }
    return { weeks: contributions ? toWeeks(contributions) : EMPTY_YEAR, total, streak, best }
  }, [contributions])

  const url = profile?.html_url ?? `https://github.com/${username}`
  const publicRepos = profile?.public_repos || 0
  const half = Math.ceil(weeks.length / 2)
  const point = (e) => { const say = e.target.dataset?.day; if (say) setPointed(say) }
  const facts = [
    [streak, 'days, the longest streak'],
    [best?.count, 'on the busiest day'],
    [publicRepos + PRIVATE_REPOS, publicRepos ? `repositories, ${PRIVATE_REPOS} private` : 'private repositories'],
    // The API answers 0 when it has no count to show, so a 0 is left out.
    ...(profile?.followers > 0 ? [[profile.followers, 'followers']] : []),
    ...(profile?.following > 0 ? [[profile.following, 'following']] : []),
  ]
  const own = repos.filter((r) => !r.fork).slice(0, 6)

  return (
    <section aria-label="GitHub contributions" className="rounded-3xl bg-surface-1 p-5 sm:p-9">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-7">
        <div>
          <p className="min-h-[1em] font-serif text-6xl italic leading-none text-grad sm:text-8xl">{contributions ? <Roll value={total.toLocaleString('en-US')} /> : failed ? 'GitHub' : 'One year'}</p>
          <h2 className="mt-3 text-h3 font-semibold">{failed ? 'is not answering right now' : contributions ? 'contributions on GitHub in one year' : 'of contributions on GitHub'}</h2>
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer" className="group flex min-h-[56px] min-w-0 items-center gap-4">
          <Avatar src={profile?.avatar_url} name={username} />
          <span className="min-w-0">
            <span className="block break-words text-lg font-semibold transition-colors group-hover:text-accent">
              {username} <ArrowUpOutlined aria-hidden className="rotate-45 text-[0.7em]" />
            </span>
            {profile?.bio && <span className="block break-words text-[15px] text-ink-2">{profile.bio}</span>}
          </span>
        </a>
      </div>

      {!failed && (
        <>
          {/* Phones get the year in two halves, one below the other. */}
          <Draw on={contributions}>
            <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:gap-[3px]" onPointerLeave={(e) => e.pointerType === 'mouse' && setPointed(null)}>
              <Weeks weeks={weeks.slice(0, half)} onPoint={point} name={contributions ? `${total} contributions in a year, first half` : 'Waiting for GitHub'} />
              <Weeks weeks={weeks.slice(half)} onPoint={point} name="Second half of the year" />
            </div>
          </Draw>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 text-[15px] text-ink-2">
            <p className="min-h-[1.5em]">{pointed ?? (best ? `Busiest: ${sayDay(best).replace(' contributions on', ' on')}` : 'Asking GitHub')}</p>
            <p className="flex items-center gap-1.5">
              <span className="mr-1">Less</span>
              {BANDS.map(([most, color]) => <i key={most} className="h-3.5 w-3.5 rounded-[4px]" style={{ background: color }} />)}
              <span className="ml-1">More</span>
            </p>
          </div>
          {/* Here from the start, so the page below does not move. */}
          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 sm:flex sm:flex-wrap sm:gap-x-12">
            {facts.map(([n, label], i) => (
              <div key={i} className="flex flex-col-reverse justify-end gap-0.5">
                <dt className="text-[15px] text-ink-2">{label}</dt>
                <dd className="text-3xl font-semibold tabular-nums">{contributions ? <Roll value={n} /> : '\u2007'}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      {own.length > 0 && (
        <Arrive watch={repos}>
          <ul className="mt-9 grid grid-cols-1 gap-x-10 border-t border-line sm:grid-cols-2">
            {own.map((r) => (
              <li key={r.id} className="border-b border-line">
                <a href={r.html_url} target="_blank" rel="noopener noreferrer" className="group block min-w-0 py-4">
                  <span className="break-words text-lg font-semibold transition-colors group-hover:text-accent">{r.name}</span>
                  {r.private && <span className="ml-2 text-sm text-ink-2">Private</span>}
                  {r.description && <p className="mt-1 break-words text-[15px] leading-snug text-ink-2">{r.description}</p>}
                  <p className="mt-2 flex flex-wrap items-center gap-4 text-sm text-ink-2">
                    {r.language && (
                      <span className="flex items-center gap-2">
                        <i className="h-2.5 w-2.5 rounded-full" style={{ background: LANG_COLORS[r.language] || 'rgb(var(--ink-3-c))' }} />{r.language}
                      </span>
                    )}
                    {r.stargazers_count > 0 && <span><StarFilled aria-label="Stars" /> {r.stargazers_count}</span>}
                    {r.forks_count > 0 && <span><ForkOutlined aria-label="Forks" /> {r.forks_count}</span>}
                  </p>
                </a>
              </li>
            ))}
          </ul>
        </Arrive>
      )}
    </section>
  )
}

export default GitHubHeatmap
