// A rating in drawn stars: "2 of 3".
import { Star } from 'lucide-react'

export default function Stars({ value, of = 3, size = 14 }) {
  return (
    <span role="img" aria-label={`${value} of ${of} stars`} className="inline-flex gap-0.5 align-middle">
      {Array.from({ length: of }, (_, i) => (
        <Star key={i} size={size} strokeWidth={2} fill={i < value ? 'currentColor' : 'none'} className={i < value ? 'text-accent' : 'text-ink-1/30'} aria-hidden="true" />
      ))}
    </span>
  )
}
