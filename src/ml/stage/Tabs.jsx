// The names of the pictures in one line, whole words at every width: what does not fit goes into a menu at the end.
import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Dropdown } from 'antd'
import { Button } from '../../components/ui'

const MORE = 44
/** Which of the tabs fit into `room`: the one in use is always among them. */
export function fitting(widths, room, on) {
  const sum = widths.reduce((a, b) => a + b, 0)
  if (sum <= room) return widths.map((_, i) => i)
  const out = [on]
  let left = room - MORE - widths[on]
  for (let i = 0; i < widths.length; i++) if (i !== on) { if (widths[i] > left) break; left -= widths[i]; out.push(i) }
  return out.sort((a, b) => a - b)
}

export default function Tabs({ list, on, onChoose, label = 'Pictures' }) {
  const box = useRef(null), all = useRef(null), [shown, setShown] = useState(null), key = list.map((p) => p.name).join('\n')
  useLayoutEffect(() => {
    const look = () => { const next = fitting([...all.current.children].map((e) => Math.ceil(e.getBoundingClientRect().width)), box.current.clientWidth, on); setShown((old) => (old && old.join() === next.join() ? old : next)) }
    look()
    const see = new ResizeObserver(look)
    see.observe(box.current); see.observe(all.current)
    return () => see.disconnect()
  }, [key, on])
  const seen = shown ?? [on], rest = list.map((_, i) => i).filter((i) => !seen.includes(i))
  const along = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && e.target.getAttribute('role') === 'tab') { e.preventDefault(); onChoose(list[(on + d + list.length) % list.length].id) } }
  return (
    <div ref={box} className="mls-tabs" data-alone={seen.length === 1 || undefined}>
      <span ref={all} className="mls-tabs-all" aria-hidden="true">{list.map((p) => <span key={p.id}>{p.name}</span>)}</span>
      <div role="tablist" aria-label={label} onKeyDown={along}>
        {seen.map((i) => list[i] && <Button key={list[i].id} variant="bare" role="tab" aria-selected={i === on} tabIndex={i === on ? 0 : -1} onClick={() => onChoose(list[i].id)}>{list[i].name}</Button>)}
      </div>
      {rest.length > 0 && (
        <Dropdown trigger={['click']} placement="bottomRight" menu={{ items: rest.map((i) => ({ key: list[i].id, label: list[i].name })), onClick: ({ key: id }) => onChoose(id) }}>
          <Button variant="bare" className="mls-tabs-more" aria-label={`${rest.length} more: ${rest.map((i) => list[i].name).join(', ')}`} title="More pictures"><ChevronDown size={18} aria-hidden="true" /></Button>
        </Dropdown>
      )}
    </div>
  )
}
