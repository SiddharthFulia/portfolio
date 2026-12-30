// The hand model of MediaPipe: 21 points per hand. Runs in the worker, or on
// the page where a worker cannot do it.
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

const SIZE = 19e6     // bytes of both files, unpacked

/** onPart(0..1) while the two files come in. */
export async function openModel({ hands, asModule, onPart }) {
  const files = await FilesetResolver.forVisionTasks(WASM, asModule)
  let got = 0
  const read = async (url) => {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`${r.status} ${url}`)
    const reader = r.body.getReader(), parts = []
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return parts
      parts.push(value); got += value.length
      onPart?.(Math.min(1, got / SIZE))
    }
  }
  // The library fetches the wasm again and gets it from the cache.
  const [model] = await Promise.all([read(MODEL), read(files.wasmBinaryPath)])
  const modelAssetBuffer = new Uint8Array(await new Blob(model).arrayBuffer())
  const make = (delegate) => HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetBuffer: modelAssetBuffer.slice(), delegate },
    runningMode: 'VIDEO',
    numHands: hands,
    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  })
  let on = 'GPU'
  const found = await make('GPU').catch(() => { on = 'CPU'; return make('CPU') })
  // The first picture takes seconds, because the shaders are built with it.
  const blank = new ImageData(64, 64)
  found.detectForVideo(blank, 1)
  let last = 1
  return {
    on,
    look(picture, t) {
      last = Math.max(last + 1, Math.round(t))      // the model wants whole, growing milliseconds
      const r = found.detectForVideo(picture, last)
      return r.landmarks.map((points, i) => ({
        // The library names the hand as it looks in a mirror; the picture it gets is not mirrored.
        side: r.handedness[i][0].categoryName === 'Left' ? 'right' : 'left',
        sure: r.handedness[i][0].score,
        points: points.map(({ x, y, z }) => ({ x, y, z })),
      }))
    },
    close: () => found.close(),
  }
}

// How bright the picture is, 0 to 1, from a very small copy of it.
let small
export function lightOf(picture) {
  small ??= (typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: 16, height: 12 }) : new OffscreenCanvas(16, 12)).getContext('2d', { willReadFrequently: true })
  small.drawImage(picture, 0, 0, 16, 12)
  const { data } = small.getImageData(0, 0, 16, 12)
  let sum = 0
  for (let i = 0; i < data.length; i += 4) sum += 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]
  return sum / (data.length / 4) / 255
}
