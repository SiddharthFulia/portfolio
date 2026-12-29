// Intent-based route prefetch: as soon as a pointer rests (or focus
// stays) on any internal link, the destination's lazy chunk is fetched
// and parsed — so the actual click lands on warm code instead of
// paying download+parse during the transition. Import paths mirror
// App.jsx's lazy() imports; Vite dedupes them into the same chunks.

const ROUTES = {
  '/': () => import('../pages/Home'),
  '/about': () => import('../pages/About'),
  '/projects': () => import('../pages/Projects'),
  '/contact': () => import('../pages/Contact'),
  '/lab': () => import('../pages/Lab'),
  '/algorithms': () => import('../pages/Algorithms'),
  '/chess': () => import('../pages/Chess'),
  '/chess-classic': () => import('../pages/ChessViz'),
  '/science': () => import('../pages/Science'),
  '/explore': () => import('../pages/Explore'),
  '/deepfake': () => import('../pages/Deepfake'),
  '/settings': () => import('../pages/Settings'),
  '/runner': () => import('../pages/Runner'),
  '/game': () => import('../pages/Runner'),
  '/simple-game': () => import('../pages/SimpleGame'),
  '/physics': () => import('../pages/PhysicsLab'),
  '/engineering': () => import('../pages/PhysicsLab'),
  '/pathfinding': () => import('../pages/Pathfinding'),
  '/routes': () => import('../pages/Pathfinding'),
  '/chernobyl': () => import('../pages/Chernobyl'),
  '/atoms': () => import('../pages/Atoms'),
  '/machine': () => import('../pages/Machine'),
  '/lodge': () => import('../pages/Lodge'),
  '/gesture-memes': () => import('../pages/GestureMemes'),
  '/gesture-hammy': () => import('../pages/GestureHammy'),
  '/osint': () => import('../pages/OsintHub'),
  '/tools': () => import('../pages/Tools'),
  '/qr': () => import('../pages/QRCompiler'),
  '/yt-dl': () => import('../pages/YoutubeDl'),
  '/youtube': () => import('../pages/YoutubeDl'),
  '/hand': () => import('../pages/HandTracking'),
  '/hands': () => import('../pages/HandTracking'),
  '/draw': () => import('../pages/HandTracking'),
  '/codex': () => import('../pages/Codex'),
  // AI section — the shell (AISection) is in the entry chunk already.
  '/ai': () => import('../pages/ai/AIHub'),
  '/ai/chat': () => import('../pages/ai/AgentChat'),
  '/ai/summarize': () => import('../pages/SummarizerPage'),
  '/ai/video': () => import('../pages/AIVideo'),
  '/ai/video?tab=cinema': () => Promise.all([import('../pages/AIVideo'), import('../pages/Cinema')]),
  '/ai/video/realism': () => import('../pages/Realism'),
  '/ai/video/realism/library': () => import('../pages/RealismLibrary'),
  '/ai/video/lipsync': () => import('../pages/LipSync'),
  '/ai/video/edit': () => import('../pages/VideoEditor'),
  '/ai/video/edit/advanced': () => import('../pages/VideoEditorAdvanced'),
  '/ai/video/edit/library': () => import('../pages/VideoLibrary'),
  '/ai/video/showreel': () => import('../pages/Showreel'),
  '/ai/image': () => import('../pages/ImageEnhancer'),
  '/ai/audio': () => import('../pages/AudioStudio'),
  '/ai/3d': () => import('../pages/Dragon3D'),
  '/ai/3d/splat': () => import('../pages/SplatViewer'),
  '/ai/3d/room': () => import('../pages/RoomDesign'),
  '/ai/vision': () => import('../pages/FaceDetection'),
  '/ai/vision/sentinel': () => import('../pages/Sentinel'),
}

// One game or one topic: the file behind its address.
const inside = (path) => import('./prefetchInside').then((m) => m.loadInside(path))

const PREFIX_RULES = [
  // most specific first — the first matching prefix wins
  ['/ai/chat/', () => import('../pages/ai/AgentChat')],
  ['/ai/video/cinema/render/', () => import('../pages/CinemaRenderPage')],
  ['/ai/video/cinema/', () => import('../pages/CinemaDetail')],
  ['/ai/video/realism/job/', () => import('../pages/RealismJob')],
  ['/ai/video/lipsync/', () => import('../pages/LipsyncDetail')],
  ['/ai/video/edit/p/', () => import('../pages/VideoEditorProject')],
  ['/ai/video/', () => import('../pages/AIVideoDetail')],
  ['/ai/image/', () => import('../pages/ImageEnhancerDetail')],
  ['/ai/audio/', () => import('../pages/AudioDetail')],
  ['/ai/vision/sentinel/r/', () => import('../pages/SentinelReplay')],
  ['/qr/s/', () => import('../pages/QRShare')],
  ['/science/', () => import('../pages/ScienceModule')],
  ['/explore/', () => import('../pages/ExploreModule')],
  ['/algorithms/', (path) => Promise.all([import('../pages/AlgorithmsShell'), inside(path)])],
  ['/codex/', (path) => inside(path)],
  ['/tools/', () => import('../pages/Tools')],
  ['/chess/', () => import('../pages/ChessLive')],
  ['/simple-game/', () => import('../pages/SimpleGame')],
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
