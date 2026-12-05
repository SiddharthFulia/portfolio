// Intent-based route prefetch: the moment a pointer hovers (or focus
// lands on) any internal link, the destination's lazy chunk is fetched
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
  '/vision': () => import('../pages/FaceDetection'),
  '/face': () => import('../pages/FaceDetection'),
  '/explore': () => import('../pages/Explore'),
  '/ai': () => import('../pages/AIChat'),
  '/ai-video': () => import('../pages/AIVideo'),
  '/video': () => import('../pages/AIVideo'),
  '/image-enhancer': () => import('../pages/ImageEnhancer'),
  '/enhance': () => import('../pages/ImageEnhancer'),
  '/ai-studio': () => import('../pages/AIStudio'),
  '/3d': () => import('../pages/Dragon3D'),
  '/dragon': () => import('../pages/Dragon3D'),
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
  '/gesture-memes': () => import('../pages/GestureMemes'),
  '/gesture-hammy': () => import('../pages/GestureHammy'),
  '/osint': () => import('../pages/OsintHub'),
  '/tools': () => import('../pages/OsintHub'),
  '/qr': () => import('../pages/QRCompiler'),
  '/summarizer': () => import('../pages/SummarizerPage'),
  '/yt-dl': () => import('../pages/YoutubeDl'),
  '/youtube': () => import('../pages/YoutubeDl'),
  '/hand': () => import('../pages/HandTracking'),
  '/hands': () => import('../pages/HandTracking'),
  '/draw': () => import('../pages/HandTracking'),
  '/lipsync': () => import('../pages/LipSync'),
  '/audio': () => import('../pages/AudioStudio'),
  '/audio-studio': () => import('../pages/AudioStudio'),
  '/splat': () => import('../pages/SplatViewer'),
  '/showreel': () => import('../pages/Showreel'),
  '/room': () => import('../pages/RoomDesign'),
  '/edit': () => import('../pages/VideoEditor'),
  '/edit/advanced': () => import('../pages/VideoEditorAdvanced'),
  '/edit/library': () => import('../pages/VideoLibrary'),
  '/realism': () => import('../pages/Realism'),
  '/realism/library': () => import('../pages/RealismLibrary'),
  '/codex': () => import('../pages/Codex'),
}

const PREFIX_RULES = [
  ['/ai-video/', () => import('../pages/AIVideoDetail')],
  ['/image-enhancer/', () => import('../pages/ImageEnhancerDetail')],
  ['/lipsync/', () => import('../pages/LipsyncDetail')],
  ['/audio/', () => import('../pages/AudioDetail')],
  ['/cinema/render/', () => import('../pages/CinemaRenderPage')],
  ['/cinema/', () => import('../pages/CinemaDetail')],
  ['/realism/job/', () => import('../pages/RealismJob')],
  ['/qr/s/', () => import('../pages/QRShare')],
  ['/science/', () => import('../pages/ScienceModule')],
  ['/explore/', () => import('../pages/ExploreModule')],
  ['/ai/', () => import('../pages/AIChat')],
  ['/algorithms/', () => import('../pages/AlgorithmsShell')],
  ['/codex/', () => import('../pages/Codex')],
  ['/chess/', () => import('../pages/ChessLive')],
  ['/simple-game/', () => import('../pages/SimpleGame')],
]

const seen = new Set()

export function prefetchRoute(pathname) {
  if (!pathname || seen.has(pathname)) return
  seen.add(pathname)
  let importer = ROUTES[pathname]
  if (!importer) {
    const rule = PREFIX_RULES.find(([prefix]) => pathname.startsWith(prefix))
    if (rule) importer = rule[1]
  }
  if (!importer) return
  const run = () => importer().catch(() => seen.delete(pathname))
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 1500 })
  else setTimeout(run, 0)
}

let installed = false

export function installRoutePrefetch() {
  if (installed) return
  installed = true
  if (navigator.connection?.saveData) return
  const onIntent = (e) => {
    const a = e.target.closest?.('a[href]')
    if (!a) return
    const href = a.getAttribute('href')
    if (!href || !href.startsWith('/') || href.startsWith('//')) return
    prefetchRoute(href.split(/[?#]/)[0])
  }
  document.addEventListener('pointerover', onIntent, { passive: true })
  document.addEventListener('focusin', onIntent, { passive: true })
  document.addEventListener('touchstart', onIntent, { passive: true })
}
