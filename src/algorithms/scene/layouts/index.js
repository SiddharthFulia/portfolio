import { grid } from './grid.js'
import { map, queue, set, stack } from './flow.js'
import { graph, heap, list, sets, tree } from './nodes.js'
import { row } from './row.js'
import { intervals, line, plane } from './scale.js'

export const LAYOUTS = { row, grid, list, tree, heap, graph, sets, stack, queue, map, set, intervals, line, plane }
export const NARROW = new Set(['stack', 'queue', 'map', 'set']) // two of them may share a line
