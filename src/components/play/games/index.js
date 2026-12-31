// How each game looks. The rules are in ../shared/games/<id>.js.
import { lazy } from 'react'
import { GAMES } from '../shared/games/list.js'

const files = import.meta.glob('./*/View.jsx')
export const VIEWS = Object.fromEntries(Object.entries(files).map(([file, load]) => [file.split('/')[1], lazy(load)]))
/** The games that have a view, in the order of the list: only these stand on the shelf. */
export const SHELF = Object.keys(GAMES).filter((id) => VIEWS[id])
