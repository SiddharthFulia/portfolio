// A small still sign for each topic, on a grid of 24: what is always there in the
// colour of the text, what the topic is about in its own colour.
import { memo } from 'react'

const dot = (x, y, r = 2) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`

// [quiet lines, lines in colour, areas in colour]
const SIGNS = {
  arrays: ['M3 8h18v8H3z M9 8v8 M15 8v8', '', 'M9 8h6v8H9z'],
  strings: ['M3.5 18 8 6l4.5 12 M5.2 14h5.6', 'M16 6v12 M16 13.4c1.1-2.2 5-2 5 1.3s-3.9 3.5-5 1.3', ''],
  hashing: ['M14 4h6v16h-6z M14 9.3h6 M14 14.7h6', 'M3 12h7.6 M8.2 9.6l2.4 2.4-2.4 2.4', 'M14 9.3h6v5.4h-6z'],
  'two-pointers': ['M3 5h18v6H3z M9 5v6 M15 5v6', 'M6 19.5V15 M4 17l2-2 2 2 M18 19.5V15 M16 17l2-2 2 2', ''],
  'sliding-window': ['M2.5 9h19v6h-19z M7.3 9v6 M12 9v6 M16.7 9v6', 'M7.3 5.5h9.4v13H7.3z', ''],
  matrices: ['M4 4h16v16H4z M9.3 4v16 M14.7 4v16 M4 9.3h16 M4 14.7h16', '', 'M9.3 9.3h5.4v5.4H9.3z'],
  'advanced-strings': ['M4 5.5h16 M8 10h12', 'M12 14.5h8 M16 19h4', ''],
  sorting: ['M5 20v-4 M10 20v-8 M15 20V8', 'M20 20V4', ''],
  'binary-search': ['M3 5.5h18 M3 10.5h9', 'M7.5 15.5H12', dot(9.8, 20, 1.6)],
  greedy: ['M5.5 12.5h8 M9.5 18h9.5', 'M3 7h4.5 M10.5 7H14 M17 7h4', ''],
  'range-queries': ['M3 5.5h18 M3 12h7.5 M3 18.5h3 M18 18.5h3', 'M13.5 12H21 M8 18.5h3', ''],
  'offline-methods': ['M3 5h7v14H3z M14 5h7v14h-7z', 'M6.5 12h11 M8.8 9.7 6.5 12l2.3 2.3 M15.2 9.7l2.3 2.3-2.3 2.3', ''],
  'linked-lists': ['M2.5 9h6v6h-6z M15.5 9h6v6h-6z', 'M8.5 12h6.3 M12.5 9.7l2.3 2.3-2.3 2.3', ''],
  'stacks-and-queues': ['M5 4v16h14V4 M8.5 16h7 M8.5 12h7', 'M8.5 8h7', ''],
  heaps: ['M12 9 4 20.5h16z', '', dot(12, 5, 2.4)],
  design: ['M4 13h7v7H4z M13 13h7v7h-7z', 'M8.5 4h7v7h-7z', ''],
  'binary-trees': [`M10.4 7.2 7.2 13 M13.6 7.2l3.2 5.8 ${dot(6, 15.6, 2.7)} ${dot(18, 15.6, 2.7)}`, '', dot(12, 5.2, 2.7)],
  'search-trees': ['M12 4.8 18 12', 'M12 4.8 6 12l4.8 7.2', `${dot(10.8, 19.2)} ${dot(12, 4.8)}`],
  'tree-techniques': ['M6 12l3 7 M18 12l-3 7', 'M3.5 19 6 12l6-7 6 7 2.5 7', `${dot(3.5, 19, 1.8)} ${dot(20.5, 19, 1.8)}`],
  'graph-search': [`M6.8 7.4 7.6 16 M9.3 17.8l7.4-.8 M18.2 14.8 17.8 7.2 ${dot(8, 18.2, 2.2)} ${dot(18.6, 17, 2.2)} ${dot(17.6, 5, 2.2)}`, 'M8.8 5.2h6.6', dot(6.6, 5.2, 2.2)],
  'shortest-paths': ['M4.5 18H19l.5-12', 'M4.5 18 9.5 9l4.5 4 5.5-7', `${dot(4.5, 18)} ${dot(19.5, 6)}`],
  'advanced-graphs': ['M4 12h16 M4 12c3-9 13-9 16 0', 'M4 12c3 9 13 9 16 0', `${dot(4, 12)} ${dot(20, 12)}`],
  backtracking: ['M20 5v5.5a4 4 0 0 1-4 4h-1', 'M15 14.5H5 M9 10.5l-4 4 4 4', ''],
  'dp-sequences': ['M3 13.5h18v6H3z M9 13.5v6 M15 13.5v6', 'M6 10.5c1.2-5.4 10.6-5.4 12 0 M20 8.4l-2 2.3-2.3-1.9', ''],
  'dp-grids': ['M4 4h16v16H4z M12 4v16 M4 12h16', 'M7.5 7.5 12 12', 'M12 12h8v8h-8z'],
  'dp-advanced': ['M4 4h16v16H4z', 'M4 16h4v-4h4V8h4V4', ''],
  games: ['M9 4v16 M15 4v16 M4 9h16 M4 15h16', 'M17 17l3 3 M20 17l-3 3 M4 4l3 3 M7 4 4 7', dot(12, 12, 1.7)],
  numbers: ['', 'M4.5 8c1-2 2-2.3 4-2.3H20 M9.4 5.7c0 6-.6 9.7-3.2 12.8 M15.4 5.7v9.6c0 2.6 1.6 3.5 3.8 2.5', ''],
  'number-theory': [`${dot(12, 12, 8.2)}`, 'M12 6.8V12l3.8 2.4', ''],
  bits: ['M12 6.5c3.6 0 3.6 11 0 11s-3.6-11 0-11z', 'M4 8.2 6 6.5v11 M18 8.2l2-1.7v11', ''],
  geometry: [`${dot(10.5, 11.5, 0.6)} ${dot(15, 14, 0.6)} ${dot(12.5, 8.6, 0.6)}`, 'M3.5 14 8 4.8l9.5 1L20.5 15l-9 4.8z', ''],
}

export default memo(function Sign({ id, className = '' }) {
  const [quiet, line, area] = SIGNS[id] ?? []
  return (
    <svg className={`tp-hub-sign ${className}`} viewBox="0 0 24 24" aria-hidden>
      {area && <path d={area} data-area="" />}
      {quiet && <path d={quiet} />}
      {line && <path d={line} data-line="" />}
    </svg>
  )
})
