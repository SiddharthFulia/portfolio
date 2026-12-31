// Who plays, in the bar over the game. From three on it is everybody's whole name or
// nobody's: where they don't fit there are only the heads, and a screen reader reads the names.
import { useLayoutEffect, useRef, useState } from 'react'
import Avatar from '../characters/AvatarPicture'

export default function People({ seats }) {
  const here = seats.filter(Boolean), many = here.length > 2, first = useRef(null), [tight, setTight] = useState(false)
  useLayoutEffect(() => {
    if (!many) return undefined
    const bar = first.current.parentElement
    const fit = () => {
      const gap = parseFloat(getComputedStyle(bar).columnGap) || 0, own = parseFloat(getComputedStyle(first.current).columnGap) || 0
      // scrollWidth: a name that is cut or put away still says how long it is.
      const need = [...bar.children].reduce((sum, { firstElementChild: head, lastElementChild: name }) => sum + head.offsetWidth + own + name.scrollWidth + 1 + gap, -gap)
      setTight(need > bar.clientWidth)
    }
    fit()
    const box = new ResizeObserver(fit)
    box.observe(bar)
    return () => box.disconnect()
  }, [many, here.map((s) => s.name).join('\n')]) // eslint-disable-line react-hooks/exhaustive-deps
  return here.map((s, i) => (
    <span key={s.pid} ref={i ? undefined : first} className="frame-person" data-heads={(many && tight) || undefined} data-whole={(many ? !tight : s.name.length < 6) || undefined}>
      <Avatar look={s.look} size={34} crop="head" /><span>{s.name}</span>
    </span>
  ))
}
