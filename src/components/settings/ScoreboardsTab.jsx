// Settings → Scoreboards tab: what stands on the boards of the games.
//
//   • Left:  every game with a board, with a search. Under it its lists, each with
//            how many are on it, how many this week, and the best one.
//   • Right: the newest scores of all games, of one game, or one list from the
//            top. Each line can be taken away, after a question.
//
// Nobody is named here: a player is a figure and a number.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Input, Modal } from 'antd'
import { DeleteOutlined, ReloadOutlined, SearchOutlined, TrophyOutlined } from '@ant-design/icons'
import { adminScoreboards, adminScoreboardLines, adminScoreboardRemove } from '../../api/ai'
import { notice } from '../../lib/notice'
import { GAMES_BY_SLUG } from '../arcade/gameRegistry'
import { BOARDS, nameOf, sayValue } from '../arcade/scoreboard/boards'
import Portrait from '../arcade/scoreboard/Portrait'
import { Bone, Button } from '../ui'
import '../../styles/picked.css'

const titleOf = (game) => GAMES_BY_SLUG[game]?.title ?? game
const valueOf = (game, v) => (BOARDS[game] ? sayValue(BOARDS[game], v) : v.toLocaleString())
const levelOf = (game, level) => { const l = BOARDS[game]?.levels?.find((x) => x.key === level); return l?.name ?? l?.label ?? level }
const listName = ({ game, difficulty, level }) => [level && levelOf(game, level), difficulty].filter(Boolean).join(', ') || 'All'
const when = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const count = (n, one, many) => `${n.toLocaleString()} ${n === 1 ? one : many}`
const same = (a, b) => a?.game === b?.game && a?.difficulty === b?.difficulty && a?.level === b?.level

