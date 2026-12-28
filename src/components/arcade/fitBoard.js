// Style for a game canvas: as wide as its column, but never taller than `vh`
// of the window, with the proportions kept. `w-full` plus `max-h` stretches the
// picture once the height limit applies, and `object-contain` hides that but
// leaves pointer positions wrong, because the element is wider than the board.
export const fitBoard = (w, h, vh = 80) => ({
  display: 'block',
  width: `min(100%, calc(${vh}vh * ${w / h}))`,
  height: 'auto',
  aspectRatio: `${w} / ${h}`,
  marginInline: 'auto',
})
