// GitHub, and people who don't exist.
import { Star } from 'lucide-react'
import { Roll } from '../../redesign/motion'
import { hrefFor } from '../tools'
import { OutsidePicture } from '../../ui'
import { Initials } from '../pictures'
import { day, many, num, shortDay, span } from '../say'
import { B, Fact, Facts, Flag, Lead, Note, Out, Rows } from './parts'

const Figure = ({ n, children }) => <p><span className="block text-4xl font-semibold leading-none tracking-tight tabular-nums text-ink-1 sm:text-5xl">{num(n)}</span><span className="mt-2 block text-body text-ink-2">{children}</span></p>
const web = (s) => (!s ? null : /^https?:\/\//.test(s) ? s : `https://${s}`)
const bare = (s) => s?.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

export function GithubUserReport({ data: d }) {
  const team = d.type === 'Organization'
  return (
    <>
      <Lead picture={<OutsidePicture src={d.avatar_url} fallback={<Initials name={d.name || d.login} />} className={`h-20 w-20 shrink-0 sm:h-24 sm:w-24 ${team ? 'rounded-2xl' : 'rounded-full'}`} />}>
        <B>{d.name || d.login}</B> has been on GitHub for <B>{span(d.created_at)}</B>.
      </Lead>
      {d.bio && <Note>{d.bio}</Note>}
      <div className="flex flex-wrap gap-x-14 gap-y-7">
        <Figure n={d.followers}>{d.followers === 1 ? 'follower' : 'followers'}</Figure>
        <Figure n={d.public_repos}>public {d.public_repos === 1 ? 'repository' : 'repositories'}</Figure>
        {!team && <Figure n={d.following}>followed</Figure>}
      </div>
      <Facts>
        <Fact label="User name">@{d.login}</Fact>
        <Fact label="Works at">{d.company}</Fact>
        <Fact label="Place given" to={d.location && hrefFor('nominatim', { query: d.location })}>{d.location}</Fact>
        <Fact label="Website" out={web(d.blog)}>{bare(d.blog)}</Fact>
        <Fact label="On X" out={d.twitter_username && `https://x.com/${d.twitter_username}`}>{d.twitter_username && `@${d.twitter_username}`}</Fact>
        <Fact label="Joined">{day(d.created_at)}</Fact>
        <Fact label="Last change">{shortDay(d.updated_at)}</Fact>
      </Facts>
      <Out href={d.html_url}>Open on GitHub</Out>
    </>
  )
}

export function GithubRepoReport({ data: d }) {
  const quiet = Date.now() - new Date(d.pushed_at) > 365 * 86_400_000
  return (
    <>
      <Lead
        verdict={d.archived ? 'Closed, nobody works on it any more' : quiet ? `Quiet for ${span(d.pushed_at)}` : 'Being worked on'} tone={d.archived ? 'plain' : quiet ? 'warn' : 'good'}
        picture={<OutsidePicture src={d.owner?.avatar_url} fallback={<Initials name={d.owner?.login} />} className="h-16 w-16 shrink-0 rounded-2xl sm:h-20 sm:w-20" />}
      >
        <B>{d.name}</B>{d.description ? <>: {d.description}</> : <> by <B>{d.owner?.login}</B>.</>}
      </Lead>
      <p className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Star aria-hidden className="h-12 w-12 fill-[var(--cat-ai)] text-[var(--cat-ai)] sm:h-14 sm:w-14" strokeWidth={1} />
        <span className="text-6xl font-semibold leading-none tracking-tight text-ink-1 sm:text-7xl"><Roll value={num(d.stargazers_count)} /></span>
        <span className="text-body text-ink-2">people starred it</span>
      </p>
      <Facts>
        <Fact label="Written in">{d.language}</Fact>
        <Fact label="Copied">{many(d.forks_count, 'time')}</Fact>
        <Fact label="Open issues">{num(d.open_issues_count)}</Fact>
        <Fact label="License">{d.license?.name}</Fact>
        <Fact label="Last change">{shortDay(d.pushed_at)}</Fact>
        <Fact label="Began">{day(d.created_at)}</Fact>
        <Fact label="Owner" to={d.owner && hrefFor('github-user', { user: d.owner.login })}>@{d.owner?.login}</Fact>
        <Fact label="Website" out={web(d.homepage)}>{bare(d.homepage)}</Fact>
        <Fact label="Topics">{d.topics?.length > 0 && d.topics.join(', ')}</Fact>
        <Fact label="Copy of" out={d.parent?.html_url}>{d.parent?.full_name}</Fact>
      </Facts>
      <Out href={d.html_url}>Open on GitHub</Out>
    </>
  )
}

/* ── Made up ── */
const full = (p) => `${p.name.first} ${p.name.last}`
const lives = ({ location: l }) => `${l.street.name} ${l.street.number}, ${l.postcode} ${l.city}, ${l.country}`

export function PersonReport({ data }) {
  const list = data.results
  const [p] = list
  if (list.length > 1) {
    return (
      <>
        <Lead verdict="All made up" tone="plain"><B>{list.length} people</B> who don’t exist.</Lead>
        <Rows
          list={list} unit={['person', 'people']}
          render={(q) => <li key={q.login.uuid} className="flex items-center gap-5 py-4"><OutsidePicture src={q.picture.large} loading="lazy" fallback={<Initials name={full(q)} />} className="h-16 w-16 shrink-0 rounded-full" /><div className="min-w-0"><p className="flex items-center gap-2.5 text-lg font-medium text-ink-1"><Flag code={q.nat} />{full(q)}, {q.dob.age}</p><p className="mt-0.5 text-body text-ink-2 [overflow-wrap:anywhere]">{lives(q)}</p><p className="text-body text-ink-2 [overflow-wrap:anywhere]">{q.email}</p></div></li>}
        />
      </>
    )
  }
  return (
    <>
      <Lead verdict="Made up" tone="plain"><B>{full(p)}</B>, {p.dob.age}, from <B>{p.location.city}</B> doesn’t exist.</Lead>
      <div data-theme="dark" className="osint-id">
        <OutsidePicture src={p.picture.large} alt="The portrait of the made-up person" fallback={<Initials name={full(p)} />} className="h-32 w-28 shrink-0 rounded-xl object-cover sm:h-44 sm:w-36" />
        <div className="min-w-0">
          <p className="text-2xl font-semibold leading-tight tracking-tight text-ink-1 sm:text-3xl">{full(p)}</p>
          <p className="mt-2 flex items-center gap-2.5 text-body text-ink-2"><Flag code={p.nat} />{p.location.country}</p>
          <p className="mt-5 text-sm text-ink-2">Born</p>
          <p className="text-body font-medium tabular-nums text-ink-1">{day(p.dob.date)}</p>
          {p.id?.value && <><p className="mt-3 text-sm text-ink-2">Number</p><p className="text-body font-medium tabular-nums text-ink-1">{p.id.value}</p></>}
        </div>
      </div>
      <Facts>
        <Fact label="Address">{lives(p)}</Fact>
        <Fact label="Mail">{p.email}</Fact>
        <Fact label="Phone">{[p.phone, p.cell].filter(Boolean).join(', ')}</Fact>
        <Fact label="User name">{p.login.username}</Fact>
        <Fact label="Password">{p.login.password}</Fact>
        <Fact label="Clock">{p.location.timezone.description}</Fact>
      </Facts>
      <Note>For testing forms and filling designs. The mail address goes nowhere and the street may not exist.</Note>
    </>
  )
}
