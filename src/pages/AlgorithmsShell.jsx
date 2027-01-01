// The frame around the topic pages (/algorithms/problems/<topic>) and the lessons
// (/algorithms/<lesson>): the list of all topics beside the page, a drawer where there
// is no room for it.
//
// One layout route, so the list stays mounted while somebody goes from page to page:
// it keeps its place, and only what is beside it changes.
import { lazy, Suspense, useEffect, useMemo } from 'react'
import { Link, Outlet, useLocation, useMatch } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import TopicShell from '../components/algorithms/TopicShell'
import { TOPICS_BY_SLUG } from '../components/algorithms/topics'
import { PageBoot } from '../components/loaders'
import useMedia from '../hooks/useMedia'
import SearchKey from '../algorithms/find/SearchKey'
import { homeOf } from '../algorithms/ui/topic/homes.js'
import TopicDrawer from '../algorithms/ui/topic/TopicDrawer'
import TopicList from '../algorithms/ui/topic/TopicList'
import { topicOf } from '../algorithms/ui/topic/topics.js'
import '../styles/bench.css'
import '../algorithms/ui/library.css'
import '../algorithms/ui/topic/topic.css'

const NotFound = lazy(() => import('./NotFound'))

// A lesson can belong to several topics: the one somebody comes from stays open.
let lately = null

export default function AlgorithmsShell() {
  // The layout route has no address of its own, so the parts of it are read here.
  const id = useMatch('/algorithms/problems/:topic')?.params.topic, slug = useMatch('/algorithms/:slug')?.params.slug
  const { pathname } = useLocation()
  const reduce = useReducedMotion()
  const beside = useMedia('(min-width: 1024px)')
  const lesson = slug ? TOPICS_BY_SLUG[slug] : null
  const topic = useMemo(() => (id ? topicOf(id) : lately?.topics.includes(slug) ? lately : homeOf(slug)), [id, slug])
  useEffect(() => { if (topic) lately = topic }, [topic])

  if (!topic) return <Suspense fallback={<PageBoot />}><NotFound /></Suspense>
  // No exit animation here, and no AnimatePresence: together with the lazy pages below
  // it left new pages at opacity 0. What comes in fades in, that is all.
  return (
    <div className="bench tp-frame page-top min-h-screen overflow-x-clip bg-bg pb-24 text-ink-1" style={{ '--hue': topic.hue }}>
      <div className="tp-cols">
        {beside && (
          <aside className="tp-side">
            <div className="tp-side-top"><Link to="/algorithms" className="tp-all"><ArrowLeft size={17} aria-hidden /> All topics</Link><SearchKey /></div>
            <TopicList topic={topic.id} lesson={lesson?.slug} keep />
          </aside>
        )}
        <div className="tp-main">
          {!beside && (
            <div className="tp-over">
              <Link to="/algorithms" className="tp-all"><ArrowLeft size={17} aria-hidden /> All topics</Link>
              <SearchKey />
              <TopicDrawer topic={topic.id} lesson={lesson?.slug} />
            </div>
          )}
          {!lesson ? (
            <Suspense fallback={<PageBoot />}><div key={pathname} className="page-fade-in"><Outlet /></div></Suspense>
          ) : (
            <TopicShell lesson={lesson} topic={topic}>
              <Suspense fallback={<PageBoot />}>
                {reduce ? (
                  <div className="topic-body"><Outlet /></div>
                ) : (
                  <motion.div key={pathname} className="topic-body" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
                    <Outlet />
                  </motion.div>
                )}
              </Suspense>
            </TopicShell>
          )}
        </div>
      </div>
    </div>
  )
}
