// TopicShell: what every lesson (/algorithms/<slug>) has around its own content. The
// heading with the cost and the way to the problems of the topic, the problems to
// practise, and the way on to the next lesson. The list of topics beside it belongs to
// the frame (pages/AlgorithmsShell.jsx).
//
//   <TopicShell lesson={TOPICS_BY_SLUG.arrays} topic={SECTION_BY_ID.arrays}>
//     <VisualiserSection>…</VisualiserSection>
//     <ExplanationBlock>…</ExplanationBlock>
//     <ComplexityTable … />
//     <RealWorldCard>…</RealWorldCard>
//   </TopicShell>

import { Link } from 'react-router-dom'
import { ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons'
import { ArrowRight } from 'lucide-react'
import { TOPICS } from './topics'
import { Arrive } from '../redesign/motion'
import GrowthCurve from './GrowthCurve'
import '../../styles/topics.css'
import { followText } from '../effects/follow-text'
import { sectionPath } from '../../algorithms/entry.js'
import ForTopic from '../../algorithms/ui/ForTopic'
import { sizeOf } from '../../algorithms/ui/topic/topics.js'

// The way on: the neighbour's name, large enough to want to follow.
function Neighbour({ topic, back = false }) {
  return (
    <Link
      to={`/algorithms/${topic.slug}`}
      data-mo-side={back ? 'left' : 'right'}
      className={`group flex items-center gap-5 rounded-3xl bg-surface-1 p-6 shadow-[inset_0_0_0_1px_var(--line)] transition-shadow hover:shadow-[inset_0_0_0_1px_var(--accent)] sm:p-8 ${back ? '' : 'flex-row-reverse text-right'}`}
    >
      <span aria-hidden className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink-1/[0.07] transition-[transform,background-color,color] duration-300 group-hover:bg-accent group-hover:text-accent-ink ${back ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'}`}>
        {back ? <ArrowLeftOutlined /> : <ArrowRightOutlined />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm text-ink-2">{back ? 'Before this' : 'Next'}</span>
        <span className="mt-1 block text-h3 font-semibold text-ink-1">{topic.title}</span>
      </span>
    </Link>
  )
}

export default function TopicShell({ lesson, topic, children }) {
  const { slug, title, summary, complexity } = lesson, cut = title.lastIndexOf(' ') + 1
  const at = TOPICS.indexOf(lesson), prev = TOPICS[at - 1], next = TOPICS[at + 1], n = sizeOf(topic)

  return (
    <>
      <header className="mb-10 grid grid-cols-1 items-end gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(240px,320px)]">
        <div>
          <div className="tp-title">
            <h1 ref={followText} className="text-title xl:text-h1">
              <span className="mo-vt-title">{title.slice(0, cut)}<span className="serif-accent text-grad">{title.slice(cut)}</span></span>
            </h1>
            <Link to={sectionPath(topic.id)} className="tp-solve">{n} problem{n === 1 ? '' : 's'} in {topic.name} <ArrowRight size={17} aria-hidden /></Link>
          </div>
          <p className="mt-5 max-w-[56ch] text-body text-ink-2">{summary}</p>
        </div>
        <GrowthCurve cost={complexity} />
      </header>

      <Arrive><div>{children}</div></Arrive>
      <ForTopic slug={slug} topic={topic} />

      <nav className="mt-20 grid grid-cols-1 gap-4 sm:grid-cols-2" aria-label="Neighbouring lessons">
        {prev ? <Neighbour topic={prev} back /> : <span className="hidden sm:block" />}
        {next && <Neighbour topic={next} />}
      </nav>
    </>
  )
}
