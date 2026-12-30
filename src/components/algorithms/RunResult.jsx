// What came of a run, below the editor of MultiLangCode: in one line how it ended, then
// each error with its line, then the full text. All of it is there without a press.
//
//   result   what runCode gave back, or { ended: 'away' | 'refused', note } without an answer
//   turn     another number for each press on Run: brings the result into sight
//   stale    the code was changed since
//   busy     the next run is under way
//   verdict  'match' | 'differs' | null, against the chosen case
//   onLine   ({ line, column }, event) a press on an error

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AimOutlined, CheckOutlined, ClockCircleOutlined, CloseOutlined, CopyOutlined, DisconnectOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Result } from '../redesign/motion'

const FEW = 4 // errors shown before "Show all"

const HEADS = {
  ok: 'It ran',
  compile: "It doesn't compile",
  error: 'It stopped with an error',
  slow: 'It took too long',
  loud: 'It printed too much',
  broken: "It wasn't run",
  refused: "It wasn't run",
  away: "The service couldn't be reached",
}
const ICONS = { ok: CheckOutlined, slow: ClockCircleOutlined, away: DisconnectOutlined }

export const headOf = (r) => (r.ended === 'compile' && r.language === 'python' ? "Python can't read this code" : HEADS[r.ended] ?? HEADS.error)
export const errorsOf = (r) => (r?.problems ?? []).filter((p) => p.kind === 'error')
export const whereIs = ({ line, column }) => `Line ${line}${column ? `, column ${column}` : ''}`

/** The words of the compiler or the program, without our own sentence at their end. */
function wordsOf(r) {
  const text = r.compile_output || r.stderr || ''
  return (r.note && text.endsWith(r.note) ? text.slice(0, -r.note.length) : text).replace(/^\n+|\s+$/g, '')
}

/** For a screen reader, in one go. */
export function spokenResult(r) {
  const errors = errorsOf(r), [first] = errors
  if (r.ended === 'ok') return r.stdout ? 'It ran.' : 'It ran and printed nothing.'
  const left = !first && !r.note && wordsOf(r).slice(0, 200) // what the program itself said at its end
  return [`${headOf(r)}.`, errors.length > 1 && `${errors.length} errors. The first:`, first && `${first.line ? `${whereIs(first)}: ` : ''}${first.message}`, left, r.note].filter(Boolean).join(' ')
}

function details(r) {
  const { run_timeout_ms: run, compile_timeout_ms: compile, memory_bytes: memory, source_bytes: size } = r.limits || {}
  return [
    smallPrint(r),
    run && `Runtime cap: ${run / 1000}s`,
    compile && `Compile cap: ${compile / 1000}s`,
    memory && `Memory cap: ${Math.round(memory / 1024 / 1024)} MB`,
    size && `Source cap: ${Math.round(size / 1024)} KB`,
  ].filter(Boolean).join('\n')
}
const smallPrint = (r) => [r.language?.toUpperCase(), r.version && `v${r.version}`, typeof r.runtime_ms === 'number' && `${r.runtime_ms} ms`, r.cached && 'cached'].filter(Boolean).join(' · ')

function Copy({ text }) {
  const [done, setDone] = useState(false)
  useEffect(() => { if (!done) return undefined; const t = setTimeout(() => setDone(false), 1400); return () => clearTimeout(t) }, [done])
  return (
    <Button
      className="ml-auto !min-h-[44px]" data-success={done ? 'true' : undefined} icon={done ? <CheckOutlined className="mo-pop" /> : <CopyOutlined />}
      onClick={() => navigator.clipboard?.writeText(text).then(() => setDone(true), () => {})} aria-label="Copy the text of the result"
    >
      {done ? 'Copied' : 'Copy'}
    </Button>
  )
}

function Errors({ errors, stale, onLine }) {
  const [all, setAll] = useState(false), box = useRef(null), folded = useRef(false)
  useEffect(() => setAll(false), [errors])
  // Twenty errors become four: without this the page would stand far below them.
  useEffect(() => {
    if (folded.current) box.current?.scrollIntoView({ block: 'nearest' })
    folded.current = false
  }, [all])
  const shown = all ? errors : errors.slice(0, FEW)
  return (
    <div ref={box} className="mt-4 scroll-mb-3 scroll-mt-[calc(var(--nav-bottom)+10px)] overflow-hidden rounded-2xl bg-[color-mix(in_srgb,var(--rose)_9%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--rose)_30%,transparent)]">
      <ul className="divide-y divide-[color-mix(in_srgb,var(--rose)_22%,transparent)]">
        {shown.map((p, i) => {
          const words = <span className="min-w-0 break-words font-mono text-sm leading-6 text-ink-1 [overflow-wrap:anywhere]">{p.message}</span>
          if (!p.line) return <li key={i} className="px-4 py-3 sm:px-5">{words}</li>
          return (
            <li key={i}>
              <Button
                variant="bare" onClick={(e) => onLine(p, e)} aria-label={`${whereIs(p)}: ${p.message}. Show it in the editor`} title="Show it in the editor"
                className="group grid min-h-[48px] w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 px-4 py-3 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--rose)_10%,transparent)] focus-visible:rounded-2xl focus-visible:!outline-accent focus-visible:!outline-offset-[-3px] sm:grid-cols-[8rem_1fr_auto] sm:items-baseline sm:px-5"
              >
                <span className="flex items-baseline gap-2 whitespace-nowrap text-sm">
                  <b className="tone-rose font-semibold tabular-nums">Line {p.line}</b>
                  {p.column && <span className="tabular-nums text-ink-2">col {p.column}</span>}
                </span>
                <span className="col-start-1 row-start-2 min-w-0 sm:col-start-2 sm:row-start-1">{words}</span>
                <AimOutlined aria-hidden className="col-start-2 row-span-2 row-start-1 text-ink-2 transition-colors group-hover:text-ink-1 sm:col-start-3 sm:row-span-1 sm:self-center" />
              </Button>
            </li>
          )
        })}
      </ul>
      {errors.length > FEW && (
        <Button variant="subtle" block className="!min-h-[44px] !rounded-none border-t !border-t-[color-mix(in_srgb,var(--rose)_22%,transparent)] focus-visible:!rounded-2xl focus-visible:!outline-accent focus-visible:!outline-offset-[-3px]" onClick={() => { folded.current = all; setAll(!all) }} aria-expanded={all}>
          {all ? 'Show fewer' : `Show all ${errors.length}`}
        </Button>
      )}
      {stale && <p className="border-t border-[color-mix(in_srgb,var(--rose)_22%,transparent)] px-4 py-3 text-sm text-ink-2 sm:px-5">You have changed the code since this run, so the lines may have moved.</p>}
    </div>
  )
}

