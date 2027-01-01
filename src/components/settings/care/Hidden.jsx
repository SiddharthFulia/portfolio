// Settings → Storage: what takes room without being in the measurement. Only told: nothing
// of it can be cleaned from here.
import { ChevronDown } from 'lucide-react'
import { hiddenSays, size } from './rules'
import './care.css'

export default function Hidden({ hidden }) {
  const { title, lines } = hiddenSays(hidden)
  return (
    <details className="group cr-hidden">
      <summary><ChevronDown aria-hidden size={16} className="shrink-0 group-open:rotate-180" /><span>{title}</span></summary>
      <ul>
        {lines.map((l) => (
          <li key={l.key}>
            <p><span data-path={l.path || undefined}>{l.name}</span><span>{l.bytes == null ? 'not known' : size(l.bytes)}</span></p>
            {l.note && <p>{l.note}</p>}
          </li>
        ))}
      </ul>
    </details>
  )
}
