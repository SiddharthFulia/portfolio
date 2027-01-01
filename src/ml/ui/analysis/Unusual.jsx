// A model that looks for unusual rows: the most unusual ones with the columns in which they differ, and the line between them and the rest,
// which can be pulled. Works for the scores of an isolation forest and for the errors of the copies of an autoencoder. Numbers and words: open.js.
import { useMemo, useState } from 'react'
import { Select } from 'antd'
import { Button, Slider } from '../../../components/ui'
import { num } from '../../stage/fmt.js'
import * as F from './fewer.js'
import { Busy, Gone } from './Fewer.jsx'
import Mistakes from './Mistakes.jsx'
import { limitNote, missedColumns, strangersOf, walks } from './open.js'
import * as S from './say.js'
import { Chapter, Say, Sides } from './parts.jsx'
import { useWork } from './use.js'

const big = (v) => v.toLocaleString('en-US')

export function Strange({ f, run }) {
  const title = 'The most unusual rows', w = useWork(() => walks.scores(f, run), f.result), U = w.value, [pick, setPick] = useState(0), all = useMemo(() => U && strangersOf(f, U), [f, U])
  if (w.state === 'failed') return <Gone title={title} w={w} />
  return (
    <Chapter wide title={title} say={all ? all.say : 'Every row gets a score: the higher, the less it is like the others.'} note={all && all.note}>
      {!all ? <Busy w={w}>Scoring the rows</Busy> : (
        <Mistakes f={all.L} list={all.list} pick={pick} onPick={setPick} tell={U.way === 'copies' ? (e) => { const { list, copy } = missedColumns(f, U, e); return { list, copy, say: S.missed(list) } } : null}
          line={(e) => <>{e.cls && <b>{e.cls}</b>}{e.cls && e.text && ', '}{e.text}</>} off={(e) => `${U.way === 'copies' ? 'error' : 'score'} ${num(e.score)}`} />
      )}
    </Chapter>
  )
}

const shownCut = (v) => num(Math.max(0, v)) // the line a hair under 0 that leaves nobody out
export function Limit({ f, run }) {
  const title = 'Where to draw the line', w = useWork(() => walks.scores(f, run), f.result), U = w.value, [chosen, setCls] = useState(null), [moved, setMoved] = useState(null)
  const cls = chosen ?? (U ? F.rareName(f, U).c : -1), L = useMemo(() => U && F.lineFor(f, U, cls), [f, U, cls])
  if (w.state === 'failed') return <Gone title={title} w={w} />
  if (!L) return <Chapter wide title={title} say="Above the line a row counts as unusual."><Busy w={w}>Scoring the rows</Busy></Chapter>
  if (L.scale.flat) return <Chapter title={title} say="Every row has the same score, so no line can set some of them apart." />
  const cut = moved ?? L.start, now = F.above(U.score, cut, L.yes), name = cls < 0 ? null : f.truth[cls], who = name && S.named(name), known = now.tp + now.fn, at = L.scale.at(cut), copies = U.way === 'copies'
  return (
    <Chapter wide title={title} say="Above the line a row counts as unusual. Move it: a low one marks more rows, a high one only the strangest." note={limitNote(f, U, L)}
      aside={f.truth?.length > 1 && f.data.y && <label className="mla-pick"><span>Known to be unusual</span><Select aria-label="The class that is known to be unusual" value={cls} onChange={setCls} options={[{ value: -1, label: 'No class' }, ...f.truth.map((label, value) => ({ value, label }))]} /></label>}>
      <div className="mla-cut">
        <div className="mla-cut-main">
          <p className="mla-key">{name ? <><span><i style={{ '--tone': 'var(--ml-warm)' }} />Really {name}</span><span><i style={{ '--tone': 'var(--ml-quiet)' }} />All others</span></> : <span><i style={{ '--tone': 'var(--ml-warm)' }} />All rows, by their {copies ? 'error' : 'score'}</span>}</p>
          <Sides up={L.up} down={L.down} tones={['warm', 'quiet']} at={at} high={170} inset={10} lit />
          <Slider min={0} max={1} step={0.005} value={at} onChange={(t) => setMoved(L.scale.back(t))} aria-label={`${copies ? 'Error' : 'Score'} from which on a row counts as unusual`} ariaValueTextFormatterForHandle={() => S.cutInWords(shownCut(cut), now.marked, U.n, copies)} tooltip={{ open: false }} />
          <div className="mla-cut-now"><output className="ml-num">{shownCut(cut)}</output><span>
            <Button variant="subtle" className="!min-h-[44px]" disabled={cut === L.start} onClick={() => setMoved(null)}>Back to {num(L.start)}</Button>
            {L.best !== null && <Button variant="subtle" className="!min-h-[44px]" disabled={cut === L.best} onClick={() => setMoved(L.best)}>Best balance, {shownCut(L.best)}</Button>}</span></div>
          {name && known > 0 && <Say className="ml-small">{S.bothSides(known, U.n - known, name)}</Say>}
        </div>
        <div className="mla-four" aria-live="polite">
          <Say className="mla-say">{S.atLimit(now, U.n, name)}</Say>
          {name ? <>
            <table>
              <caption className="sr-only">What happens at this limit</caption>
              <thead><tr><td /><th scope="col">marked</th><th scope="col">not marked</th></tr></thead>
              <tbody>
                <tr><th scope="row">is {who}</th><td data-good>{big(now.tp)}<small>found</small></td><td data-bad={now.fn > 0 || undefined}>{big(now.fn)}<small>missed</small></td></tr>
                <tr><th scope="row">is not</th><td data-bad={now.fp > 0 || undefined}>{big(now.fp)}<small>false alarms</small></td><td data-good>{big(now.tn)}<small>rightly not</small></td></tr>
              </tbody>
            </table>
            <dl className="mla-small-figures"><div><dt>Found</dt><dd>{known ? S.percent(now.tp / known, 0) : '–'}</dd></div><div><dt>Right when it marks one</dt><dd>{now.marked ? S.percent(now.tp / now.marked, 0) : '–'}</dd></div></dl>
          </> : <dl className="mla-small-figures"><div><dt>Marked</dt><dd>{big(now.marked)}</dd></div><div><dt>Share of all rows</dt><dd>{S.percent(now.marked / U.n)}</dd></div></dl>}
        </div>
      </div>
    </Chapter>
  )
}
