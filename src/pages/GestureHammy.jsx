// Browser port of hammyhamster/main.py. MediaPipe tasks-vision (hand + face
// + pose) on webcam frames -> 15 gestures -> hamster meme swaps. Assets
// live under /public/gesture-hammy/.
import { useEffect, useRef, useState } from 'react'
import { HandLandmarker, FaceLandmarker, PoseLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import GestureBoard from '../components/vision/GestureBoard'

const MEDIAPIPE_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
const HAND_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
const POSE_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'

const MEMES = {
  default:      'pokerham.jpg',
  thumbs_up:    'thumb.jpg',
  thumbs_down:  'thumbs down.jpg',
  side_eye:     'sideyee.jpg',
  fist_by_head: 'happylollypop.webp',
  two_hands:    '2 arms out .jpg',
  glasses:      'discord mod.jpg',
  bicep:        'bicep.jpg',
  cross_arms:   'cross arms .jpg',
  finger_mouth: 'one finger mouth .jpg',
  nerd:         'nerd.jpg',
  shy:          'cinamoroll ham.jpg',
  thinking:     'think .jpg',
  hug:          'plushie.jpg',
  sad:          'look down side .jpg',
}
const memeUrl = (g) => `/gesture-hammy/${encodeURI(MEMES[g] || MEMES.default)}`

const STABLE_FRAMES_REQUIRED = 5

// Tuning knobs — mirror main.py.
const YAW_THRESHOLD_DEG = 18
const PITCH_THRESHOLD_DEG = 15
const GLASSES_NEAR_FACE_DIST = 0.28
const MOUTH_NEAR_DIST = 0.14
const ELBOW_BEND_MAX_DEG = 100
const POSE_VISIBILITY_MIN = 0.5
const HANDS_TOGETHER_DIST = 0.12
const HANDS_APART_MIN_DIST = 0.15
const THINKING_NEAR_MOUTH_DIST = 0.25
const SHY_NEAR_FACE_DIST = 0.30
const SHY_HEIGHT_TOLERANCE = 0.18
const HUG_BELOW_FACE_DIST = 0.20
const MOUTH_LANDMARK = 13

// BlazePose ids.
const LEFT_SHOULDER = 11, RIGHT_SHOULDER = 12
const LEFT_ELBOW = 13, RIGHT_ELBOW = 14
const LEFT_WRIST = 15, RIGHT_WRIST = 16
const LEFT_HIP = 23, RIGHT_HIP = 24

// Non-thumb finger (tip, base) pairs, wrist-relative.
const FINGER_JOINTS = [[8, 5], [12, 9], [16, 13], [20, 17]]

const dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const centerOf = (lms) => {
  let x = 0, y = 0
  for (const p of lms) { x += p.x; y += p.y }
  return { x: x / lms.length, y: y / lms.length }
}
const vlen = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

const fingersUp = (lm) => {
  const wrist = lm[0]
  const pinkyBase = lm[17]
  const thumbExt = dist2(lm[4], pinkyBase) > dist2(lm[2], pinkyBase) * 1.1
  const out = [thumbExt ? 1 : 0]
  for (const [tip, base] of FINGER_JOINTS) {
    out.push(dist2(wrist, lm[tip]) > dist2(wrist, lm[base]) * 1.15 ? 1 : 0)
  }
  return out
}

const classifySingleHand = (f) => {
  const [thumb, index, middle, ring, pinky] = f
  const fourCurled = !(index || middle || ring || pinky)
  if (fourCurled) return thumb ? 'thumbs_up' : 'fist'
  if (index && middle && ring && pinky && thumb) return 'open_palm'
  if (index && !middle && !ring && !pinky) return 'pointer'
  return null
}

const thumbDyRatio = (lm) => {
  const scale = dist2(lm[0], lm[9])
  if (scale < 1e-6) return 0
  return (lm[4].y - lm[0].y) / scale
}
const thumbPointsDown = (lm) => thumbDyRatio(lm) > 0.35

const isPinch = (lm) => {
  const scale = dist2(lm[0], lm[9])
  if (scale < 1e-6) return false
  const ti = dist2(lm[4], lm[8])
  const tm = dist2(lm[4], lm[12])
  return ti < scale * 0.5 && ti < tm * 0.7
}

const poseVisible = (p) => (p?.visibility ?? 1) >= POSE_VISIBILITY_MIN

const elbowAngleDeg = (s, e, w) => {
  const v1x = s.x - e.x, v1y = s.y - e.y
  const v2x = w.x - e.x, v2y = w.y - e.y
  const n1 = Math.hypot(v1x, v1y), n2 = Math.hypot(v2x, v2y)
  if (n1 < 1e-6 || n2 < 1e-6) return null
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (n1 * n2)))
  return Math.acos(cos) * 180 / Math.PI
}

