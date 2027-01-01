// For a list of role="listbox" with one row that Tab can reach: onKeyDown={walk}
/** Tab reaches the list once; inside it the arrows walk. */
export default function walk(e) {
  const rows = [...e.currentTarget.querySelectorAll('[role=option]')], now = rows.indexOf(document.activeElement)
  const to = { ArrowDown: now + 1, ArrowUp: now - 1, Home: 0, End: rows.length - 1 }[e.key]
  if (now < 0 || to === undefined) return
  e.preventDefault()
  rows[Math.min(rows.length - 1, Math.max(0, to))].focus()
}
