// The questions, most used first, or those nobody solves, or the most starred. Beside them one
// question: how many tried it, where their programs fail, and the newest runs.
import { useMemo, useState } from 'react'
import { Input } from 'antd'
import { CloseOutlined, SearchOutlined } from '@ant-design/icons'
import { adminAlgoRuns } from '../../../api/ai'
import { pathOf } from '../../../algorithms/entry'
import { AutoLoad, Bone, Button, ButtonLink, useReveal } from '../../ui'
import CategoryRail from '../../redesign/ui/CategoryRail'
import Beside from '../house/Beside'
import { count, number } from '../house/say'
import { NoAnswer, Nothing, Stale } from '../house/States'
import useAnswer from '../house/useAnswer'
import { ORDERS, failsOf } from './orders'
import { RunLine } from './Runs'
import { acceptedSaid, levelSaid, shareSaid, topicSaid } from './words'

const plain = (text) => text.toLowerCase()

function Card({ q, title, turn }) {
  const { data, error, status, again } = useAnswer(`${q.slug}|${turn}`, () => adminAlgoRuns({ slug: q.slug, limit: 100 })), { named, others } = failsOf(data?.runs ?? []), { ever } = q
  return (
    <div className="hs-card">
      <h3>{title}</h3>
      <p className="ha-kind">{topicSaid(q.section)}, {levelSaid(q.level).toLowerCase()}</p>
      <dl className="hs-trio">
        <div><dt>Tried by</dt><dd>{number(ever.tried)}</dd></div>
        <div><dt>Solved by</dt><dd>{number(ever.done)}{ever.tried > 0 && <span> {shareSaid(ever.done, ever.tried)}</span>}</dd></div>
        <div><dt>Stars</dt><dd>{number(ever.stars)}</dd></div>
      </dl>
      <p className="hs-note">
        {ever.runs ? `${count(ever.runs, 'run', 'runs')} since the beginning, ${acceptedSaid(ever.accepted, ever.runs)}.` : 'Nobody has run a program here yet.'}
      </p>
      {named.length > 0 && (
        <>
          <h4>Where programs fail</h4>
          <ul className="ha-fails">{named.map(([name, n]) => <li key={name}><span>{name}</span><b>{count(n, 'run', 'runs')}</b></li>)}</ul>
          <p className="ha-small">In the newest {count(data.runs.length, 'run', 'runs')}.{others > 0 && ` ${count(others, 'other', 'others')} failed in the browser or at a test of the visitor, which isn't named here.`}</p>
        </>
      )}
      {ever.runs > 0 && <h4>Newest runs</h4>}
      {ever.runs > 0 && (error && !data ? <NoAnswer status={status} what="The runs of this question" onAgain={again} /> : !data ? <Bone className="h-48" />
        : data.runs.length ? <ul className="hs-list">{data.runs.slice(0, 12).map((r) => <RunLine key={r.no} run={r} />)}</ul>
          : <p className="hs-none">None of them is among the newest {number(data.most)} of all questions.</p>)}
      <div className="hs-last"><ButtonLink to={pathOf(q.slug)} className="!min-h-[44px]">Open the question</ButtonLink></div>
    </div>
  )
}

export default function Questions({ answer, turn, span, order, onOrder, topic, onTopic, chosen, onChoose, onBack, wide, titleOf, head }) {
  const { data, error, status, old, again } = answer, [words, setWords] = useState('')
  const o = ORDERS[order]
  const found = useMemo(() => {
    const asked = plain(words).split(/\s+/).filter(Boolean)
    return (data?.questions ?? []).filter((q) => (!topic || q.section === topic) && (!asked.length || ((text) => asked.every((w) => text.includes(w)))(plain(`${titleOf(q.slug)} ${q.slug} ${topicSaid(q.section)} ${levelSaid(q.level)}`))))
  }, [data, words, topic, titleOf])
  const list = useMemo(() => found.filter(o.has).sort((a, b) => o.by(b) - o.by(a) || b.ever.runs - a.ever.runs || titleOf(a.slug).localeCompare(titleOf(b.slug))), [found, o, titleOf])
  const feed = useReveal(list, { key: `${order}|${topic}|${words}|${span}`, step: 30 })
  if (error && !data) return <section className="hs-panel">{head}<NoAnswer status={status} what="The questions" onAgain={again} /></section>

  const slug = chosen ?? (wide ? list[0]?.slug : null) ?? null, q = data?.questions.find((x) => x.slug === slug), most = Math.max(1, ...list.slice(0, 1).map((x) => Math.abs(o.by(x))))
  return (
    <>
      <section aria-label="Which questions" className="hs-panel hs-lead ha-head">
        {head}
        <CategoryRail label="Which questions" unit={['question', 'questions']} value={order} onChange={onOrder} small marks={false} options={Object.entries(ORDERS).map(([key, { label, has }]) => ({ key, label, count: data ? found.filter(has).length : undefined }))} />
        {data && <Stale error={error} />}
      </section>
      <div className="hs-two" data-old={old || undefined}>
        <section aria-label={o.label} className="hs-panel hs-side">
          <div className="hs-tools">
            <Input allowClear size="large" className="hs-find" prefix={<SearchOutlined aria-hidden />} placeholder="A word, a topic or a level" aria-label="Find a question by a word, its topic or its level" value={words} onChange={(e) => setWords(e.target.value)} />
            {topic && <Button className="ha-chip" icon={<CloseOutlined />} iconPlacement="end" onClick={() => onTopic('')} aria-label={`Only ${topicSaid(topic)}. Show all topics`}>{topicSaid(topic)}</Button>}
            {o.about && <p className="ha-small">{o.about}</p>}
          </div>
          <div className="hs-scroll" data-lenis-prevent={wide || undefined}>
            {!data ? <div aria-busy className="ha-wait">{Array.from({ length: 7 }, (_, i) => <Bone key={i} className="h-10" />)}</div> : (
              <AutoLoad key={order} feed={feed} role="list" aria-label={o.label} unit={['question', 'questions']} skeleton={<Bone className="h-10" />} empty={<p className="hs-none hs-center">{words || topic ? 'No question here with these words.' : o.none}</p>}>
                {feed.items.map((x) => {
                  const [large, small] = o.fact(x), n = Math.abs(o.by(x))
                  return (
                    <div role="listitem" key={x.slug}>
                      <Button variant="bare" aria-pressed={x.slug === slug} className="hs-row hs-rank ha-topic" onClick={() => onChoose(x.slug)}>
                        <span className="hs-who"><b>{titleOf(x.slug)}</b><span>{topicSaid(x.section)}, {levelSaid(x.level).toLowerCase()}</span></span>
                        <span className="hs-fact"><b>{large}</b>{small && <span>{small}</span>}</span>
                        {order !== 'never' && <i aria-hidden className="hs-bar" style={{ '--part': order === 'rare' ? n : n / most }} />}
                      </Button>
                    </div>
                  )
                })}
              </AutoLoad>
            )}
          </div>
        </section>
        <Beside wide={wide} open={!!chosen} onBack={onBack} back="Back to the list" label="The chosen question">
          {q ? <Card key={q.slug} q={q} title={titleOf(q.slug)} turn={turn} /> : !data ? <div className="hs-card" aria-busy><Bone className="h-24" /><Bone className="mt-8 h-64" /></div> : <Nothing head={chosen ? 'This question is not in the list of the server' : 'Nothing to show here'} />}
        </Beside>
      </div>
    </>
  )
}