export default function RunResult({ result: r, turn, stale, busy, verdict, onLine }) {
  const outId = useId(), box = useRef(null)
  const [picked, setPicked] = useState({}) // a tab, for as long as this run is the last one
  const errors = useMemo(() => errorsOf(r), [r]), words = useMemo(() => wordsOf(r), [r])
  const good = r.ended === 'ok', answered = r.ended !== 'away' && r.ended !== 'refused' && r.ended !== 'broken'
  const tabs = [
    (good || r.stdout) && { key: 'stdout', label: good ? 'Output' : 'Printed before' },
    words && { key: 'words', label: !good ? 'Full message' : r.problems.length ? 'Warnings' : 'Errors' },
    { key: 'info', label: 'Details' },
  ].filter(Boolean)
  const own = !good && words ? 'words' : tabs[0].key
  const now = picked.turn === turn && tabs.some((t) => t.key === picked.key) ? picked.key : own
  const body = now === 'stdout' ? r.stdout : now === 'words' ? words : details(r)
  // An arrow under a word would point elsewhere if the line above it broke. The messages
  // themselves stand in the list, broken to the width.
  const arrows = now === 'words' && r.problems.length > 0
  const Icon = ICONS[r.ended] ?? CloseOutlined

  // The result stands under the editor, which on a phone fills the screen.
  useEffect(() => {
    const el = box.current
    if (!turn || !el) return
    const { top, bottom, height } = el.getBoundingClientRect(), style = getComputedStyle(el)
    const head = parseFloat(style.scrollMarginTop) || 0, foot = parseFloat(style.scrollMarginBottom) || 0
    if (top >= head && bottom <= window.innerHeight - foot) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: top < head || height > window.innerHeight - head - foot ? 'start' : 'end', behavior: calm ? 'auto' : 'smooth' })
  }, [turn])

  return (
    <Result on={r} how="open" quiet={!turn}>
      <div
        ref={box} data-run={r.ended} aria-busy={busy || undefined}
        className={`scroll-mb-20 sm:scroll-mb-3 scroll-mt-[calc(var(--nav-bottom)+10px)] border-t border-line p-4 transition-opacity sm:p-6 ${busy ? 'opacity-60' : ''}`}
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <p className={`flex items-center gap-2.5 text-h3 font-semibold ${good ? 'tone-game' : 'tone-rose'}`}>
            <Icon aria-hidden />
            {verdict === 'match' ? 'As expected' : verdict === 'differs' ? 'Not what the case expects' : headOf(r)}
          </p>
          {errors.length > 1 && <span className="text-sm text-ink-2">{errors.length >= 20 ? 'The first 20 errors' : `${errors.length} errors`}</span>}
          <span className="ml-auto text-sm text-ink-2 max-sm:ml-0 max-sm:w-full">{smallPrint(r)}</span>
        </div>

        {/* Without an error in the list the note is the reason, else it only adds to it. */}
        {!good && errors.length > 0 && <Errors errors={errors} stale={stale} onLine={onLine} />}
        {r.note && <p className={!good && errors.length ? 'mt-3 max-w-prose text-sm text-ink-2' : 'mt-2 max-w-prose text-base text-ink-1'}>{r.note}</p>}

        {answered && tabs.length > 1 && (
          <>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <CategoryRail label="Output" kind="tabs" panelId={outId} marks={false} small options={tabs} value={now} onChange={(key) => setPicked({ turn, key })} />
              {body && <Copy key={now} text={body} />}
            </div>
            <pre id={outId} role="tabpanel" tabIndex={0} data-lenis-prevent className={`mt-3 max-h-72 overflow-auto rounded-2xl bg-ink-1/[0.05] px-4 py-4 font-mono text-sm leading-6 text-ink-1 [tab-size:4] sm:px-5 ${arrows ? 'whitespace-pre' : 'whitespace-pre-wrap break-words'}`}>
              {body || <span className="text-ink-2">{now === 'stdout' ? 'It ran and printed nothing.' : 'Nothing here.'}</span>}
            </pre>
          </>
        )}
      </div>
    </Result>
  )
}
