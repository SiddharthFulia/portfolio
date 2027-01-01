// The three places as small line drawings. What moves in them is true: the lamps of the
// server are lit while it answers, the fans of the card turn while it works.
export function Browser() {
  return (
    <svg viewBox="0 0 64 44" aria-hidden="true">
      <rect x="6" y="5" width="52" height="34" rx="5" />
      <path d="M6 13.5h52" />
      <path d="M11 9.3h.01M15 9.3h.01M19 9.3h.01" data-thick="" />
      <path d="M13 32c5 0 6-3 9-8s6-5 10-5 6 2 9 2 6-1 10-1" data-hot="" />
    </svg>
  )
}
export function Server({ on }) {
  return (
    <svg viewBox="0 0 64 44" aria-hidden="true" data-on={on || undefined}>
      <rect x="9" y="4" width="46" height="11" rx="3" /><rect x="9" y="17" width="46" height="11" rx="3" /><rect x="9" y="30" width="46" height="11" rx="3" />
      <path d="M28 9.500h20M28 22.500h20M28 35.500h20" data-faint="" />
      <path d="M15.500 9.500h.01M15.500 22.500h.01M15.500 35.500h.01" data-thick="" data-hot="" />
      <path d="M20.500 9.500h.01M20.500 22.500h.01M20.500 35.500h.01" data-thick="" data-faint="" />
    </svg>
  )
}
const BLADES = [0, 60, 120, 180, 240, 300]
const Fan = ({ x }) => (
  <g transform={`translate(${x} 21)`}>
    <circle r="9" />
    <g className="mlf-fan" data-hot="">{BLADES.map((a) => <path key={a} d="M0-1.800C1.600-3.800 1.400-5.800-.6-7.200" transform={`rotate(${a})`} />)}</g>
    <circle r="1.400" />
  </g>
)
export function Card({ works }) {
  return (
    <svg viewBox="0 0 64 44" aria-hidden="true" data-works={works || undefined}>
      <path d="M4 5v34M4 8h52a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H4" />
      <path d="M13 34v4.500h22V34M17 34v4.500M21 34v4.500M25 34v4.500M29 34v4.500" data-faint="" />
      <Fan x={21} /><Fan x={45} />
    </svg>
  )
}
/** One way in, three out, and the one that is taken. */
export function Automatic() {
  return (
    <svg viewBox="0 0 64 44" aria-hidden="true">
      <path d="M24 22h6c8 0 6-14 14-14h3M30 22c8 0 6 14 14 14h3" data-faint="" />
      <path d="M17 22h30" data-hot="" />
      <circle cx="11" cy="22" r="5.500" />
      <circle cx="53" cy="8" r="4" data-faint="" /><circle cx="53" cy="36" r="4" data-faint="" /><circle cx="53" cy="22" r="4" data-hot="" />
    </svg>
  )
}
export const PICTURE = { browser: Browser, server: Server, gpu: Card, Automatic }
