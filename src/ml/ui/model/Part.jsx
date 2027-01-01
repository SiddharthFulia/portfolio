// One section below the first screen. On a phone it folds, so that the headings together
// are the list of contents; on a wide screen it is always open. `data-stay`: after Back the
// part that was in view is held in place, for the stage above it may have another height by then.
import { ChevronDown } from 'lucide-react'
import Hold from './Hold'

export const Heading = ({ of }) => { const i = of.lastIndexOf(' ') + 1; return <>{of.slice(0, i)}<span className="serif-accent text-grad">{of.slice(i)}</span></> }

export default function Part({ id, title, fold, open, onToggle, children }) {
  const head = <h2 id={`${id}-title`} className="text-h2"><Heading of={title} /></h2>
  if (!fold) return <section id={id} data-stay={id} tabIndex={-1} aria-labelledby={`${id}-title`} className="mlm-part">{head}<div className="mlm-in"><Hold>{children}</Hold></div></section>
  return (
    <details id={id} data-stay={id} className="mlm-part" open={open} onToggle={(e) => onToggle(e.currentTarget.open)}>
      <summary>{head}<ChevronDown size={22} aria-hidden /></summary>
      <div className="mlm-in"><Hold>{children}</Hold></div>
    </details>
  )
}
