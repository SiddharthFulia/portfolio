// Sizes of words: growing with the page, and in steps.
const round = (v, d = 4) => Math.round(v * 10 ** d) / 10 ** d + 0;
const clampTo = (v, a, b) => Math.min(Math.max(a, b), Math.max(Math.min(a, b), v));

/** The size in px on a page of this width. */
export const fluid = ({ min, max, from, to }, width) => clampTo(+min + ((max - min) * (width - from)) / (to - from), +min, +max);

/** The same as CSS: clamp(smallest, what grows, largest). A part in rem keeps it growing when people zoom. */
export function fluidCss({ min, max, from, to, root = 16 }) {
  const slope = (max - min) / (to - from), start = min - slope * from, rem = (v) => `${round(v / root)}rem`;
  if (!slope) return rem(min);
  const grows = `${start ? `${rem(start)} ${slope < 0 ? "-" : "+"} ` : slope < 0 ? "-" : ""}${round(Math.abs(slope) * 100)}vw`;
  return `clamp(${rem(Math.min(min, max))}, ${grows}, ${rem(Math.max(min, max))})`;
}

export const SCALES = [[1.067, "minor second"], [1.125, "major second"], [1.2, "minor third"], [1.25, "major third"], [1.333, "perfect fourth"], [1.414, "augmented fourth"], [1.5, "perfect fifth"], [1.618, "golden ratio"]];
export function scaleOf({ base, ratio, own, up, down, whole }) {
  const k = ratio === "own" ? own : Number(ratio);
  return Array.from({ length: up + down + 1 }, (_, i) => { const step = up - i, px = base * k ** step; return { step, px: whole ? Math.max(1, Math.round(px)) : px }; });
}
/** A line height that suits the size: roomy for small words, tight for large ones. */
export const leading = (px) => round(Math.min(1.65, Math.max(1.02, 1 + 9.6 / px)), 2);
