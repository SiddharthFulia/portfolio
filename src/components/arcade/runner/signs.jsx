// The signs of the power-ups, drawn in a field of 64 x 64 around (32, 32).
export const SIGNS = {
  magnet: {
    name: 'Magnet', hue: '#ff7a59',
    Sign: () => (
      <g fill="none" strokeWidth="8">
        <path d="M21 22v11a11 11 0 0 0 22 0V22" stroke="#ff7a59" />
        <path d="M21 18v7M43 18v7" stroke="#f4f1ea" />
      </g>
    ),
  },
  shield: {
    name: 'Shield', hue: '#5fd0e8',
    Sign: () => (
      <g>
        <path d="M32 14l15 5v12c0 10-6 16-15 20-9-4-15-10-15-20V19z" fill="#5fd0e8" />
        <path d="M32 14l15 5v12c0 10-6 16-15 20z" fill="#2f9fbd" />
      </g>
    ),
  },
  boost: {
    name: 'Boost', hue: '#ffd25e',
    Sign: () => <path d="M36 12L18 36h12l-3 16 19-26H33z" fill="#ffd25e" />,
  },
  sprint: {
    name: 'Sprint', hue: '#8fe388',
    Sign: () => <path d="M14 20l12 12-12 12M27 20l12 12-12 12M40 20l12 12-12 12" fill="none" stroke="#8fe388" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />,
  },
}
SIGNS.multiplier = SIGNS.boost
