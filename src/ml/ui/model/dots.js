import { someRows } from '../../core/fit.js'

/** The rows that a small card of a data set draws: all of a small table, and some out of every stretch of a large one, so that no class is missing. */
export const dotsOf = (n) => someRows(n, n < 520 ? n : 260)
