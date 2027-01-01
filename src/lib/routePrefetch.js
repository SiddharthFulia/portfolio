// Intent-based route prefetch: as soon as a pointer rests (or focus
// stays) on any internal link, the destination's lazy chunk is fetched
// and parsed — so the actual click lands on warm code instead of
// paying download+parse during the transition.

import { PAGES } from './pages.js'

const ROUTES = {
  '/': PAGES.Home,
  '/about': PAGES.About,
  '/projects': PAGES.Projects,
  '/contact': PAGES.Contact,
  '/lab': PAGES.Lab,
  '/algorithms': PAGES.Algorithms,
  '/chess': PAGES.Chess,
  '/chess-classic': PAGES.ChessViz,
  '/science': PAGES.Science,
  '/explore': PAGES.Explore,
  '/deepfake': PAGES.Deepfake,
  '/settings': PAGES.Settings,
  '/player': PAGES.Player,
  '/runner': PAGES.Runner,
  '/game': PAGES.Runner,
  '/simple-game': PAGES.SimpleGame,
  '/physics': PAGES.PhysicsLab,
  '/engineering': PAGES.PhysicsLab,
  '/pathfinding': PAGES.Pathfinding,
  '/routes': PAGES.Pathfinding,
  '/chernobyl': PAGES.Chernobyl,
  '/atoms': PAGES.Atoms,
  '/machine': PAGES.Machine,
  '/lodge': PAGES.Lodge,
  '/gesture-memes': PAGES.GestureMemes,
  '/gesture-hammy': PAGES.GestureHammy,
  '/osint': PAGES.OsintHub,
  '/tools': PAGES.Tools,
  '/qr': PAGES.QRCompiler,
  '/yt-dl': PAGES.YoutubeDl,
  '/youtube': PAGES.YoutubeDl,
  '/hand': PAGES.HandTracking,
  '/hands': PAGES.HandTracking,
  '/draw': PAGES.HandTracking,
  '/codex': PAGES.Codex,
  '/play': PAGES.Play,
  '/ml': PAGES.Ml,
  '/ml/studio': PAGES.MlStudio,
  // AI section — the shell (AISection) is in the entry chunk already.
  '/ai': PAGES.AIHub,
  '/ai/chat': PAGES.AgentChat,
  '/ai/summarize': PAGES.SummarizerPage,
  '/ai/video': PAGES.AIVideo,
  '/ai/video?tab=cinema': () => Promise.all([PAGES.AIVideo(), import('../pages/Cinema')]),
  '/ai/video/realism': PAGES.Realism,
  '/ai/video/realism/library': PAGES.RealismLibrary,
  '/ai/video/lipsync': PAGES.LipSync,
  '/ai/video/edit': PAGES.VideoEditor,
  '/ai/video/edit/advanced': PAGES.VideoEditorAdvanced,
  '/ai/video/edit/library': PAGES.VideoLibrary,
  '/ai/video/showreel': PAGES.Showreel,
  '/ai/image': PAGES.ImageEnhancer,
  '/ai/audio': PAGES.AudioStudio,
  '/ai/3d': PAGES.Dragon3D,
  '/ai/3d/splat': PAGES.SplatViewer,
  '/ai/3d/room': PAGES.RoomDesign,
  '/ai/vision': PAGES.FaceDetection,
  '/ai/vision/sentinel': PAGES.Sentinel,
}

// One game or one topic: the file behind its address.
const inside = (path) => import('./prefetchInside').then((m) => m.loadInside(path))

const PREFIX_RULES = [
  // most specific first — the first matching prefix wins
  ['/ai/chat/', PAGES.AgentChat],
  ['/ai/video/cinema/render/', PAGES.CinemaRenderPage],
  ['/ai/video/cinema/', PAGES.CinemaDetail],
  ['/ai/video/realism/job/', PAGES.RealismJob],
  ['/ai/video/lipsync/', PAGES.LipsyncDetail],
  ['/ai/video/edit/p/', PAGES.VideoEditorProject],
  ['/ai/video/', PAGES.AIVideoDetail],
  ['/ai/image/', PAGES.ImageEnhancerDetail],
  ['/ai/audio/', PAGES.AudioDetail],
  ['/ai/vision/sentinel/r/', PAGES.SentinelReplay],
  ['/qr/s/', PAGES.QRShare],
  ['/science/', PAGES.ScienceModule],
  ['/explore/', PAGES.ExploreModule],
  ['/algorithms/problems/', PAGES.AlgorithmSection],
  ['/algorithms/', (path) => import('./prefetchInside').then((m) => Promise.all(m.isInside(path) ? [PAGES.AlgorithmsShell(), m.loadInside(path)] : [PAGES.AlgorithmProblem(), m.loadProblemAt(path)]))],
  ['/ml/', PAGES.MlModel],
  ['/codex/', (path) => inside(path)],
  ['/tools/', PAGES.Tools],
  ['/chess/', PAGES.ChessLive],
  ['/simple-game/', PAGES.SimpleGame],
]

/** What to download for a path, or nothing when the page is not known. */
export const importerFor = (path) => ROUTES[path] ?? PREFIX_RULES.find(([prefix]) => path.startsWith(prefix))?.[1]
export const PREFETCHED = Object.keys(ROUTES)

const seen = new Set()

// Takes a path or an in-app href; the query only matters for the few
// entries above that name one.
export function prefetchRoute(href) {
  if (!href) return
  const path = href.split('#')[0]
  const pathname = ROUTES[path] ? path : path.split('?')[0]
  if (seen.has(pathname)) return
  seen.add(pathname)
  const importer = importerFor(pathname)
  if (!importer) return
  const run = () => importer(pathname).catch(() => seen.delete(pathname))
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 1500 })
  else setTimeout(run, 0)
}

let installed = false

export function installRoutePrefetch() {
  if (installed) return
  installed = true
  if (navigator.connection?.saveData) return
  // Crossing the Workbench menu passes dozens of links: only the one the pointer
  // stops at is worth a download.
  let resting = 0
  const onIntent = (e) => {
    clearTimeout(resting)
    const a = e.target.closest?.('a[href]')
    if (!a) return
    const href = a.getAttribute('href')
    if (!href || !href.startsWith('/') || href.startsWith('//')) return
    if (e.type === 'touchstart') prefetchRoute(href)
    else resting = setTimeout(prefetchRoute, 90, href)
  }
  document.addEventListener('pointerover', onIntent, { passive: true })
  document.addEventListener('focusin', onIntent, { passive: true })
  document.addEventListener('touchstart', onIntent, { passive: true })
}
