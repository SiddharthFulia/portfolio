// Coloured text for the topic pages. Tailwind's pale -100 to -300 shades
// disappear on the light theme, so these mix the hue with the theme's ink.

export const TONE = {
  amber:   'text-accent',
  cyan:    'text-[color-mix(in_srgb,var(--cat-eng)_55%,rgb(var(--ink-1-c)))]',
  rose:    'text-[color-mix(in_srgb,var(--rose)_55%,rgb(var(--ink-1-c)))]',
  fuchsia: 'text-[color-mix(in_srgb,var(--fuchsia)_55%,rgb(var(--ink-1-c)))]',
  emerald: 'text-[color-mix(in_srgb,var(--cat-game)_55%,rgb(var(--ink-1-c)))]',
}

// The same as a colour value, for an SVG `fill` or an inline style.
export const svgTone = (color) => `color-mix(in srgb, ${color} 55%, rgb(var(--ink-1-c)))`
