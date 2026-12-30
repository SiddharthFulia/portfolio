// The hand model of MediaPipe: 21 points per hand; and for the pages that want
// it the head and the arms. Runs in the worker, or on the page where a worker
// cannot do it.
import { FaceLandmarker, FilesetResolver, HandLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision'

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
const MODELS = 'https://storage.googleapis.com/mediapipe-models/'
const HAND = `${MODELS}hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`
const MORE = {
  face: { of: FaceLandmarker, url: `${MODELS}face_landmarker/face_landmarker/float16/1/face_landmarker.task`, bytes: 3.76e6, options: { numFaces: 1, outputFacialTransformationMatrixes: true }, read: faceOf },
  pose: { of: PoseLandmarker, url: `${MODELS}pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`, bytes: 5.78e6, options: { numPoses: 1 }, read: (r) => r.landmarks[0]?.map(({ x, y, visibility }) => ({ x, y, seen: visibility })) ?? null },
}
const SIZE = 19e6     // bytes of the wasm and the hand model, unpacked

// The longer side of the picture the model gets. Its search works at 192, so 384
// is halved cleanly: as exact as a large picture, quicker, and calm where there
// is grain. While no hand is found, the large one takes turns, for far hands.
const SIDES = [384, 640]

const canvas = (w, h) => (typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h))

// Of the 478 points of a face only what a page asks for: the middle of the head,
// the mouth, how wide it is (in heights of the picture) and where it looks.
function faceOf(r, wide) {
  const p = r.faceLandmarks[0], m = r.facialTransformationMatrixes?.[0]?.data
  if (!p) return null
  const turned = (n) => (Math.asin(Math.max(-1, Math.min(1, n))) * 180) / Math.PI
  return {
    center: { x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length },
    mouth: { x: (p[13].x + p[14].x) / 2, y: (p[13].y + p[14].y) / 2 },
    width: Math.hypot((p[234].x - p[454].x) * wide, p[234].y - p[454].y),
    yaw: m ? turned(m[8]) : 0, pitch: m ? turned(-m[9]) : 0,      // degrees; a head that looks down has a pitch above 0
  }
}

/** also: ['face', 'pose'] or less. onPart(0..1) while the files come in. */
export async function openModel({ hands, also = [], asModule, onPart }) {
  const size = also.reduce((n, k) => n + MORE[k].bytes, SIZE)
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
      onPart?.(Math.min(1, got / size))
    }
  }
  // The library fetches the wasm again and gets it from the cache.
  const [, ...parts] = await Promise.all([read(files.wasmBinaryPath), read(HAND), ...also.map((k) => read(MORE[k].url))])
  const [bytes, ...others] = await Promise.all(parts.map(async (p) => new Uint8Array(await new Blob(p).arrayBuffer())))
  // The library uses its loader up with every model and loads it again; a module
  // comes only once, so in the worker a second model would find none.
  const create = async (of, options) => {
    if (asModule) self.ModuleFactory = (await import(/* @vite-ignore */ files.wasmLoaderPath)).default
    return of.createFromOptions(files, { runningMode: 'VIDEO', ...options })
  }
  const make = (delegate) => create(HandLandmarker, {
    baseOptions: { modelAssetBuffer: bytes.slice(), delegate },
    numHands: hands,
    // Low for the search, or a fist and a pointing hand beside an open one are not
    // found; what is no hand is sorted out by the second one and by the tracker.
    minHandDetectionConfidence: 0.2,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  })
  let on = 'GPU'
  const finder = await make('GPU').catch(() => { on = 'CPU'; return make('CPU') })
  // The first picture takes seconds, because the shaders are built with it.
  finder.detectForVideo(new ImageData(64, 64), 1)
  const more = []
  for (const [i, k] of also.entries()) {
    const { of, options, read } = MORE[k], open = (delegate) => create(of, { baseOptions: { modelAssetBuffer: others[i].slice(), delegate }, ...options })
    const it = await open(on).catch(() => open('CPU'))
    it.detectForVideo(new ImageData(64, 64), 1)
    more.push({ k, it, read, last: null })
  }

  const tiny = canvas(16, 12).getContext('2d', { willReadFrequently: true }), sheet = canvas(16, 12), pen = sheet.getContext('2d')
  let last = 1, n = 0, light = 0.5, turn = 0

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
    /** → { found: [{ side, sure, points }], light, face, pose } */
    look(picture, t) {
      if (n++ % 10 === 0) light = lightOf(picture)
      last = Math.max(last + 1, Math.round(t))      // the model wants whole, growing milliseconds
      const sheet = prepare(picture, SIDES[turn % 2], light < 0.09 ? 2 : light < 0.17 ? 1 : 0)
      const r = finder.detectForVideo(sheet, last)
      const found = r.landmarks.map((points, i) => ({
        side: r.handedness[i][0].categoryName.toLowerCase(),     // right for a picture that is not mirrored
        sure: r.handedness[i][0].score,
        points: points.map(({ x, y, z }) => ({ x, y, z })),
      }))
      if (!found.length) turn++
      // Head and arms move less than fingers: one of them per picture, in turns.
      const one = more[n % more.length]
      if (one) one.last = one.read(one.it.detectForVideo(sheet, last), picture.width / picture.height)
      return { found, light, ...Object.fromEntries(more.map((m) => [m.k, m.last])) }
    },
    close: () => { finder.close(); for (const { it } of more) it.close() },
  }
}
