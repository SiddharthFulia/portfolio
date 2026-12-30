// How far the seats reach into the table from above and from below, in px: beside a
// board that has room at its sides, stones and taken pieces lie farther in than that.
export default function plateOf(canvas) {
  const table = canvas.closest('.tb-in'), all = table?.getBoundingClientRect()
  if (!all?.height) return 96
  const [theirs, mine] = ['theirs', 'mine'].map((at) => table.querySelector(`.tb-place[data-at='${at}']`)?.getBoundingClientRect())
  return Math.max(96, theirs ? theirs.bottom - all.top : 0, mine ? all.bottom - mine.top : 0) + 10
}
