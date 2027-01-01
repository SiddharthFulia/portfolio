// The newest runs of everybody. Who it was, the code and the error are not sent at all.
import { useRef, useState } from 'react'
import { Select } from 'antd'
import { CheckOutlined, CloseOutlined } from '@ant-design/icons'
import { adminAlgoRuns } from '../../../api/ai'
import { AutoLoad, Bone, Button, useAutoLoad } from '../../ui'
import { count, number, size } from '../house/say'
import { Nothing } from '../house/States'
import { VERDICT_IDS, bySaid, langSaid, tookSaid, verdictSaid, whenSaid } from './words'

const MOST_FILTERS = ['javascript', 'typescript', 'python', 'java', 'cpp', 'c', 'go', 'rust', 'csharp', 'kotlin', 'swift', 'ruby', 'php']
const all = (label) => ({ value: '', label })
const withName = (run, titleOf) => (titleOf ? titleOf(run.slug) : verdictSaid(run.verdict))

/** One run. With `titleOf` the question stands first and can be opened, without it the result. */
export function RunLine({ run, titleOf, onOpen }) {
  const { verdict, passed, total, failed } = run, good = verdict === 'accepted', Mark = good ? CheckOutlined : CloseOutlined
  const tests = total ? `${number(passed)} of ${count(total, 'test', 'tests')}` : ''
  const where = failed?.name ? `fails at: ${failed.name}` : ''
  return (
    <li className="ha-run" data-good={good || undefined} data-full={!!titleOf || undefined}>
      <Mark aria-hidden className="ha-mark" />
      <div className="ha-first">
        {titleOf ? <Button variant="bare" onClick={() => onOpen(run.slug)}>{withName(run, titleOf)}</Button> : <b>{withName(run)}</b>}
        <span>{[titleOf && verdictSaid(verdict), tests, where].filter(Boolean).join(', ')}</span>
      </div>
      <span className="ha-with">{langSaid(run.lang)}<small>{[tookSaid(run.ms), run.memory ? size(run.memory) : '', run.by === 'browser' ? 'in the browser' : ''].filter(Boolean).join(', ')}</small></span>
      <span className="ha-when">{whenSaid(run.at)}<small>{run.who === 'account' ? 'with an account' : 'a guest'}{run.kind === 'submit' ? ', submitted' : ''}</small></span>
    </li>
  )
}

export default function Runs({ titleOf, onOpen, head, turn }) {
  const [verdict, setVerdict] = useState(''), [lang, setLang] = useState(''), [by, setBy] = useState('')
  const before = useRef(null) // where the next page begins, as the server said it
  const feed = useAutoLoad({
    key: `${verdict}|${lang}|${by}|${turn}`, id: (r) => r.no,
    load: async ({ count: here, signal }) => {
      const { data, error, status } = await adminAlgoRuns({ limit: 40, ...(here && { before: before.current }), ...(verdict && { verdict }), ...(lang && { lang }), ...(by && { by }) })
      if (error) return { error: status === 429 ? '429' : error }
      if (!signal.aborted) before.current = data.next
      return { items: data.runs, done: !data.next, meta: data.most }
    },
  })
  const some = verdict || lang || by, off = () => { setVerdict(''); setLang(''); setBy('') }
  return (
    <section aria-label="Newest runs" className="hs-panel hs-lead ha-runs">
      {head}
      <p className="ha-small">The newest {number(feed.meta ?? 2000)} runs of everybody, without the code and without who it was.</p>
      <div className="ha-filters">
        <Select size="large" value={verdict} onChange={setVerdict} aria-label="Result" options={[all('Every result'), ...VERDICT_IDS.map((value) => ({ value, label: verdictSaid(value) }))]} />
        <Select size="large" value={lang} onChange={setLang} aria-label="Language" options={[all('Every language'), ...MOST_FILTERS.map((value) => ({ value, label: langSaid(value) }))]} />
        <Select size="large" value={by} onChange={setBy} aria-label="Where it ran" options={[all('Server and browser'), ...['judge', 'browser'].map((value) => ({ value, label: bySaid(value) }))]} />
      </div>
      <AutoLoad feed={feed} as="ul" className="ha-list" unit={['run', 'runs']} skeleton={<Bone className="h-10" />}
        empty={<Nothing head={some ? 'No run like that among the newest' : 'Nobody has run a program yet'}>{some ? <Button size="large" className="!min-h-[44px]" onClick={off}>Show every run</Button> : 'Runs stand here as soon as the first one is made.'}</Nothing>}>
        {feed.items.map((r) => <RunLine key={r.no} run={r} titleOf={titleOf} onOpen={onOpen} />)}
      </AutoLoad>
    </section>
  )
}
