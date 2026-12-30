// Over the scene while one runs: what has been picked up, the breath beside the
// runner, and what has just been won. The game writes into it straight from its
// loop, React only builds it.
//   const hud = useRef()   <Hud ref={hud} />
//   hud.current.coins(12, row)  .gems(2)  .breath(0..1, x, y, tall, on)
//   .monkey(1..0)  how long it stays close    .say('Mission done', 'more')  .won(…) the same, longer  .warn(…)  .clear()
import { forwardRef, useImperativeHandle, useRef } from 'react'
import { Check, ChevronsRight } from 'lucide-react'
import './temple.css'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const bump = (el, by = 1.28) => { if (el && !calm.matches) el.animate([{ transform: `scale(${by})` }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }) }

const Coin = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#b9780f" /><circle cx="16" cy="15" r="12.4" fill="#ffc63d" /><circle cx="16" cy="15" r="8" fill="none" stroke="#b9780f" strokeWidth="2.4" /><path d="M16 7v16M8 15h16" stroke="#b9780f" strokeWidth="2.4" /><path d="M6.5 11a10.5 10.5 0 0 1 7-6" fill="none" stroke="#fff3c4" strokeWidth="2" strokeLinecap="round" /></svg>
)
const Gem = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2l9 9-9 19L7 11z" fill="#b13cf0" /><path d="M16 2l9 9H7z" fill="#f2a6ff" /><path d="M16 2l4 9-4 19-4-19z" fill="#e05cff" /><path d="M16 2l4 9h-8z" fill="#ffd9ff" /></svg>
)

const Ape = () => (
  <svg viewBox="0 0 32 32" className="tr-face" aria-hidden="true"><path d="M16 1l3 4 5-2 0 5 6 1-3 5 4 4-5 2 0 6-6-1-4 6-4-6-6 1 0-6-5-2 4-4-3-5 6-1 0-5 5 2z" fill="#ffb52e" /><path d="M16 8c6 0 8 4 8 8 0 6-4 10-8 10s-8-4-8-10c0-4 2-8 8-8z" fill="#3f8fd0" /><path d="M10 14.5l5 2M22 14.5l-5 2" stroke="#10131f" strokeWidth="2.6" strokeLinecap="round" /><path d="M12.5 22.5q3.5-2.6 7 0" fill="none" stroke="#10131f" strokeWidth="2" strokeLinecap="round" /></svg>
)

export default forwardRef(function Hud(_, ref) {
  const monkey = useRef(null), coins = useRef(null), gems = useRef(null), breath = useRef(null), row = useRef(null), toast = useRef(null), gemSign = useRef(null)
  const until = useRef({})

  useImperativeHandle(ref, () => {
    const later = (key, ms, then) => { clearTimeout(until.current[key]); until.current[key] = setTimeout(then, ms) }
    return {
      coins(n, inRow) {
        coins.current.lastChild.textContent = n
        bump(coins.current)
        row.current.textContent = `+${inRow}`
        row.current.dataset.on = ''
        bump(row.current, 1.4)
        later('row', 700, () => { if (row.current) delete row.current.dataset.on })
      },
      gems(n) {
        gems.current.lastChild.textContent = n
        bump(gems.current, 1.5)
        const el = gemSign.current
        el.dataset.on = ''
        bump(el, 0.6)
        later('gem', 1500, () => delete el.dataset.on)
      },
      place(x, y, size) { row.current.parentNode.style.transform = `translate(${x}px, ${y}px)`; row.current.parentNode.style.setProperty('--tall', `${size}px`) },
      breath(left, on) {
        const el = breath.current
        el.style.setProperty('--left', left.toFixed(3))
        el.toggleAttribute('data-on', left < 0.995 || on)
        el.toggleAttribute('data-low', left < 0.28)
      },
      monkey(left) {
        monkey.current.style.setProperty('--left', left.toFixed(3))
        monkey.current.toggleAttribute('data-on', left > 0)
      },
      warn(text, small) { this.say(text, small, true) },
      won(text, small) { this.say(text, small, false, 5000) },
      say(text, small, warns = false, ms = 2800) {
        const el = toast.current
        el.toggleAttribute('data-warns', warns)
        el.lastChild.children[0].textContent = text
        el.lastChild.children[1].textContent = small ?? ''
        el.dataset.on = ''
        later('toast', ms, () => delete el.dataset.on)
      },
      clear() {
        coins.current.lastChild.textContent = gems.current.lastChild.textContent = 0
        for (const el of [row.current, toast.current, gemSign.current]) delete el.dataset.on
        for (const el of [breath.current, monkey.current]) el.removeAttribute('data-on')
      },
    }
  }, [])

  return (
    <div className="tr-hud">
      <div className="tr-bag">
        <p ref={coins}><Coin /><span className="sr-only">Coins </span><b>0</b></p>
        <p ref={gems}><Gem /><span className="sr-only">Gems </span><b>0</b></p>
      </div>
      <div className="tr-top">
        <p ref={gemSign} className="tr-gem"><Gem /><span><b>+25 m</b>The monkey falls back</span></p>
        <p ref={toast} className="tr-toast" role="status"><Check size={22} aria-hidden="true" /><Ape /><span><b /><small /></span></p>
      </div>
      <div className="tr-by">
        <b ref={row} className="tr-row" aria-hidden="true" />
        <span ref={monkey} className="tr-breath tr-ape" aria-hidden="true">
          <svg viewBox="0 0 24 80"><path d="M18 76A74 74 0 0 1 18 4" pathLength="1" /><path d="M18 76A74 74 0 0 1 18 4" pathLength="1" className="tr-left" /></svg>
          <Ape />
        </span>
        <span ref={breath} className="tr-breath" aria-hidden="true">
          <svg viewBox="0 0 24 80"><path d="M6 76A74 74 0 0 0 6 4" pathLength="1" /><path d="M6 76A74 74 0 0 0 6 4" pathLength="1" className="tr-left" /></svg>
          <ChevronsRight size={16} />
        </span>
      </div>
    </div>
  )
})
