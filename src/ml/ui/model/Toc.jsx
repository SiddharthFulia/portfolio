// The list of contents beside the text. It marks the section that stands a third down the screen.
import { useEffect, useState } from 'react'

export function useHere(ids) {
  const [here, setHere] = useState(null), key = ids.join()
  useEffect(() => {
    const io = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) setHere(e.target.id) }, { rootMargin: '-33% 0px -66% 0px' })
    for (const id of key.split(',')) { const el = document.getElementById(id); if (el) io.observe(el) }
    return () => io.disconnect()
  }, [key])
  return here
}

export default function Toc({ parts, onGo }) {
  const here = useHere(parts.map((p) => p.id))
  return (
    <nav className="mlm-toc" aria-label="On this page">
      <ul>{parts.map((p) => <li key={p.id}><a href={`#${p.id}`} aria-current={p.id === here ? 'location' : undefined} onClick={(e) => { e.preventDefault(); onGo(p.id) }}>{p.name}</a></li>)}</ul>
    </nav>
  )
}
