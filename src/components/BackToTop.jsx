import { useState, useEffect } from 'react'

// Floating scroll-back-up control. WCAG mobile spec calls for 44×44
// tap targets; the previous 40×40 was just under the line. Hover gets
// the rose glow shadow defined in the new shadow ramp; press scales
// down 5% for tactile feedback. Hidden until the user has scrolled
// 400px (otherwise it competes with above-the-fold actions).

const BackToTop = () => {
  const [show, setShow] = useState(false)

  useEffect(() => {
    // Not on a game page: its bottom bar keeps Restart in this very corner. And
    // not while something that uses the corner itself ([data-own-corner]) lies in it or
    // is about to: fading out takes a moment, and the page moves on meanwhile.
    const soon = 110
    const taken = () => [...document.querySelectorAll('[data-own-corner]')].some((el) => {
      const r = el.getBoundingClientRect()
      return r.bottom > window.innerHeight - 72 - soon && r.top < window.innerHeight - 16 + soon && r.right > window.innerWidth - 72
    })
    const onScroll = () => setShow(window.scrollY > 400 && !/^\/codex\/./.test(window.location.pathname) && !taken())
    window.addEventListener('scroll', onScroll, { passive: true })
    const grown = new ResizeObserver(onScroll) // what comes in late moves the rest without a scroll
    grown.observe(document.body)
    return () => { window.removeEventListener('scroll', onScroll); grown.disconnect() }
  }, [])

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={`glass-surface fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 sm:bottom-[max(1.5rem,env(safe-area-inset-bottom))] sm:right-6 z-50
                 w-11 h-11 sm:w-12 sm:h-12 rounded-full
                 text-ink-2 hover:text-accent
                 active:scale-[0.96]
                 transition-[color,opacity,transform,visibility] duration-200 motion-reduce:transition-none
                 flex items-center justify-center ${show ? '' : 'invisible opacity-0 translate-y-4'}`}
      aria-label="Back to top"
    >
      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
      </svg>
    </button>
  )
}

export default BackToTop