const bicepSignals = (pose) => {
  if (!pose) return null
  let best = null
  for (const [si, ei, wi] of [[LEFT_SHOULDER, LEFT_ELBOW, LEFT_WRIST], [RIGHT_SHOULDER, RIGHT_ELBOW, RIGHT_WRIST]]) {
    const s = pose[si], e = pose[ei], w = pose[wi]
    if (!(poseVisible(s) && poseVisible(e) && poseVisible(w))) continue
    const a = elbowAngleDeg(s, e, w)
    if (a === null) continue
    const wristAbove = s.y - w.y
    const elbowOut = Math.abs(e.x - s.x)
    if (best === null || a < best.angle) best = { angle: a, wristAbove, elbowOut }
  }
  return best
}

const detectBicep = (pose) => {
  const s = bicepSignals(pose)
  if (!s) return false
  return s.angle < ELBOW_BEND_MAX_DEG && s.wristAbove > 0.06 && s.elbowOut > 0.06
}

const detectCrossArms = (pose) => {
  if (!pose) return false
  const lw = pose[LEFT_WRIST], rw = pose[RIGHT_WRIST]
  const ls = pose[LEFT_SHOULDER], rs = pose[RIGHT_SHOULDER]
  if (!(poseVisible(lw) && poseVisible(rw) && poseVisible(ls) && poseVisible(rs))) return false
  const lh = pose[LEFT_HIP], rh = pose[RIGHT_HIP]
  const chestTop = Math.min(ls.y, rs.y)
  const chestBottom = (poseVisible(lh) && poseVisible(rh)) ? Math.max(lh.y, rh.y) : chestTop + 0.35
  const wristsClose = dist2(lw, rw) < 0.18
  const avgY = (lw.y + rw.y) / 2
  return wristsClose && chestTop < avgY && avgY < chestBottom
}

const twoHandCenters = (handsLms) => {
  if (handsLms.length !== 2) return null
  return [centerOf(handsLms[0]), centerOf(handsLms[1])]
}

const detectShy = (handsLms, headCenter) => {
  const c = twoHandCenters(handsLms)
  if (!c || !headCenter) return false
  if (vlen(c[0], c[1]) <= HANDS_APART_MIN_DIST) return false
  return c.every(p =>
    vlen(p, headCenter) < SHY_NEAR_FACE_DIST &&
    Math.abs(p.y - headCenter.y) < SHY_HEIGHT_TOLERANCE
  )
}

const detectThinking = (handsLms, mouth) => {
  const c = twoHandCenters(handsLms)
  if (!c || !mouth) return false
  if (vlen(c[0], c[1]) >= HANDS_TOGETHER_DIST) return false
  const avg = { x: (c[0].x + c[1].x) / 2, y: (c[0].y + c[1].y) / 2 }
  return vlen(avg, mouth) < THINKING_NEAR_MOUTH_DIST
}

