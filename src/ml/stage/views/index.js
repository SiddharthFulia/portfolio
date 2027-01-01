// The twelve views and the curves. Those that most pages need come with the stage, the others when a page asks for them.
import plane from './plane.js'
import curves from './curves.js'
import bars from './bars.js'

export const READY = { plane, values: curves, bars }
const LATER = {
  surface: () => import('./surface.js'),
  flow: () => import('./flow.js'),
  tree: () => import('./tree.js'),
  net: () => import('./net.js'),
  matrix: () => import('./matrix.js'),
  pictures: () => import('./pictures.js'),
  cells: () => import('./cells.js'),
  tokens: () => import('./tokens.js'),
  series: () => import('./series.js'),
  graph: () => import('./graph.js'),
}
export const KINDS = [...Object.keys(READY), ...Object.keys(LATER)]
/** What a picture is called when nobody gives it a name. */
export const NAMES = { plane: 'Points', values: 'Over the steps', bars: 'Bars', surface: 'Loss surface', flow: 'Flow', tree: 'Tree', net: 'Network', matrix: 'Matrix', pictures: 'Pictures', cells: 'Grid', tokens: 'Words', series: 'Over time', graph: 'Graph' }
/** `bars:weights` is a view of the kind bars. */
export const kindOf = (id) => String(id).split(':')[0]
export const fetchView = async (kind) => (READY[kind] ??= (await LATER[kind]()).default)
