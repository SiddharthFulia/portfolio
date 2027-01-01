// The star of a question with the number everybody gave, in lists and on its page.
//
//   <Star slug title />          44 px high, never wider than 92 px, and as wide from the beginning
//   <Star slug title small />    for the rows of a list
//
// A press shows at once; the number is put right by the server's answer (store.js). On a
// server without stars there is nothing at all.
import { memo, useRef } from 'react'
import { Star as Sign } from 'lucide-react'
import { Button } from '../../components/ui'
import { play, SPRING } from '../../components/redesign/motion/play'
import { star, useStar } from './store.js'
import './mine.css'

// 999, 1.1k, 12k: in a row there is room for four signs. What is read out says the whole number.
const compact = (n) => (n < 1000 ? String(n) : n < 10_000 ? `${Math.floor(n / 100) / 10}k` : `${Math.floor(n / 1000)}k`)
const people = (n) => (n === null ? '' : n === 0 ? ', no stars yet' : `, ${n.toLocaleString('en-US')} ${n === 1 ? 'star' : 'stars'}`)

export default memo(function Star({ slug, title, small = false }) {
  const { on, count, trouble, old } = useStar(slug), sign = useRef(null)
  if (old) return null
  const press = () => {
    star(slug, !on)
    play(sign.current, on ? [{ scale: 0.8 }, { scale: 1 }] : [{ scale: 0.6, rotate: '-30deg' }, { scale: 1.25, rotate: '6deg', offset: 0.55 }, { scale: 1, rotate: '0deg' }], { duration: on ? 220 : 460, easing: SPRING })
  }
  return (
    <span className="am-star" data-small={small || undefined}>
      <Button variant="bare" aria-pressed={on} data-on={on || undefined} aria-label={`Star for ${title}${people(count)}`} title={trouble || (on ? 'Take the star away' : 'Star it')} onClick={press}>
        <span ref={sign} aria-hidden><Sign size={small ? 17 : 19} strokeWidth={1.8} /></span>
        <small aria-hidden>{!count ? '' : small ? compact(count) : count < 10_000 ? count.toLocaleString('en-US') : compact(count)}</small>
      </Button>
      {trouble && <span role="alert" className="am-trouble">{trouble}</span>}
    </span>
  )
})
