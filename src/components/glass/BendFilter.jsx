// One SVG filter that bends a backdrop with a map from bend.js. The box is in
// CSS px from the corner of the element that uses it.
const ONLY = {
  r: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0",
  g: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0",
  b: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0",
};

/** `shift`: px at the rim. `split`: how far red and blue part from green there.
    Splitting takes seven more passes per frame, so it is for small glass only. */
export default function BendFilter({ id, map, width, height, shift, split = 0 }) {
  const box = { x: 0, y: 0, width, height };
  const bend = (much) => <feDisplacementMap in="SourceGraphic" in2="map" scale={2 * shift * much} xChannelSelector="R" yChannelSelector="G" />;
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute", width: 0, height: 0, pointerEvents: "none" }}>
      <filter id={id} {...box} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={map} {...box} preserveAspectRatio="none" result="map" />
        {split ? (
          <>
            {/* red bends least and blue most: the thin colour edge of real glass */}
            {bend(1 - split)}
            <feColorMatrix values={ONLY.r} result="r" />
            {bend(1)}
            <feColorMatrix values={ONLY.g} result="g" />
            {bend(1 + split)}
            <feColorMatrix values={ONLY.b} result="b" />
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" />
          </>
        ) : bend(1)}
      </filter>
    </svg>
  );
}
