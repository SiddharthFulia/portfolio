// A set of problems on pages of 25, with a heading wherever another topic or level begins.
// A page that follows begins at its top, so nobody has to scroll back up.
//
//   <List groups={arranged(…)} page={2} onPage={setPage} solved={solved} noteOf={p => '…'} head={<p>312 problems</p>} />
import { memo, useLayoutEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '../../../components/ui'
import { useLenis } from '../../../components/redesign/motion/SmoothScroll'
import { jumpTo } from '../../../components/redesign/ui/underHeader'
import { sectionPath } from '../../entry.js'
import { Stair } from '../Practice'
import Rows from '../topic/Rows'
import { pageOf } from './select.js'
import './levels.css'
import './set.css'

/** The pages around this one, the first and the last: [1, null, 4, 5, 6, null, 33] */
const around = (page, pages) => {
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) < 2 || (page < 4 && n < 5) || (page > pages - 3 && n > pages - 4))
  return near.flatMap((n, i) => (i && n - near[i - 1] > 1 ? [null, n] : [n]))
}
function Pages({ page, pages, onPage, small = false }) {
  if (pages < 2) return null
  const way = (to, name, sign) => <Button variant="bare" className="as-way" aria-label={name} disabled={to < 1 || to > pages} onClick={() => onPage(to)}>{sign}</Button>
  return (
    <nav className="as-pages" data-small={small || undefined} aria-label={small ? 'Pages, above the list' : 'Pages'}>
      {way(page - 1, 'The page before', <ChevronLeft size={20} aria-hidden />)}
      {small ? <span>{page} of {pages}</span> : (
        <>
          <span className="as-page-said">{page} of {pages}</span>
          {around(page, pages).map((n, i) => (n ? <Button key={n} variant="bare" className="as-page" aria-label={`Page ${n}`} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>{n}</Button> : <i key={`gap-${i}`} aria-hidden>…</i>))}
        </>
      )}
      {way(page + 1, 'The next page', <ChevronRight size={20} aria-hidden />)}
    </nav>
  )
}

export default memo(function List({ groups, page, onPage, solved, noteOf, head }) {
  const box = useRef(null), turned = useRef(false), lenis = useLenis()
  const shown = useMemo(() => pageOf(groups, page), [groups, page])
  useLayoutEffect(() => {
    if (!turned.current) return
    turned.current = false
    const over = box.current.getBoundingClientRect().top - 90
    if (over < 0) { jumpTo(Math.max(0, Math.ceil(window.scrollY + over)), lenis); box.current.focus({ preventScroll: true }) }
  }, [shown.page, lenis])
  const turn = (n) => { turned.current = true; onPage(n) }
  const many = shown.pages > 1
  return (
    <div ref={box} className="as-list" tabIndex={-1} role="region" aria-label={many ? `Problems, page ${shown.page} of ${shown.pages}` : 'Problems'}>
      <div className="as-head">{head}<Pages small page={shown.page} pages={shown.pages} onPage={turn} /></div>
      {shown.groups.map((g) => {
        const done = groups.find((x) => x.key === g.key).rows.reduce((n, p) => n + !!solved[p.slug], 0)
        return (
          <section key={g.key} aria-label={g.name}>
            {g.name && <h3 className="as-group">{g.level && <Stair id={g.level} />}{g.topic ? <Link to={sectionPath(g.topic)}>{g.name}</Link> : g.name}<small>{done > 0 ? `${done} of ${g.all} solved` : g.all}</small></h3>}
            <Rows list={g.rows} solved={solved} noteOf={noteOf} plain={!!g.level} />
          </section>
        )
      })}
      <Pages page={shown.page} pages={shown.pages} onPage={turn} />
    </div>
  )
})
