// The engine page's explanation as a book that lies open. Scrolling turns its
// pages, and so do the arrow keys, a pulled corner, a swipe and two buttons.
//
// The text is ordinary HTML in reading order. Without motion the pages simply
// change; where they do not fit the window they become a list of cards.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '../../ui'
import { still } from '../../redesign/motion'
import { useLenis } from '../../redesign/motion/SmoothScroll'
import { afterPaint } from '../afterPaint'
import { createBook } from './book'
import { CoverFigure } from './figures'
import { PAGES } from './pages'
import './book.css'

const COVER_MS = 1500

const Arrow = ({ d }) => <svg viewBox='0 0 24 24' width='20' height='20' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden><path d={d} /></svg>

// The closed cover, which opens once when the page is entered.
function useCover(bookRef, calm) {
  const [closed, setClosed] = useState(() => !calm && !window.location.hash)
  useEffect(() => {
    if (!closed) return undefined
    const book = bookRef.current, lid = book.querySelector('.bk-lid')
    let runs = []
    const cancel = afterPaint(() => {
      const timing = { duration: COVER_MS, delay: 260, easing: 'cubic-bezier(.5, .04, .22, 1)', fill: 'both' }
      runs = [
        lid.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }], timing),
        book.animate([{ transform: 'translateX(var(--closed-shift))' }, { transform: 'none' }], timing),
      ]
      // One page at a time: there is no left side for the cover to lie on.
      if (getComputedStyle(book).getPropertyValue('--per') === '1') runs.push(lid.lastElementChild.animate({ opacity: [1, 1, 0], offset: [0, 0.35, 0.9] }, timing))
      runs[0].finished.then(() => setClosed(false), () => {})
    })
    // Someone who is already on their way does not wait for it.
    const hurry = () => runs.forEach((run) => run.updatePlaybackRate(3))
    window.addEventListener('scroll', hurry, { passive: true })
    window.addEventListener('keydown', hurry)
    return () => {
      cancel()
      runs.forEach((run) => run.cancel())
      window.removeEventListener('scroll', hurry)
      window.removeEventListener('keydown', hurry)
    }
  }, [bookRef, closed])
  return closed
}

export default function EngineBook() {
  const [calm] = useState(still)
  const trackRef = useRef(null), pinRef = useRef(null), bookRef = useRef(null), engine = useRef(null)
  const [{ spread, per }, setPlace] = useState({ spread: 0, per: 2 })
  const closed = useCover(bookRef, calm)
  const lenis = useLenis()
  const lenisRef = useRef(null)

  useLayoutEffect(() => {
    engine.current = createBook({
      track: trackRef.current, pin: pinRef.current, book: bookRef.current, calm,
      onSpread: (k, pagesEach) => setPlace((was) => (was.spread === k && was.per === pagesEach ? was : { spread: k, per: pagesEach })),
      scrollTo(y, now) {
        if (lenisRef.current) lenisRef.current.scrollTo(y, now ? { immediate: true, force: true } : { duration: 0.8 })
        else window.scrollTo({ top: y, behavior: now ? 'instant' : 'smooth' })
      },
    })
    return () => engine.current.destroy()
  }, [calm])

  // The scroll provider starts every page at the top, so a chapter in the
  // address is opened a frame later.
  useEffect(() => {
    lenisRef.current = lenis
    const raf = requestAnimationFrame(() => engine.current.byHash(true))
    return () => cancelAnimationFrame(raf)
  }, [lenis])

  const first = spread * per + 1, end = first + per > PAGES.length
  return (
    <section ref={trackRef} className='book-track' aria-label='How the engine picks a move, a book'>
      <svg width='0' height='0' className='absolute' aria-hidden>
        <linearGradient id='bk-grad' x2='1' y2='0.6'><stop stopColor='#f6b23c' /><stop offset='0.55' stopColor='var(--rose)' /><stop offset='1' stopColor='var(--fuchsia)' /></linearGradient>
      </svg>
      <div ref={pinRef} className='book-pin'>
        <div ref={bookRef} className='book' data-closed={closed ? '' : undefined}>
          <div className='bk-lying'>
            <div className='bk-stack bk-stack-left' aria-hidden /><div className='bk-stack bk-stack-right' aria-hidden />
            <div className='bk-shelf' tabIndex={-1}>
              {PAGES.map(({ id, body }, i) => (
                <article key={id} id={id} className='bk-page' data-side={i % 2 ? 'right' : 'left'} aria-label={`Page ${i + 1}`}>
                  {body}
                  <span className='bk-folio' aria-hidden>{i + 1}</span>
                </article>
              ))}
            </div>
            <div className='bk-landing' aria-hidden inert='' />
            <div className='bk-cast bk-cast-right' aria-hidden /><div className='bk-cast bk-cast-left' aria-hidden />
            <div className='bk-ribbon' aria-hidden />
            <div className='bk-corner' data-way='-1' aria-hidden /><div className='bk-corner' data-way='1' aria-hidden />
          </div>
          <div className='bk-turn' aria-hidden inert='' />
          {closed && (
            <div className='bk-lid' aria-hidden inert=''>
              <div className='bk-lid-front'><CoverFigure /><p>How the engine <em>picks a move</em></p></div>
              <div className='bk-lid-back'><div className='bk-page' data-side='left'>{PAGES[0].body}</div></div>
            </div>
          )}
        </div>
        <div className='bk-bar'>
          <a href='#engine' className='bk-skip'>Skip to the board</a>
          <Button className='bk-button' shape='circle' aria-label='Previous page' disabled={spread === 0} onClick={() => engine.current.by(-1)} icon={<Arrow d='M15 5l-7 7 7 7' />} />
          <p className='bk-place' aria-live='polite'><span>{per === 2 ? 'Pages ' : 'Page '}</span>{per === 2 ? `${first} and ${first + 1}` : first} of {PAGES.length}</p>
          <Button className='bk-button' shape='circle' aria-label='Next page' disabled={end} onClick={() => engine.current.by(1)} icon={<Arrow d='M9 5l7 7-7 7' />} />
        </div>
      </div>
    </section>
  )
}
