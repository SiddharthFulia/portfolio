import { grid } from './grid.js'
import { items, map, queue, set, stack } from './flow.js'
import { withNames } from './names.js'
import { graph, heap, list, sets, tree } from './nodes.js'
import { row } from './row.js'
import { intervals, line, plane } from './scale.js'

const named = ({ plan, draw }) => ({ plan, draw: (s, p) => withNames(draw(s, p), p.w) })
export const LAYOUTS = Object.fromEntries(Object.entries({ row, grid, list, tree, heap, graph, sets, stack, queue, items, map, set, intervals, line, plane }).map(([type, layout]) => [type, named(layout)]))
export const NARROW = new Set(['stack', 'queue', 'items', 'map', 'set']) // two of them may share a line

/** The states of all rows in a picture: they share the width of a cell, so that place 3
    stands at the same place in each. `parts` are the views with their states. `own` has them row by row. */
export const rowsOf = (parts) => { const own = parts.filter((p) => p.view.type === 'row').map((p) => p.states); return Object.assign(own.flat(), { own }) }