const detectHug = (handsLms, headCenter) => {
  const c = twoHandCenters(handsLms)
  if (!c || !headCenter) return false
  if (vlen(c[0], c[1]) >= HANDS_TOGETHER_DIST) return false
  const avgY = (c[0].y + c[1].y) / 2
  return avgY - headCenter.y > HUG_BELOW_FACE_DIST
}

// Face transform-matrix -> yaw/pitch. tasks-vision returns a flat 16 in
// column-major order (row r, column c is m[c * 4 + r]), unlike the numpy
// matrix in main.py. Reading it row-major flips the sign of the pitch.
const headYawDeg = (m) => Math.asin(Math.max(-1, Math.min(1, m[8]))) * 180 / Math.PI
const headPitchDeg = (m) => Math.asin(Math.max(-1, Math.min(1, -m[9]))) * 180 / Math.PI

const classifyGesture = (handRes, faceRes, poseRes) => {
  const hands = handRes?.landmarks || []
  const pose = poseRes?.landmarks?.[0] || null

  let headCenter = { x: 0.5, y: 0.3 }
  let mouthPoint = null
  let yawDeg = null, pitchDeg = null
  if (faceRes?.faceLandmarks?.length) {
    const fl = faceRes.faceLandmarks[0]
    headCenter = centerOf(fl)
    mouthPoint = { x: fl[MOUTH_LANDMARK].x, y: fl[MOUTH_LANDMARK].y }
  }
  if (faceRes?.facialTransformationMatrixes?.length) {
    const m = faceRes.facialTransformationMatrixes[0].data
    yawDeg = headYawDeg(m)
    pitchDeg = headPitchDeg(m)
  }

  // Per-hand shape/position first.
  for (const lm of hands) {
    const hc = centerOf(lm)

    if (isPinch(lm)) {
      if (vlen(hc, headCenter) < GLASSES_NEAR_FACE_DIST) return { gesture: 'glasses', yawDeg, pitchDeg }
      continue
    }

    const fingers = fingersUp(lm)
    const g = classifySingleHand(fingers)

    if (g === 'fist' || g === 'thumbs_up') {
      const besideHead =
        Math.abs(hc.y - headCenter.y) < 0.15 &&
        Math.abs(hc.x - headCenter.x) > 0.08 &&
        Math.abs(hc.x - headCenter.x) < 0.30
      if (besideHead) return { gesture: 'fist_by_head', yawDeg, pitchDeg }
      if (g === 'thumbs_up') {
        return { gesture: thumbPointsDown(lm) ? 'thumbs_down' : 'thumbs_up', yawDeg, pitchDeg }
      }
      continue
    }

    if (g === 'pointer') {
      const tip = { x: lm[8].x, y: lm[8].y }
      if (mouthPoint && vlen(tip, mouthPoint) < MOUTH_NEAR_DIST) {
        return { gesture: 'finger_mouth', yawDeg, pitchDeg }
      }
      return { gesture: 'nerd', yawDeg, pitchDeg }
    }
  }

  // Two-hand shape/position gestures next.
  const faceSeen = !!(faceRes?.faceLandmarks?.length)
  if (detectShy(hands, faceSeen ? headCenter : null)) return { gesture: 'shy', yawDeg, pitchDeg }
  if (detectThinking(hands, mouthPoint)) return { gesture: 'thinking', yawDeg, pitchDeg }
  if (detectHug(hands, faceSeen ? headCenter : null)) return { gesture: 'hug', yawDeg, pitchDeg }

  // Pose-based fallbacks.
  if (detectCrossArms(pose)) return { gesture: 'cross_arms', yawDeg, pitchDeg }
  if (detectBicep(pose)) return { gesture: 'bicep', yawDeg, pitchDeg }

  if (hands.length === 2) return { gesture: 'two_hands', yawDeg, pitchDeg }

  if (pitchDeg !== null && pitchDeg > PITCH_THRESHOLD_DEG) return { gesture: 'sad', yawDeg, pitchDeg }
  if (yawDeg !== null && Math.abs(yawDeg) > YAW_THRESHOLD_DEG) return { gesture: 'side_eye', yawDeg, pitchDeg }

  return { gesture: 'default', yawDeg, pitchDeg }
}

