// Small pictures for the arcade in the line style of lucide, with a light fill in
// their own colour. The game pages are dark in both themes, so one set of colours does.
import { createElement } from 'react'

const p = (d) => ['path', { d }]
const c = (cx, cy, r) => ['circle', { cx, cy, r }]
const LEAF = '#4ade80'

// { colour, shapes, green: stems and leaves }
const CROP_ART = {
  tomato: {
    colour: '#f87171',
    shapes: [p('M12 7.5c-2.6-1.5-9-.9-9 5.7C3 18 7 21 12 21s9-3 9-7.800c0-6.6-6.4-7.2-9-5.700Z')],
    green: [p('M12 7.500V3'), p('M7.5 6.3 12 7.500l4.5-1.2'), p('m9.5 10.5 2.5-3 2.5 3')],
  },
  corn: {
    colour: '#facc15',
    shapes: [p('M12 2c-3 1.8-4 5-4 8.500S9.3 18 12 19c2.7-1 4-5 4-8.500S15 3.8 12 2Z'), p('M8.3 8h7.4'), p('M8.2 12.500h7.6'), p('M12 2.500V17')],
    green: [p('M12 22c-5 0-7.5-4-7.5-9 3.5 1 6.5 4 7.5 9Z'), p('M12 22c5 0 7.5-4 7.5-9-3.5 1-6.5 4-7.5 9Z')],
  },
  wheat: {
    colour: '#eab308',
    shapes: [p('M12 2c-1.6 1.4-1.6 3.6 0 5 1.6-1.4 1.6-3.6 0-5Z'), p('M12 11.500c-.3-2.7-2-4.2-4.7-4.3.2 2.7 2 4.2 4.7 4.300Z'), p('M12 11.500c.3-2.7 2-4.2 4.7-4.3-.2 2.7-2 4.2-4.7 4.300Z'), p('M12 16.500c-.3-2.7-2-4.2-4.7-4.3.2 2.7 2 4.2 4.7 4.300Z'), p('M12 16.500c.3-2.7 2-4.2 4.7-4.3-.2 2.7-2 4.2-4.7 4.300Z'), p('M12 7v15')],
  },
  pumpkin: {
    colour: '#fb923c',
    shapes: [p('M12 7.500C9 5.5 2.5 7 2.5 13.500S8.5 22 12 20.500c3.5 1.5 9.5-.5 9.5-7S15 5.5 12 7.500Z'), p('M12 7.500c-3.5 2.5-3.5 10.5 0 13'), p('M12 7.500c3.5 2.5 3.5 10.5 0 13')],
    green: [p('M12 7.500c0-2.5.8-4 3-5')],
  },
  blueberry: {
    colour: '#818cf8',
    shapes: [c(8, 15.5, 5.5), c(16.5, 13, 4.5), p('m6.3 14.2 1.7 1.3 1.7-1.3'), p('m15.2 12 1.3 1 1.3-1')],
    green: [p('M12 8c-.5-3.5 2-5.5 6-5.500C18 6 16 8 12 8Z')],
  },
  carrot: {
    colour: '#fb923c',
    shapes: [p('M2.3 21.700S5.8 11.8 8.6 9a4.5 4.5 0 0 1 6.4 6.400c-2.8 2.8-12.7 6.3-12.7 6.300Z'), p('m8.6 14-2-2'), p('M15.3 15 12.9 12.5')],
    green: [p('M22 9s-1.3-2-3.5-2S15 9 15 9s1.3 2 3.5 2S22 9 22 9Z'), p('M15 2s-2 1.3-2 3.500S15 9 15 9s2-1.3 2-3.500S15 2 15 2Z')],
  },
  sunflower: {
    colour: '#fbbf24',
    shapes: [c(12, 8.5, 2.7), ...[0, 60, 120, 180, 240, 300].map((a) => ['path', { d: 'M10.7 6.100c-.9-2 .1-3.9 1.3-4.6 1.2.7 2.2 2.6 1.3 4.6', transform: `rotate(${a} 12 8.5)` }])],
    green: [p('M12 15.500V22'), p('M12 21c-3.5 0-5-1.5-5.5-4 3 0 5 1.3 5.5 4Z')],
  },
}

const EYE = c(17.5, 11, 0.4)
const FISH = {
  slim: [p('M7 12c3-4 6.5-5 9-5 3 0 5 2.5 6 5-1 2.5-3 5-6 5-2.5 0-6-1-9-5Z'), p('M7 12 2 8v8Z'), EYE],
  tall: [p('M7 12c1.5-5 5-7.5 8.5-7.500S21 8 22 12c-1 4-3 7.5-6.5 7.500S8.5 17 7 12Z'), p('M7 12 2 7.500v9Z'), p('M13 5v14'), EYE],
  whiskers: [p('M6.5 12c3-4 6-5 9-5 3.5 0 5.5 2.5 5.5 5s-2 5-5.5 5c-3 0-6-1-9-5Z'), p('M6.5 12 2 8.500v7Z'), p('m20 14.5 2 3'), p('M18 15.500V19'), EYE],
  sword: [p('M6 12c2.5-3 5-4 7.5-4 2 0 3.5 1.5 4.5 4-1 2.5-2.5 4-4.5 4-2.5 0-5-1-7.5-4Z'), p('M6 12 2 7v10Z'), p('M18 12h5'), p('M11 8.3 12.5 4l2.5 4.2'), c(15, 11.2, 0.4)],
  shark: [p('M6 12.500C9 9 12.5 8 15.5 8c3 0 5.5 1.5 7 4-1.5 2-4 3.5-7 3.5-3.5 0-6.5-.5-9.5-3Z'), p('M6 12.5 2 6.500l1 5.5-1 5Z'), p('m11.5 8.5 1-5.5 4 5.2'), p('m13 15.5-1.5 4 4.5-4'), p('m18.5 13.5 1.5-.5'), c(18.2, 10.8, 0.4)],
  angler: [p('M7 13c1.5-4.5 4.5-6 7.5-6C19 7 21 10 21 13s-2.5 6.5-6.5 6.500C11 19.5 8.5 17.5 7 13Z'), p('m7 13-5-3.500V17Z'), p('M14.5 7c0-3 2-4.5 5-4'), c(20.5, 3.7, 1), p('M21 14h-4.500l1.2 1.5-1.7 1'), c(16.5, 10.8, 0.4)],
}
const FISH_SHAPE = {
  minnow: 'slim', perch: 'tall', bass: 'slim', trout: 'slim', catfish: 'whiskers', tuna: 'slim',
  swordfish: 'sword', grouper: 'tall', shark: 'shark', anglerfish: 'angler',
}

const draw = (list, fill) => list.map(([tag, props], i) => createElement(tag, { key: i, ...props, fill }))

function Art({ size, colour, shapes, green, className = '' }) {
  const tint = (col) => `color-mix(in srgb, ${col} 28%, transparent)`
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      {green && <g stroke={LEAF}>{draw(green, tint(LEAF))}</g>}
      <g stroke={colour}>{draw(shapes, tint(colour))}</g>
    </svg>
  )
}

export function CropArt({ id, size = 20, className }) {
  const art = CROP_ART[id]
  return art ? <Art {...art} size={size} className={className} /> : null
}

export function FishArt({ id, colour, size = 20, className }) {
  return <Art shapes={FISH[FISH_SHAPE[id]] || FISH.slim} colour={colour} size={size} className={className} />
}
