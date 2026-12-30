// How each game looks. The rules are in ../shared/games/<id>.js.
import { lazy } from 'react'

const files = import.meta.glob('./*/View.jsx')
export const VIEWS = Object.fromEntries(Object.entries(files).map(([file, load]) => [file.split('/')[1], lazy(load)]))