const OPEN = { thumb: true, index: true, middle: true, ring: true, pinky: true }
const happy = { mood: 'happy', features: { smiling: true } }
// What to do, and how the drawn figure does it (see Puppet).
const GESTURES = [
  { id: 'default', name: 'Poker face', how: 'Do nothing at all.', pose: {} },
  { id: 'thumbs_up', name: 'Thumbs up', how: 'Thumb up, away from your face.', pose: { hands: [null, [318, 196, 62]], fingers: { thumb: true }, face: happy } },
  { id: 'thumbs_down', name: 'Thumbs down', how: 'Thumb down, away from your face.', pose: { hands: [null, [322, 186, -74]], fingers: { thumb: true }, face: { mood: 'angry' } } },
  { id: 'fist_by_head', name: 'Lollipop', how: 'A fist beside your head.', pose: { hands: [null, [288, 150, -8]], face: happy } },
  { id: 'glasses', name: 'Glasses', how: 'Pinch thumb and index next to your eye.', pose: { hands: [null, [258, 148, -14]], pinch: true } },
  { id: 'finger_mouth', name: 'Finger to mouth', how: 'Index finger near your mouth.', pose: { hands: [null, [212, 190, 0]], fingers: { index: true } } },
  { id: 'nerd', name: 'Nerd', how: 'Index finger up, away from your mouth.', pose: { hands: [null, [312, 172, 0]], fingers: { index: true } } },
  { id: 'bicep', name: 'Bicep', how: 'Bend your elbow, wrist above the shoulder.', pose: { hands: [null, [332, 150, -12]], elbows: [null, [372, 268]], face: happy } },
  { id: 'cross_arms', name: 'Crossed arms', how: 'Both wrists together at your chest.', pose: { hands: [[232, 246, 52], [168, 246, -52]], elbows: [[118, 300], [282, 300]], face: { mood: 'angry' } } },
  { id: 'shy', name: 'Shy', how: 'One hand on each cheek.', pose: { hands: [[126, 178, 16], [274, 178, -16]], fingers: OPEN, face: happy } },
  { id: 'thinking', name: 'Thinking', how: 'Hands together at your chin.', pose: { hands: [[184, 222, 12], [216, 222, -12]], face: { mood: 'neutral' } } },
  { id: 'hug', name: 'Hug', how: 'Hands together, below your face.', pose: { hands: [[178, 266, 26], [222, 266, -26]], face: happy } },
  { id: 'sad', name: 'Sad', how: 'Look down.', pose: { nod: 1, face: { mood: 'sad' } } },
  { id: 'two_hands', name: 'Truck', how: 'Show both open hands.', pose: { hands: [[78, 176, -6], [322, 176, 6]], fingers: OPEN, face: { mood: 'surprised', features: { mouthOpen: 0.4 } } } },
  { id: 'side_eye', name: 'Side eye', how: 'Turn your head to the side.', pose: { turn: 1 } },
].map((g) => ({ ...g, src: memeUrl(g.id) }))

