// The one field of the page. Until somebody touches it, it types a few examples
// by itself, once, and tells the page about each so the board can answer.
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Search, X } from 'lucide-react'
import { Button } from '../ui'

const EXAMPLES = ['1.1.1.1', 'example.com', '100 USD to EUR', 'AS15169', 'Times Square', '9780140328721']
const wait = (ms) => new Promise((go) => { setTimeout(go, ms) })

export default function ClueField({ value, onChange, onGo, onExample, autoDemo = true, wrong }) {
  const input = useRef(null)
  const ghost = useRef(null)
  const [demo, setDemo] = useState(() => autoDemo && !value && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const show = useRef(onExample)
  show.current = onExample

  useEffect(() => {
    if (!demo) return undefined
    let on = true
    ;(async () => {
      await wait(900)
      for (const text of EXAMPLES) {
        show.current(null)
        for (let i = 1; i <= text.length && on; i++) { if (ghost.current) { ghost.current.textContent = text.slice(0, i); ghost.current.dispatchEvent(new CustomEvent('pond:key', { bubbles: true })) } await wait(46) }
        if (!on) return
        show.current(text)
        await wait(2300)
        while (on && document.hidden) await wait(500)
      }
      if (on) { show.current(null); setDemo(false) }
    })()
    // A click or a key anywhere means that somebody is at work.
    const stop = () => { on = false; show.current(null); setDemo(false) }
    window.addEventListener('pointerdown', stop, { once: true })
    window.addEventListener('keydown', stop, { once: true })
    return () => { on = false; window.removeEventListener('pointerdown', stop); window.removeEventListener('keydown', stop) }
  }, [demo])

  return (
    <form role="search" className="osint-field" onSubmit={(e) => { e.preventDefault(); if (value.trim()) onGo(); else input.current.focus() }}>
      <Search aria-hidden size={24} className="shrink-0 text-ink-2" />
      <input
        ref={input} type="search" name="clue" enterKeyHint="search" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
        aria-label="What do you want to look up?" aria-describedby="osint-reading" aria-invalid={wrong || undefined}
        placeholder={demo ? '' : 'Address, domain, number, name'}
        value={value} onChange={(e) => onChange(e.target.value)}
      />
      {demo && !value && <span aria-hidden className="osint-ghost"><span ref={ghost} /></span>}
      {value && <Button variant="subtle" aria-label="Clear" className="!min-h-[3rem] !w-12 !shrink-0 !rounded-full !p-0" icon={<X aria-hidden size={20} />} onClick={() => { onChange(''); input.current.focus() }} />}
      <Button variant="primary" htmlType="submit" aria-label="Look it up" className="!min-h-[3rem] !w-12 !shrink-0 !rounded-2xl !p-0 !text-[17px] !font-semibold sm:!min-h-[3.25rem] sm:!w-auto sm:!px-7">
        <span className="hidden sm:inline">Look it up</span><ArrowRight aria-hidden size={22} className="sm:hidden" />
      </Button>
    </form>
  )
}
