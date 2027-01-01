// What the server needs of the data, in one step and without fetching anything. The page never imports this file:
// it would load every real set at once. Numbers only, no DOM, chance only from the seed.
import { sets } from './index.js'
import { LIMITS, friendly } from './limits.js'
import { make } from './made.js'
import { unpack } from './real.js'
import { prepare as prepareTable, wishOf } from './recipe.js'
import autoMpg from './real/auto-mpg.js'
import breastCancer from './real/breast-cancer.js'
import co2 from './real/co2.js'
import concrete from './real/concrete.js'
import digits from './real/digits.js'
import iris from './real/iris.js'
import messages from './real/messages.js'
import penguins from './real/penguins.js'
import sentences from './real/sentences.js'
import sonnets from './real/sonnets.js'
import wine from './real/wine.js'

const REAL = new Map(Object.entries({ 'auto-mpg': autoMpg, 'breast-cancer': breastCancer, co2, concrete, digits, iris, messages, penguins, sentences, sonnets, wine }))
const known = sets.filter((s) => s.made || s.only || REAL.has(s.id))
const most = (s, place) => (s.only && s.only !== place ? 0 : s.made ? Math.min(s.rowsTo, Math.floor(LIMITS.places[place].cells / s.columns)) : s.rows)

// rows: the most that can be asked for in each place. usual: how many there are when nothing is asked.
export const SETS = known.map((s) => ({ id: s.id, title: s.title, task: s.task, usual: s.rows, rows: { server: most(s, 'server'), gpu: most(s, 'gpu') }, features: s.columns, classes: s.classes, ...(s.only && { only: s.only }) }))

const named = (data) => ({ ...data, names: { x: data.names, y: data.target?.name ?? null, classes: data.classes } })

// The same numbers as loadSet(id, { rows, seed, noise }) in the page. n may be less than rows: real sets have as many as they have.
export function makeSet(id, { rows, seed, options } = {}) {
  const set = known.find((s) => s.id === id)
  if (!set) throw friendly('There is no such sample set.', 'SET')
  if (set.only) throw friendly(`"${set.title}" lies on the computer with the graphics card. Train on the graphics card to use it.`, 'SET')
  if (!set.made) return named(unpack(set.id, set.title, REAL.get(set.id)))
  const whole = (v, low, high, usual, what) => {
    if (v === undefined || v === null) return usual
    if (!Number.isInteger(v) || v < low || v > high) throw friendly(`${what} must be a whole number from ${low} to ${high}.`, 'SET')
    return v
  }
  const noise = options?.noise ?? set.noise
  if (typeof noise !== 'number' || !(noise >= 0 && noise <= 1000)) throw friendly('The noise must be a number from 0 to 1,000.', 'SET')
  return named(make(set.id, set.title, { rows: whole(rows, set.rowsFrom, set.rowsTo, set.rows, 'The number of rows'), seed: whole(seed, 0, 4294967295, 1, 'The seed'), noise }))
}

// Own rows as they lie in a pack. Only the names and choices of a recipe are used; its numbers are worked out again from the rows.
export function prepare({ n, columns, values }, recipe) {
  if (!Number.isInteger(n) || !Array.isArray(columns) || values?.length !== n * columns.length) throw friendly('The table does not have as many numbers as it says.', 'TABLE')
  const { data, notes, dropped } = prepareTable({ n, columns: columns.map(({ name, kind, classes, unit }, at) => ({ name, kind, classes, unit, at, slot: at })), values }, wishOf(recipe ?? {}))
  return { ...named(data), notes, dropped }
}