export default function ScoreboardsTab() {
  const [all, setAll] = useState(null) // { games, lists }
  const [err, setErr] = useState('')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState(null) // { game, difficulty, level }, only { game }, or null for the newest of all
  const [page, setPage] = useState(null) // { lines, more }
  const [busy, setBusy] = useState(false)
  const linesRef = useRef(null)

  const loadAll = useCallback(async () => {
    const { data, error } = await adminScoreboards()
    setErr(error ?? '')
    if (data) setAll(data)
  }, [])
  useEffect(() => { loadAll() }, [loadAll])

  const asked = useRef(0)
  const loadLines = useCallback(async (offset = 0) => {
    const mine = ++asked.current
    setBusy(true)
    const { data, error } = await adminScoreboardLines({ ...picked, offset })
    if (mine !== asked.current) return // another list was picked meanwhile
    setBusy(false)
    if (error) { setErr(error); return }
    setPage((old) => ({ more: data.more, lines: offset && old ? [...old.lines, ...data.lines] : data.lines }))
  }, [picked])
  useEffect(() => { setPage(null); loadLines() }, [loadLines])

  const games = useMemo(() => {
    const of = (game) => (all?.lists ?? []).filter((l) => l.game === game)
    return (all?.games ?? []).map((game) => ({ game, title: titleOf(game), lists: of(game), lines: of(game).reduce((n, l) => n + l.lines, 0) }))
      .sort((a, b) => b.lines - a.lines || a.title.localeCompare(b.title))
  }, [all])
  const found = games.filter((g) => g.title.toLowerCase().includes(query.trim().toLowerCase()))
  const played = found.filter((g) => g.lines), idle = found.filter((g) => !g.lines)

  const pick = (list) => {
    setPicked((now) => (same(now, list) ? null : list))
    // On a phone the lines stand below the games.
    if (window.matchMedia('(max-width: 1023px)').matches) requestAnimationFrame(() => linesRef.current?.scrollIntoView({ block: 'start' }))
  }
  const remove = (line) => Modal.confirm({
    title: `Remove ${nameOf(line.figure)} ${line.number} from ${titleOf(line.game)}?`,
    content: `${listName(line)}, best ${valueOf(line.game, line.best)}. This player's place this week and of all time in this list is gone, and it can't be brought back.`,
    okText: 'Remove',
    okButtonProps: { danger: true, className: '!min-h-[44px]' },
    cancelButtonProps: { className: '!min-h-[44px]' },
    cancelText: 'Keep it',
    autoFocusButton: 'cancel',
    centered: true,
    onOk: async () => {
      const { error } = await adminScoreboardRemove(line.id)
      if (error) { notice.error(error); return }
      notice.success(`${nameOf(line.figure)} ${line.number} is off the list`)
      setPage((old) => ({ ...old, lines: old.lines.filter((l) => l.id !== line.id) }))
      loadAll()
    },
  })

  const total = games.reduce((n, g) => n + g.lines, 0)
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-line bg-bg/60 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink-1"><TrophyOutlined aria-hidden />Scoreboards of the games</h2>
          <p className="mt-1 text-sm text-ink-2">
            {all ? `${count(total, 'line', 'lines')} in ${count(games.filter((g) => g.lines).length, 'game', 'games')}, ${count(games.length, 'game has', 'games have')} a board. Scores come from the players' browsers and could be made up.` : 'Loading the boards'}
          </p>
        </div>
        <Button className="!min-h-[44px]" icon={<ReloadOutlined aria-hidden />} onClick={() => { loadAll(); loadLines() }}>Refresh</Button>
      </div>
      {err && <p role="alert" className="text-sm text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] [overflow-wrap:anywhere]">{err}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4 items-start">
        <section aria-label="Games" className="rounded-lg border border-line bg-bg/60 overflow-hidden">
          <div className="p-3 border-b border-line">
            <Input allowClear size="large" className="!min-h-[46px] !py-0 !pe-0 [&_.ant-input-clear-icon]:!grid [&_.ant-input-clear-icon]:!h-11 [&_.ant-input-clear-icon]:!w-11 [&_.ant-input-clear-icon]:!place-items-center" prefix={<SearchOutlined aria-hidden />} placeholder="Find a game" aria-label="Find a game" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="p-2 lg:max-h-[640px] lg:overflow-y-auto" data-lenis-prevent>
            {!all && !err && <Bone className="h-40" />}
            {played.map(({ game, title, lists, lines }) => (
              <div key={game} className="mb-2">
                <Button variant="bare" aria-pressed={same(picked, { game })} onClick={() => pick({ game })} className="picked-glass !flex min-h-[44px] w-full items-center justify-between gap-3 !rounded-xl px-3 text-left hover:bg-ink-1/[0.05]">
                  <span className="text-sm font-semibold text-ink-1">{title}</span>
                  <span className="text-xs text-ink-2 tabular-nums">{count(lines, 'line', 'lines')}</span>
                </Button>
                <ul>
                  {lists.map((l) => (
                    <li key={`${l.difficulty}|${l.level}`}>
                      <Button variant="bare" aria-pressed={same(picked, l)} onClick={() => pick({ game, difficulty: l.difficulty, level: l.level })} className="picked-glass !flex min-h-[50px] w-full items-center justify-between gap-3 !rounded-xl pl-6 pr-3 text-left hover:bg-ink-1/[0.05]">
                        <span className="min-w-0 text-sm text-ink-1">
                          {listName(l)}
                          <span className="block text-xs text-ink-2 tabular-nums">{l.lines.toLocaleString()} in all, {l.thisWeek.toLocaleString()} this week</span>
                        </span>
                        <span className="flex items-center gap-2 text-sm font-semibold text-ink-1 tabular-nums whitespace-nowrap">
                          <Portrait id={l.best.figure} size={24} />{valueOf(game, l.best.best)}
                        </span>
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {idle.length > 0 && <p className="px-3 py-3 text-xs leading-relaxed text-ink-2">Nobody is on these yet: {idle.map((g) => g.title).join(', ')}.</p>}
            {all && !found.length && <p className="px-3 py-6 text-sm text-ink-2 text-center">No game of that name has a board.</p>}
          </div>
        </section>

        <section ref={linesRef} aria-label="Scores" className="scroll-mt-28 rounded-lg border border-line bg-bg/60 overflow-hidden">
          <header className="px-4 min-h-[60px] py-2 border-b border-line flex flex-wrap items-center justify-between gap-x-3">
            <h3 className="text-sm font-semibold text-ink-1">{picked?.difficulty !== undefined ? `${titleOf(picked.game)}, ${listName(picked)}, best first` : picked ? `${titleOf(picked.game)}, newest first` : 'Newest scores'}</h3>
            {picked && <Button variant="subtle" className="!min-h-[44px]" onClick={() => setPicked(null)}>Show all games</Button>}
          </header>
          <div className="p-2" aria-busy={busy}>
            {!page && !err && <Bone className="h-64" />}
            {page && !page.lines.length && <p className="py-10 text-sm text-ink-2 text-center">Nobody has put a score on a board yet.</p>}
            <ul>
              {page?.lines.map((l) => (
                <li key={l.id} className="flex items-center gap-3 min-h-[56px] pl-2 rounded-lg hover:bg-ink-1/5">
                  <Portrait id={l.figure} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink-1 tabular-nums">{nameOf(l.figure)} {l.number}</p>
                    <p className="text-xs text-ink-2">{picked?.difficulty !== undefined ? '' : `${picked ? '' : `${titleOf(l.game)}, `}${listName(l)}, `}<time dateTime={l.updatedAt}>{when(l.updatedAt)}</time></p>
                  </div>
                  <p className="text-sm font-semibold text-ink-1 tabular-nums text-right whitespace-nowrap">{valueOf(l.game, l.best)}</p>
                  <Button variant="bare" className="shrink-0 h-11 w-11 rounded-lg text-ink-2 hover:text-rose-brand hover:bg-ink-1/10" aria-label={`Remove ${nameOf(l.figure)} ${l.number} from ${titleOf(l.game)}`} title="Remove" onClick={() => remove(l)}><DeleteOutlined aria-hidden /></Button>
                </li>
              ))}
            </ul>
            {page?.more && <Button block className="!min-h-[44px] mt-2" loading={busy} onClick={() => loadLines(page.lines.length)}>Show more</Button>}
          </div>
        </section>
      </div>
    </div>
  )
}
