// The hand model of MediaPipe: 21 points per hand. Runs in the worker, or on
// the page where a worker cannot do it.
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
const SIZE = 19e6     // bytes of both files, unpacked

// The longer side of the picture the model gets. Its search works at 192, so 384
// is halved cleanly: as exact as a large picture, quicker, and calm where there
// is grain. While no hand is found, the large one takes turns, for far hands.
const SIDES = [384, 640]

const canvas = (w, h) => (typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h))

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
  const bytes = new Uint8Array(await new Blob(model).arrayBuffer())
  const make = (delegate) => HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetBuffer: bytes.slice(), delegate },
    runningMode: 'VIDEO',
    numHands: hands,
    // Low for the search, or a fist and a pointing hand are not found; what is
    // no hand is sorted out by the second one.
    minHandDetectionConfidence: 0.3,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  })
  let on = 'GPU'
  const finder = await make('GPU').catch(() => { on = 'CPU'; return make('CPU') })
  // The first picture takes seconds, because the shaders are built with it.
  finder.detectForVideo(new ImageData(64, 64), 1)

  const tiny = canvas(16, 12).getContext('2d', { willReadFrequently: true }), sheet = canvas(16, 12), pen = sheet.getContext('2d')
  let last = 1, n = 0, light = 0.5, size = 0

  // How bright the picture is, 0 to 1, from a very small copy of it.
  const lightOf = (picture) => {
    tiny.drawImage(picture, 0, 0, 16, 12)
    const { data } = tiny.getImageData(0, 0, 16, 12)
    let sum = 0
    for (let i = 0; i < data.length; i += 4) sum += 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]
    return sum / (data.length / 4) / 255
  }
  // The picture in the size for the model. A dark one is laid over itself, which
  // makes it twice as bright each time.
  const prepare = (picture, side, twice) => {
    const k = Math.min(1, side / Math.max(picture.width, picture.height)), w = Math.round(picture.width * k), h = Math.round(picture.height * k)
    if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h }
    pen.globalCompositeOperation = 'copy'; pen.drawImage(picture, 0, 0, w, h)
    pen.globalCompositeOperation = 'lighter'
    for (let i = 0; i < twice; i++) pen.drawImage(sheet, 0, 0)
    return sheet
  }

  return {
    on,
    /** → { found: [{ side, sure, points }], light } */
    look(picture, t) {
      if (n++ % 10 === 0) light = lightOf(picture)
      last = Math.max(last + 1, Math.round(t))      // the model wants whole, growing milliseconds
      const r = finder.detectForVideo(prepare(picture, SIDES[size % 2], light < 0.09 ? 2 : light < 0.17 ? 1 : 0), last)
      const found = r.landmarks.map((points, i) => ({
        side: r.handedness[i][0].categoryName.toLowerCase(),     // right for a picture that is not mirrored
        sure: r.handedness[i][0].score,
        points: points.map(({ x, y, z }) => ({ x, y, z })),
      }))
      if (!found.length) size++
      return { found, light }
    },
    close: () => finder.close(),
  }
}