export default function GestureHammy() {
  const videoRef = useRef(null)
  const [gesture, setGesture] = useState('default')
  const [yaw, setYaw] = useState(0)
  const [pitch, setPitch] = useState(0)
  const [error, setError] = useState(null)
  const [running, setRunning] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showHud, setShowHud] = useState(false)
  const stateRef = useRef({
    handLM: null, faceLM: null, poseLM: null,
    lastVideoTime: -1,
    current: 'default', candidate: 'default', streak: 0,
  })

  useEffect(() => { document.title = 'Hammy Hamster · Sid' }, [])

  const start = async () => {
    setError(null)
    setLoading(true)
    try {
      const fileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM)
      stateRef.current.handLM ??= await HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: HAND_MODEL, delegate: 'GPU' },
        runningMode: 'VIDEO', numHands: 2,
        minHandDetectionConfidence: 0.6, minTrackingConfidence: 0.6,
      })
      stateRef.current.faceLM ??= await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: FACE_MODEL, delegate: 'GPU' },
        runningMode: 'VIDEO', numFaces: 1,
        outputFacialTransformationMatrixes: true,
        minFaceDetectionConfidence: 0.6, minTrackingConfidence: 0.6,
      })
      stateRef.current.poseLM ??= await PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: POSE_MODEL, delegate: 'GPU' },
        runningMode: 'VIDEO', numPoses: 1,
        minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5,
      })
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })
      if (!videoRef.current) {   // left the page while the models loaded
        stream.getTracks().forEach(t => t.stop())
        return
      }
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setLoading(false)
      setRunning(true)
      requestAnimationFrame(loop)
    } catch (e) {
      setLoading(false)
      setError(e.message || String(e))
    }
  }

  const stop = () => {
    setRunning(false)
    const v = videoRef.current
    if (v?.srcObject) {
      v.srcObject.getTracks().forEach(t => t.stop())
      v.srcObject = null   // also what ends the detection loop
    }
    Object.assign(stateRef.current, { candidate: 'default', streak: 0 })
    apply('default')
  }

  useEffect(() => () => {
    stop()
    const st = stateRef.current
    for (const k of ['handLM', 'faceLM', 'poseLM']) { st[k]?.close?.(); st[k] = null }
  }, [])

  const apply = (g) => {
    const st = stateRef.current
    if (g === st.current) return
    st.current = g
    setGesture(g)
  }

  const loop = () => {
    const st = stateRef.current
    const v = videoRef.current
    if (!v?.srcObject || !st.handLM || !st.faceLM || !st.poseLM) return
    if (v.readyState >= 2 && v.currentTime !== st.lastVideoTime) {
      st.lastVideoTime = v.currentTime
      const ts = performance.now()
      const hr = st.handLM.detectForVideo(v, ts)
      const fr = st.faceLM.detectForVideo(v, ts)
      const pr = st.poseLM.detectForVideo(v, ts)
      const { gesture: g, yawDeg, pitchDeg } = classifyGesture(hr, fr, pr)
      if (yawDeg !== null) setYaw(yawDeg)
      if (pitchDeg !== null) setPitch(pitchDeg)
      if (g === st.candidate) st.streak++
      else { st.candidate = g; st.streak = 1 }
      if (st.streak >= STABLE_FRAMES_REQUIRED) apply(g)
    }
    requestAnimationFrame(loop)
  }

  return (
    <div className='relative min-h-screen overflow-hidden bg-bg pb-24 page-top text-ink-1'>
      <AmbientBackdrop hues={['var(--cat-game)', 'var(--rose)']} />
      <div className='sight-font relative mx-auto max-w-container px-5 sm:px-6'>
        <header className='mb-6'>
          <SplitHeading as='h1' animateOnMount className='text-[clamp(2.4rem,4.6vw,3.75rem)] font-extrabold leading-[1.02] tracking-tight' text='Fifteen moods, *one dramatic hamster*' />
          <p className='mt-3 text-[16px] leading-snug text-ink-2'>Hands, head and arms all count. Your camera picture stays on this device.</p>
        </header>
        <GestureBoard
          gestures={GESTURES} seen={gesture} pictureOf={memeUrl}
          videoRef={videoRef} running={running} starting={loading} error={error} onStart={start} onStop={stop} onForget={() => setError(null)}
          showNumbers={showHud} onNumbers={setShowHud}
          numbers={`Turned ${yaw >= 0 ? '+' : ''}${yaw.toFixed(1)}° of ${YAW_THRESHOLD_DEG}°, down ${pitch >= 0 ? '+' : ''}${pitch.toFixed(1)}° of ${PITCH_THRESHOLD_DEG}°`}
        />
      </div>
    </div>
  )
}
