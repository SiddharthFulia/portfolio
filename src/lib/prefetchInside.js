// The page behind one game or one algorithm topic, found by its address:
// /codex/snake-ai is pages/arcade/SnakeAi.jsx, /algorithms/dp-lcs is
// pages/algorithms/DPLCS.jsx. A file of its own, because the list is long and
// only somebody who rests on such a link needs it.
const FILES = import.meta.glob(['../pages/arcade/*.jsx', '../pages/arcade/*/index.jsx', '../pages/algorithms/*.jsx'])

const plain = (text) => text.toLowerCase().replace(/[^a-z0-9/]/g, '')
const LOAD = new Map(Object.entries(FILES).map(([file, load]) => [plain(file.replace('../pages/arcade', '/codex').replace('../pages', '').replace(/(\/index)?\.jsx$/, '')), load]))

export const isInside = (pathname) => LOAD.has(plain(pathname))
export const loadInside = (pathname) => LOAD.get(plain(pathname))?.()
/** /algorithms/<slug> that is not a topic: a problem of the library. */
export const loadProblemAt = (pathname) => import('../algorithms/data').then((m) => m.loadProblem(pathname.split('/')[2]))
