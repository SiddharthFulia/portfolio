// A card with a stack of shadows. Needs Tailwind CSS 3.4 or 4.

// Each layer says: sideways, down, blur, spread, colour. The first one lies on top. The last
// two digits of a colour are how strong it is: 00 is nothing, ff is solid.
const SHADOWS = ['0px 8px 24px 0px #22d3ee60']

// Longer content makes the card larger and is not cut off. A shadow needs room (my-12), and
// "overflow-hidden" around the card would cut it.
const CARD = 'mx-auto my-12 grid w-fit place-items-center p-4 font-medium text-gray-200'

export default function ShadowCard({
  shadows = SHADOWS,
  card = '#1f2937',
  corners = 16, // px
  size = 180,   // px
  children = 'Any content',
}) {
  return (
    <div
      className={CARD}
      style={{
        boxShadow: shadows.join(', '),
        background: card,
        borderRadius: corners,
        minWidth: size,
        minHeight: size,
      }}
    >
      {children}
    </div>
  )
}
