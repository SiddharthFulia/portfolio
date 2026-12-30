// Hands in front of the camera, one way for the whole site. The picture is read
// in the browser and goes nowhere.
//
//   const it = openHands({ video, hands: 2, onFrame, onState })     // inside a click
//   it.stop(); it.flip(); it.state; it.mirrored
//
//   onState(state, reason, part)   'asking' | 'loading' | 'running' | 'error'
//       reason with an error: 'denied' | 'none' | 'busy' | 'model' | 'insecure'
//       part while loading: 0 to 1, how much of the model is there
//   onFrame({ t, fps, latency, hands, light, mirrored })   once per new camera picture
//       t is the time requestVideoFrameCallback gave for exactly that picture; with
//       keep: true there is also picture, an ImageBitmap of it that you close(),
//       with also: ['face', 'pose'] also face and pose, or null while there is none:
//       face { center, mouth, width, yaw, pitch }, pose 33 of { x, y, seen }
//
//   hand = { id, side, points, palm, size, pinch, pinching, open, fingers, gesture, speed, sure, age }
//     points    21 of { x, y, z }, 0 to 1 of the picture as the visitor sees it
//               (mirrored for the front camera); draw them through onto()
//     size      wrist to middle knuckle, as a share of the picture's height
//     pinch     0 to 1; pinching has a start and a later end, so it does not flicker
//     fingers   out or folded, thumb first; gesture 'fist' | 'point' | 'peace' | 'open' | 'thumb' | null
//     speed     of the palm in hand sizes a second; age in ms
//
// The video element is turned round here as well: leave its transform alone.
import { closeCamera, openCamera, why } from './camera.js'
import { openFinder } from './finder.js'
import { makeTracker } from './tracker.js'

export { onto } from './fit.js'
export { gestureOf } from './reading.js'

const AWAY = 15000      // ms in a hidden tab after which the camera goes off

export function openHands({ video, hands = 2, facing = 'user', keep = false, also = [], onFrame, onState }) {
  let state = 'asking', over = false, model, finder, stream, shown, mirrored = true, turn = 0
  let track = makeTracker(), busy = false, missed = false, seen = -1, watch = 0, slow = 0, before = 0, fps = 0, broken = 0

  const say = (next, reason, part) => { state = next; onState?.(next, reason, part) }
  const fail = (e) => { if (over) return; end(); say('error', e.reason || 'model') }

  async function look(t, taken) {
    if (over || state !== 'running' || document.hidden || !video.videoWidth) return
    if (busy) { missed = [t, taken]; return }
    busy = true; missed = false; seen = performance.now()
    const mine = turn, wide = video.videoWidth / video.videoHeight
    const [got, picture] = await Promise.all([finder.look(video, t).catch(() => null), keep ? createImageBitmap(video).catch(() => null) : null])
    busy = false
    if (!over && missed) look(...missed)
    broken = got ? 0 : broken + 1
    if (broken > 30) fail(why('model'))      // the graphics card let go of it
    if (over || !got || mine !== turn) { picture?.close(); return }
    if (mirrored) {
      const turned = (p) => { p.x = 1 - p.x }
      for (const h of got.found) h.points.forEach(turned)
      got.pose?.forEach(turned)
      if (got.face) [got.face.center, got.face.mouth].forEach(turned)
    }
    if (before) fps += (1000 / Math.max(1, t - before) - fps) * 0.12
    before = t
    onFrame?.({ t, fps, latency: performance.now() - taken, hands: track(got.found, t, wide), light: got.light, mirrored, ...(picture && { picture }), ...(also.length && { face: got.face, pose: got.pose }) })
  }

  // Once per new picture. Where the browser does not tell, the clock of the
  // video does; it also steps in when the element is not drawn on the screen.
  const next = (now, about) => { if (over) return; watch = video.requestVideoFrameCallback(next); look(now, about?.captureTime || now) }
  let clock = -1
  const poll = () => {
    if (over) return
    if (video.currentTime !== clock && (!video.requestVideoFrameCallback || performance.now() - seen > 250)) { const now = performance.now(); clock = video.currentTime; look(now, now) }
    slow = video.requestVideoFrameCallback ? setTimeout(poll, 100) : requestAnimationFrame(poll)
  }

  async function camera() {
    const mine = ++turn
    const got = await openCamera(facing)
    if (over || mine !== turn) { closeCamera(got.stream); return }
    closeCamera(stream)
    stream = got.stream; mirrored = got.mirrored
    track = makeTracker(); before = 0
    stream.getVideoTracks()[0].addEventListener('ended', () => { if (stream === got.stream) fail(why('none')) })
    video.muted = true; video.playsInline = true
    video.style.transform = mirrored ? 'scaleX(-1)' : ''
    video.srcObject = shown = stream
    await video.play().catch(() => {})
  }

  // A hidden tab reads nothing; if it stays hidden the camera's light goes out.
  let away = 0
  const hide = () => {
    clearTimeout(away)
    if (document.hidden) away = setTimeout(() => { if (state === 'running') { closeCamera(stream); stream = null } }, AWAY)
    else if (state === 'running' && !stream) { say('asking'); camera().then(() => { if (!over) say('running') }).catch(fail) }
  }
  document.addEventListener('visibilitychange', hide)

  function end() {
    over = true
    document.removeEventListener('visibilitychange', hide); clearTimeout(away)
    video.cancelVideoFrameCallback?.(watch); clearTimeout(slow); cancelAnimationFrame(slow)
    closeCamera(stream); model?.close()
    if (video.srcObject === shown) video.srcObject = null
  }

  (async () => {
    say('asking')
    let part = 0
    model = openFinder({ hands, also }, (p) => { part = p; if (state === 'loading' && !over) say('loading', undefined, p) })
    model.ready.then((f) => { finder = f }, () => {})
    await camera()
    if (over) return
    if (!finder) say('loading', undefined, part)
    await model.ready.catch(() => { throw why('model') })
    if (over) return
    say('running')
    if (video.requestVideoFrameCallback) watch = video.requestVideoFrameCallback(next)
    poll()
  })().catch(fail)

  return {
    stop() { if (!over) end() },
    async flip() {
      if (over) return
      facing = facing === 'user' ? 'environment' : 'user'
      // Phones open one camera at a time.
      closeCamera(stream); stream = null
      await camera().catch(fail)
    },
    get state() { return state },
    get mirrored() { return mirrored },
    get on() { return finder?.on },
  }
}
