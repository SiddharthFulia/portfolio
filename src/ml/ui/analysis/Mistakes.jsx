// The rows a model is most wrong about, and what one of them looks like beside the others.
import { useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import * as A from '../../core/analysis.js'
import { Button } from '../../../components/ui'
import { num } from '../../stage/fmt.js'
import { tellingColumns } from './rows.js'
import * as S from './say.js'
import { Say, Sides } from './parts.jsx'
import { useWidth } from './use.js'

/** The picture in a row. copy: what a model made of it instead, in the same light. */
function Picture({ data, r, copy = null }) {
  const [h, w] = data.picture, { top, cells } = useMemo(() => { const own = Array.from(data.X.subarray(r * data.d, (r + 1) * data.d)); return { cells: copy ? Array.from(copy) : own, top: Math.max(...own, 1e-9) } }, [data, r, copy])
  return <svg className="mla-photo" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={copy ? 'Its copy' : 'The picture in this row'} shapeRendering="crispEdges">{cells.slice(0, w * h).map((v, i) => <rect key={i} x={i % w} y={Math.floor(i / w)} width={1.02} height={1.02} opacity={Math.min(1, Math.max(0, v / top))} />)}</svg>
}

/** One row: what it holds, against the rows of its own class and of the class it was taken for. tell: { list, say, copy } when something else than its values counts. */
export function Row({ f, w, tell = null }) {
  const [all, setAll] = useState(false), { data, k, classes } = f, r = f.at.rows?.[w.i], has = data?.X && r !== undefined && r < data.n, [own] = useState(() => tell?.(w) ?? null)
  const list = useMemo(() => (has && data.d <= 400 ? own?.list ?? tellingColumns(f, w) : []), [f, w, has, data, own])
  const P = f.at.P && k ? Array.from({ length: k }, (_, c) => ({ c, p: f.at.P[w.i * k + c] })).sort((a, b) => b.p - a.p).slice(0, 4) : null
  const text = has ? data.texts?.[data.rows?.[r] ?? r] ?? null : null, first = 5, shown = all ? list.slice(0, 60) : list.slice(0, first), drawn = has && data.picture && data.picture[0] * data.picture[1] <= data.d
  return (
    <div className="mla-one">
      {P && <dl className="mla-chances">{P.map(({ c, p }) => <div key={c} data-real={c === w.real || undefined}><dt>{classes[c]}{c === w.real && <small> true</small>}{c === w.said && <small> said</small>}</dt><dd><span className="mla-len"><i style={{ width: `${p * 100}%`, '--tone': c === w.real ? 'var(--ml-good)' : c === w.said ? 'var(--ml-bad)' : undefined }} /></span><span className="ml-num">{S.percent(p, 0)}</span></dd></div>)}</dl>}
      {drawn ? own ? <div className="mla-copies"><figure><Picture data={data} r={r} /><figcaption>The row</figcaption></figure><figure><Picture data={data} r={r} copy={own.copy} /><figcaption>Its copy</figcaption></figure></div> : <Picture data={data} r={r} /> : typeof text === 'string' ? <blockquote className="mla-text">{text.length > 600 ? `${text.slice(0, 600)}…` : text}</blockquote> : list.length > 0 && (
        <>
          <Say className="ml-small">{own?.say ?? (k ? S.looksLike(list, w, f) : S.unusual(list, f))}</Say>
          <ul className="mla-values">
            {shown.map(({ j, name, v, s, real, said, copy }) => (
              <li key={j}>
                <span title={name}>{S.bare(name)}</span><strong className="ml-num">{s.options ? s.options[v] ?? '–' : S.value(v, name)}{copy !== undefined && !s.options && <small>copy {S.value(copy, name)}</small>}</strong>
                {s.all.n > 0 && (k && real && said ? <Sides up={real.counts} down={said.counts} tones={['good', 'bad']} at={s.at(v)} /> : <Sides up={s.all.counts} tones={['quiet']} at={s.at(v)} high={28} />)}
              </li>
            ))}
          </ul>
          {k > 0 && <p className="mla-key"><span><i style={{ '--tone': 'var(--ml-good)' }} />All that are {classes[w.real]}</span><span><i style={{ '--tone': 'var(--ml-bad)' }} />All that are {classes[w.said]}</span><span><i data-line />This row</span></p>}
          {list.length > first && <Button variant="subtle" className="mla-more !min-h-[44px]" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer columns' : list.length > 60 ? 'Show 60 columns' : `Show all ${list.length} columns`}</Button>}
        </>
      )}
    </div>
  )
}

/** Is there more to show of a row than its line? Not when the table of an old run is gone and there are no probabilities. */
const tells = ({ data, at, k }, w) => !!(at.P && k) || (!!data?.X && at.rows?.[w.i] < data.n && (data.d <= 400 || !!data.picture || !!data.texts))

/**
 * A list of rows to choose from, the chosen one beside it or, where it is narrow, below its line. With nothing more to tell a row is only marked in the picture.
 * line, off: (e) → what stands in the middle and at the end of a line, for rows that are not wrong but unusual.   tell: for <Row>
 */
export default function Mistakes({ f, list, pick, onPick, line = null, off = null, tell = null }) {
  const [box, w] = useWidth(), [more, setMore] = useState(false), open = list.some((e) => tells(f, e)), beside = open && w >= 720, shown = more ? list : list.slice(0, 6)
  return (
    <div className="mla-wrong" ref={box} data-beside={beside || undefined} data-plain={!open || undefined} data-long={(!line && !f.k && list.some((e) => `${S.spoken(e.real)}${S.spoken(e.said)}`.includes(' '))) || undefined}>
      <div>
        <ul style={{ '--id': `${Math.max(...list.map((e) => f.rowName(e.i).length))}ch` }}>
          {shown.map((e, i) => (
            <li key={e.i}>
              <Button variant="bare" className="mla-wrong-row" aria-expanded={beside || !open ? undefined : pick === i} aria-pressed={beside || !open ? pick === i : undefined} onClick={() => onPick(open && !beside && pick === i ? -1 : i)}>
                <span className="mla-wrong-id">{f.rowName(e.i).replace('row', 'Row')}</span>
                {line ? <span className="mla-wrong-say">{line(e)}</span> : f.k ? <span className="mla-wrong-say"><b>{f.classes[e.real]}</b> taken for <b>{f.classes[e.said]}</b></span> : <span className="mla-wrong-say">really <b>{S.spoken(e.real)}</b>, answered <b>{S.spoken(e.said)}</b></span>}
                <span className="mla-wrong-off">{off ? off(e) : f.k ? (Number.isFinite(e.sure) ? `${S.percent(e.sure, 0)} sure` : '') : `off by ${S.value(e.off, f.target)}`}</span>
                {open && <ChevronRight size={17} aria-hidden />}
              </Button>
              {open && !beside && pick === i && <Row key={e.i} f={f} w={e} tell={tell} />}
            </li>
          ))}
        </ul>
        {list.length > 6 && <Button variant="subtle" className="mla-more !min-h-[44px]" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Show fewer rows' : `Show ${num(list.length - 6)} more`}</Button>}
      </div>
      {beside && list[pick] && <div className="mla-wrong-one" aria-live="polite"><h4 className="mla-h4">{f.rowName(list[pick].i).replace('row', 'Row')}</h4><Row key={list[pick].i} f={f} w={list[pick]} tell={tell} /></div>}
    </div>
  )
}
/** The list for a run: [the worst rows, how many are wrong]. */
export const worstRows = (f) => [A.worstOf({ ...f.at, k: f.k, most: 12 }), f.k ? f.c.n - f.c.hits : f.tested]
