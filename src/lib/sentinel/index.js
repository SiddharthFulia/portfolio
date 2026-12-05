// Sentinel FE library barrel (CONTRACT §9) — B3's pages import from here.
//
//   import { createSentinelSocket, createCameraEncoder, createCanvasFeed,
//            loadEvents, createOverlay } from '../lib/sentinel'

export { createSentinelSocket } from './socket'
export { createCameraEncoder } from './encoder'
export { createCanvasFeed } from './canvasFeed'
export { loadEvents, buildEventsIndex } from './events'
export { createOverlay } from './overlay'
export { packFrame, parseFrame } from './framing'
