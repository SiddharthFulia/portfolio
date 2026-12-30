// Which gesture of the two gesture pages somebody makes. Plain functions of what
// src/lib/hands reads, tested in scripts/test-hands.mjs.
//
//   catGesture(frame, wide) → 'shhh' and so on      hamGesture(frame, wide)
//   steady(ms) → (gesture, t) → the gesture once it has lasted that long, one wrong picture aside
//
// wide: how much wider than high the picture is. Lengths near the head count in
// widths of the face, so it does not matter how far away somebody sits.

const gap = (a, b, wide) => Math.hypot((a.x - b.x) * wide, a.y - b.y)
const middle = (h) => h.palm
const pointing = (h) => h.gesture === 'point'
const folded = (h) => !h.fingers.slice(1).some(Boolean)

export const TURNED = 15, TURNED_HAM = 18, NODDED = 15      // degrees

/** frame: { hands, face, faceAt }, faceAt: how many ms ago the face was last seen. */
export function catGesture({ hands, face, faceAt = 0 }, wide) {
  const near = (p, q) => gap(p, q, wide) / face.width
  if (hands.length >= 2) {
    const [a, b] = hands
    if (pointing(a) && pointing(b) && gap(a.points[8], b.points[8], wide) < 0.7 * (a.size + b.size)) return 'twoFingersTogether'
    if (face && near(middle(a), face.mouth) < 2.2 && near(middle(b), face.mouth) < 2.2) {
      const top = face.mouth.y - face.width * 1.1
      return middle(a).y < top && middle(b).y < top ? 'twoHandsOnHead' : 'crashOutCat'
    }
  }
  const h = hands[0]
  if (h) {
    const [thumb, index, long, ring, pinky] = h.fingers
    if (folded(h)) return 'fist'
    if (thumb && pinky && !index && !long && !ring) return 'rockstar'
    if (pointing(h)) return face && near(h.points[8], face.mouth) < 0.55 ? 'shhh' : 'oneFingerUp'
    // A hand in front of the face hides it, so the last place of the face counts for longer.
    if (face && near(h.points[9], face.mouth) < (faceAt < 150 ? 0.7 : 1.3)) return 'handCoverFace'
    if (index && long && ring && pinky) return 'handStretchedOut'
  }
  return face && Math.abs(face.yaw) > TURNED ? 'sideEyeCat' : 'default'
}

const at = { leftShoulder: 11, rightShoulder: 12, leftElbow: 13, rightElbow: 14, leftWrist: 15, rightWrist: 16, leftHip: 23, rightHip: 24 }

function bent(pose, wide) {
  return ['left', 'right'].some((side) => {
    const [s, e, w] = ['Shoulder', 'Elbow', 'Wrist'].map((k) => pose[at[side + k]])
    if (!(s.seen > 0.5 && e.seen > 0.5 && w.seen > 0.5)) return false
    const ax = (s.x - e.x) * wide, ay = s.y - e.y, bx = (w.x - e.x) * wide, by = w.y - e.y
    const angle = (Math.acos(Math.max(-1, Math.min(1, (ax * bx + ay * by) / (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1)))) * 180) / Math.PI
    const across = gap(pose[at.leftShoulder], pose[at.rightShoulder], wide)
    return angle < 100 && s.y - w.y > 0.15 * across && Math.abs(e.x - s.x) * wide > 0.15 * across
  })
}

function crossed(pose, wide) {
  const [lw, rw, ls, rs, lh, rh] = ['leftWrist', 'rightWrist', 'leftShoulder', 'rightShoulder', 'leftHip', 'rightHip'].map((k) => pose[at[k]])
  if (![lw, rw, ls, rs].every((p) => p.seen > 0.5)) return false
  const across = gap(ls, rs, wide), top = Math.min(ls.y, rs.y), low = lh.seen > 0.5 && rh.seen > 0.5 ? Math.max(lh.y, rh.y) : top + across * 1.1, y = (lw.y + rw.y) / 2
  return gap(lw, rw, wide) < 0.6 * across && y > top && y < low
}

/** frame: { hands, face, pose } */
export function hamGesture({ hands, face, pose }, wide) {
  const near = (p, q) => gap(p, q, wide) / face.width
  const [a, b] = hands.map(middle), apart = b && face ? near(a, b) : 0, y = b && (a.y + b.y) / 2
  // Two hands that touch belong together, whatever each of them does with its thumb.
  if (b && face && apart <= 0.9 && !hands.some(pointing)) {
    const below = (y - face.mouth.y) / face.width
    if (below > 0.7) return 'hug'
    if (near({ x: (a.x + b.x) / 2, y }, face.mouth) < 1) return 'thinking'
  }
  for (const h of hands) {
    if (h.pinching && !folded(h)) {
      if (face && near(middle(h), face.center) < 1.5) return 'glasses'
      continue
    }
    if (folded(h)) {
      const dx = face && (Math.abs(middle(h).x - face.center.x) * wide) / face.width, dy = face && Math.abs(middle(h).y - face.center.y) / face.width
      if (face && dy < 0.7 && dx > 0.45 && dx < 1.7) return 'fist_by_head'
      if (h.gesture === 'thumb') return (h.points[4].y - h.points[0].y) / h.size > 0.35 ? 'thumbs_down' : 'thumbs_up'
      continue
    }
    if (pointing(h)) return face && near(h.points[8], face.mouth) < 0.6 ? 'finger_mouth' : 'nerd'
  }
  if (apart > 0.9 && [a, b].every((p) => near(p, face.center) < 1.4 && Math.abs(p.y - face.center.y) / face.width < 0.8)) return 'shy'
  if (pose && crossed(pose, wide)) return 'cross_arms'
  // Two open hands held up bend the elbows as well.
  if (b && hands.every((h) => h.gesture === 'open')) return 'two_hands'
  if (pose && bent(pose, wide)) return 'bicep'
  if (hands.length >= 2) return 'two_hands'
  if (face && face.pitch > NODDED) return 'sad'
  return face && Math.abs(face.yaw) > TURNED_HAM ? 'side_eye' : 'default'
}

/** Lets a gesture through once nearly every picture of the last ms shows it; the resting one takes rest ms. */
export function steady(ms = 160, rest = 500, calm = 'default') {
  let now = calm, list = []
  return (gesture, t) => {
    const long = gesture === calm ? rest : ms
    list = [...list.filter((x) => t - x.t <= rest + 100), { gesture, t }]
    if (gesture !== now && t - list[0].t >= long) {
      const late = list.filter((x) => t - x.t <= long)
      if (late.filter((x) => x.gesture === gesture).length >= late.length * 0.75) now = gesture
      // Nothing holds, but what was there is gone.
      else if (t - list[0].t >= rest && !list.some((x) => x.gesture === now)) now = calm
    }
    return now
  }
}

/** Keeps a face for a while after it was last seen, and as long as a hand is in front of its place. */
export function lastFace(ms = 1200) {
  let face = null, seen = -Infinity, held = -Infinity
  return (now, t, hands = [], wide = 1) => {
    if (now) { face = now; seen = held = t }
    else if (t - held < ms && hands.some((h) => gap(middle(h), face.mouth, wide) < 1.7 * face.width)) held = t
    return t - held < ms ? { face, faceAt: t - seen } : { face: null, faceAt: Infinity }
  }
}
