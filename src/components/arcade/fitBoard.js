// Style for a board of w x h: as large as the space it stands in, with the
// proportions kept. The space is the stage of GameShell, or the `.stage-board`
// around it when a game puts tools beside or under its board. Both are size
// containers, so 100cqw and 100cqh are the room there really is.
// `max-height` would stretch the picture instead, and `object-contain` hides
// that but leaves pointer positions wrong.
export const fitBoard = (w, h) => ({
  display: 'block',
  flexShrink: 0,
  width: `min(100cqw, calc(var(--fit-h, 100cqh) * ${w / h}))`,
  height: 'auto',
  aspectRatio: `${w} / ${h}`,
  marginInline: 'auto',
})
