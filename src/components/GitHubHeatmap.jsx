import { useState, useEffect } from 'react'
import { get } from '../api/request'
import { ENDPOINTS } from '../api/endpoints'
import ThinkOrb from './loaders/ThinkOrb'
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

// The owner's own figure: the public API cannot see private repos.
const PRIVATE_REPOS = 12

const GitHubHeatmap = ({ username = 'Sid-passion' }) => {
  const [contributions, setContributions] = useState(null)
  const [profile, setProfile] = useState(null)
  const [repos, setRepos] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ total: 0, streak: 0, best: 0 })

  useEffect(() => {
    setLoading(true)
    // Fire all three in parallel and only clear `loading` when everything
    // resolves so the ThinkOrb has a real story to tell.
    Promise.allSettled([
      get(ENDPOINTS.GITHUB_CONTRIBUTIONS, { user: username, year: 'last' })
        .then(d => {
          if (d?.contributions) {
            setContributions(d.contributions)
            const flat = d.contributions.flat ? d.contributions.flat() : Object.values(d.contributions).flat()
            let total = 0, streak = 0, curStreak = 0, best = 0
            const days = Array.isArray(flat) ? flat : []
            days.forEach(day => {
              const count = day?.count ?? day ?? 0
              total += count
              if (count > 0) { curStreak++; streak = Math.max(streak, curStreak) } else curStreak = 0
              best = Math.max(best, count)
            })
            setStats({ total, streak, best })
          }
        }),
      get(ENDPOINTS.GITHUB_USER, { user: username })
        .then(d => setProfile(d)),
      get(ENDPOINTS.GITHUB_REPOS, { user: username, sort: 'updated', per_page: 6 })
        .then(d => { if (Array.isArray(d)) setRepos(d) }),
    ]).finally(() => setLoading(false))
  }, [username])

  // Cell colours derive from theme tokens (--cat-game = the emerald category
  // hue) so the heatmap reads correctly on both dark and paper backgrounds —
  // low counts are translucent washes, the top band is the full hue.
  const getColor = (count) => {
    if (!count || count === 0) return 'var(--line)'
    if (count <= 2) return 'color-mix(in srgb, var(--cat-game) 30%, transparent)'
    if (count <= 5) return 'color-mix(in srgb, var(--cat-game) 55%, transparent)'
    if (count <= 10) return 'color-mix(in srgb, var(--cat-game) 80%, transparent)'
    return 'var(--cat-game)'
  }

  const weeks = toWeeks(contributions)
  const publicRepos = profile?.public_repos || 0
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

  if (loading && !profile && !contributions) {
    return (
      <div className="py-10 flex justify-center">
        <ThinkOrb state="searching" label="Fetching GitHub activity…" />
      </div>
    )
  }

  if (!profile && !contributions && !repos.length) {
    return (
      <p className="py-10 text-center text-[13px] text-ink-3">
        GitHub is not answering right now.{' '}
        <a href={`https://github.com/${username}`} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
          Open @{username} on GitHub
        </a>
      </p>
    )
  }

  return (
    <div className="space-y-5">
      {/* Profile header */}
      {profile && (
        <div className="flex items-center gap-4 min-w-0">
          <img src={profile.avatar_url} alt={username} className="w-14 h-14 rounded-full border border-line-strong shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <a href={profile.html_url} target="_blank" rel="noopener noreferrer" className="text-ink-1 font-semibold text-base hover:text-accent transition-colors break-words">
                {profile.name || username}
              </a>
              <span className="text-[13px] text-ink-3">@{username}</span>
            </div>
            {profile.bio && <p className="text-ink-2 text-[13px] mt-0.5 break-words">{profile.bio}</p>}
            <div className="flex flex-wrap gap-3 mt-1">
              <span className="text-[13px]"><span className="text-ink-1 font-semibold">{publicRepos + PRIVATE_REPOS}</span> <span className="text-ink-3">{publicRepos > 0 ? `repos (${PRIVATE_REPOS} private)` : 'private repos'}</span></span>
              {/* The API answers 0 when it has no count to show, so a 0 is left out. */}
              {profile.followers > 0 && <span className="text-[13px]"><span className="text-ink-1 font-semibold">{profile.followers}</span> <span className="text-ink-3">followers</span></span>}
              {profile.following > 0 && <span className="text-[13px]"><span className="text-ink-1 font-semibold">{profile.following}</span> <span className="text-ink-3">following</span></span>}
            </div>
          </div>
        </div>
      )}

      {/* Stats badges — hidden until the contributions payload has actually
          landed, so we never show a row of zeros over an empty heatmap. */}
      {contributions && (
        <div className="flex flex-wrap gap-3">
          {[
            { n: stats.total, label: 'Contributions' },
            { n: stats.streak, label: 'Longest Streak' },
            { n: stats.best, label: 'Best Day' },
            // only once the profile is in, or the total would be the private repos alone
            ...(profile ? [{ n: publicRepos + PRIVATE_REPOS, label: publicRepos > 0 ? 'Repositories' : 'Private repos' }] : []),
          ].map(s => (
            <div key={s.label} className="px-4 py-2.5 rounded-xl border border-line bg-ink-1/[0.03]">
              <div className="font-bold text-lg leading-none text-ink-1 tabular-nums"><Roll value={s.n} /></div>
              <div className="text-[11px] uppercase tracking-wider text-ink-3 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Heatmap */}
      {weeks.length > 0 && (
        <div>
          <div className="text-[12px] text-ink-3 mb-2">Contribution Activity (last year)</div>
          <div className="overflow-x-auto pb-2">
            <Draw on={contributions}>
            <div className="flex gap-[2px]" style={{ minWidth: 700 }}>
              {weeks.map((week, wi) => (
                <div key={wi} data-pop className="flex flex-col gap-[2px]">
                  {week.map((day, di) => (
                    <div key={di} className="rounded-sm" style={{ width: 11, height: 11, background: day ? getColor(day.count) : 'transparent' }}
                      title={day ? `${day.date}: ${day.count} contribution${day.count === 1 ? '' : 's'}` : undefined} />
                  ))}
                </div>
              ))}
            </div>
            </Draw>
          </div>
          <div className="flex items-center gap-1 mt-1.5">
            <span className="text-[11px] text-ink-3 mr-1">Less</span>
            {[0, 2, 5, 10, 15].map(n => (
              <div key={n} className="rounded-sm" style={{ width: 10, height: 10, background: getColor(n) }} />
            ))}
            <span className="text-[11px] text-ink-3 ml-1">More</span>
          </div>
        </div>
      )}

      {/* Recent repos */}
      {repos.length > 0 && (
        <div>
          <div className="text-[12px] text-ink-3 mb-2">Recent Repositories</div>
          <Arrive watch={repos}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {repos.filter(r => !r.fork).slice(0, 6).map(r => (
              <a key={r.id} href={r.html_url} target="_blank" rel="noopener noreferrer"
                className="min-w-0 p-3.5 bg-ink-1/[0.03] border border-line rounded-xl hover:border-line-strong transition-colors">
                <div className="flex items-center gap-2 mb-1 min-w-0">
                  <span className="text-ink-1 text-[13px] font-semibold break-words min-w-0">{r.name}</span>
                  {r.private && <span className="text-[10px] border border-line text-ink-3 px-1.5 py-0.5 rounded shrink-0">Private</span>}
                </div>
                {r.description && <p className="text-ink-2 text-[12px] leading-snug break-words">{r.description}</p>}
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  {r.language && (
                    <span className="flex items-center gap-1.5 text-[12px] text-ink-2">
                      <span className="w-2 h-2 rounded-full" style={{ background: LANG_COLORS[r.language] || 'var(--text-3)' }} />
                      {r.language}
                    </span>
                  )}
                  {r.stargazers_count > 0 && <span className="text-[12px] text-ink-3">★ {r.stargazers_count}</span>}
                  {r.forks_count > 0 && <span className="text-[12px] text-ink-3">⑂ {r.forks_count}</span>}
                </div>
              </a>
            ))}
          </div>
          </Arrive>
        </div>
      )}
    </div>
  )
}

export default GitHubHeatmap
