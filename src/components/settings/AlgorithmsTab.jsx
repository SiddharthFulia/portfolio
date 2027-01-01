// Settings → Algorithms: what people do in the algorithms section.
//
//   Use        runs, solved, stars and people by day, by topic, and with what
//   Questions  most used, never solved, most starred; one of them with where its programs fail
//   Runs       the newest of everybody, without the code and without who it was
//   Storage    the tables, and what the server can be asked
//
// The view, the order and a topic stand in the address. Each view asks for its own numbers, and only when it is opened.
import { useState } from 'react'
import { ReloadOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { adminAlgo, adminAlgoQuestions } from '../../api/ai'
import useMedia from '../../hooks/useMedia'
import useQueryState from '../../hooks/useQueryState'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Button } from '../ui'
import Endpoints from './algo/Endpoints'
import Questions from './algo/Questions'
import Runs from './algo/Runs'
import Tables from './algo/Tables'
import Use from './algo/Use'
import { ORDERS } from './algo/orders'
import useTitles from './algo/useTitles'
import { toTop } from './algo/words'
import useAnswer from './house/useAnswer'
import useChosen from './house/useChosen'
import './house/house.css'
import './algo/algo.css'

const VIEWS = [{ key: 'use', label: 'Use' }, { key: 'questions', label: 'Questions' }, { key: 'runs', label: 'Newest runs' }, { key: 'storage', label: 'Storage and API' }]
const SPANS = [[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '1 year']].map(([key, label]) => ({ key, label }))

export default function AlgorithmsTab() {
  const wide = useMedia('(min-width: 1024px)'), navigate = useNavigate(), titleOf = useTitles()
  const [view, setView] = useQueryState('view', 'use', { allowed: VIEWS.map((v) => v.key) })
  const [order, setOrder] = useQueryState('order', 'used', { allowed: Object.keys(ORDERS) }), [topic, setTopic] = useQueryState('topic', '')
  const [chosen, choose, back] = useChosen('question', wide), [span, setSpan] = useState(30), [by, setBy] = useState('runs'), [turn, setTurn] = useState(0)
  const use = useAnswer(view === 'use' ? span : null, () => adminAlgo(span)), questions = useAnswer(view === 'questions' ? span : null, () => adminAlgoQuestions(span))
  // What is on show stays while it is asked again, also when no answer comes.
  const here = { use, questions }[view], refresh = () => { here?.again(); setTurn((n) => n + 1) }

  // To the questions from another view: a step of its own, so that Back leads here again.
  const go = (more, state) => navigate({ search: `?${new URLSearchParams({ tab: 'algorithms', view: 'questions', ...more })}` }, { state })
  const head = (title, days) => (
    <div className="hs-top">
      <h2 className="text-h3 text-ink-1">{title}</h2>
      {days && <CategoryRail label="The last days" value={span} onChange={setSpan} options={SPANS} small marks={false} />}
      <Button variant="subtle" className="hs-icon" aria-label="Refresh" title="Refresh" loading={!!here?.data && here.busy} icon={<ReloadOutlined />} onClick={refresh} />
    </div>
  )
  return (
    <div className="hs ha">
      <CategoryRail kind="tabs" label="Algorithms" panelId="algorithms-view" options={VIEWS} value={view} onChange={setView} small marks={false} />
      <div id="algorithms-view" role="tabpanel" aria-label={VIEWS.find((v) => v.key === view).label} className="hs">
        {view === 'use' && <Use answer={use} by={by} onBy={setBy} wide={wide} head={head('Algorithms', true)} onTopic={(id) => { go({ topic: id }); toTop() }} />}
        {view === 'questions' && <Questions answer={questions} turn={turn} span={span} order={order} onOrder={setOrder} topic={topic} onTopic={setTopic} chosen={chosen} onChoose={choose} onBack={back} wide={wide} titleOf={titleOf} head={head('Questions', true)} />}
        {view === 'runs' && <Runs turn={turn} titleOf={titleOf} head={head('Newest runs')} onOpen={(slug) => { go({}, { question: slug, over: !wide }); if (wide) toTop() }} />}
        {view === 'storage' && <><Tables turn={turn} head={head('Storage')} /><Endpoints /></>}
      </div>
    </div>
  )
}
