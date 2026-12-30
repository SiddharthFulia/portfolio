// The joints of a figure while it is modelled: standing, arms apart, in metres.
// Front is -z, up is y, the right hand is at +x. [0] is left, [1] is right.
export const BONES = [
  'hips', 'belly', 'chest', 'neck', 'head', 'eyeL', 'eyeR', 'lidL', 'lidR', 'lowL', 'lowR', 'browL', 'browR', 'lipL', 'lipR', 'jaw', 'pinchL', 'pinchR', 'grit', 'howl',
  'armL', 'elbowL', 'foreL', 'handL', 'fingL', 'armR', 'elbowR', 'foreR', 'handR', 'fingR',
  'legL', 'kneeL', 'shinL', 'footL', 'toeL', 'legR', 'kneeR', 'shinR', 'footR', 'toeR', 'propL', 'propR',
]
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]))
export const S = ['L', 'R']
export const APART = 0.62 // the arms stand off the body like this while it is modelled

// Things a hand can hold are modelled here, before the figure, and jump into
// the hand by their size (arm.prop). `flat`: they keep the turn of the chest.
export const PROP = [0, 0.4, -0.9]

const BODY = {
  leg: 0.63,      // height of the hip joints
  ankle: 0.075, ball: 0.1,
  hipW: 0.082, torso: 0.36, shW: 0.165,
  upper: 0.185, fore: 0.17,
  neck: 0.05, brow: 0.052,
  big: 1.08,      // size of the head
  hand: 1.1, eye: [0.039, 0.0455, 0.036],
}

/** The joints of a body while it is modelled: standing, arms apart. */
export function joints(body) {
  const b = { ...BODY, ...body }
  const J = { ...b, thigh: (b.leg - b.ankle) * 0.514, shin: (b.leg - b.ankle) * 0.494 }
  J.hips = [0, b.leg + 0.035, 0]
  J.belly = [0, b.leg + 0.035 + b.torso * 0.24, 0.004]
  J.chest = [0, b.leg + 0.035 + b.torso * 0.52, 0.008]
  const sh = b.leg + b.torso
  J.neck = [0, sh + 0.035, 0.012]
  J.head = [0, sh + 0.035 + b.neck, 0.004]
  J.skull = [0, J.head[1] + 0.165 * b.big, -0.012]
  J.sh = [-1, 1].map((s) => [s * b.shW, sh, 0.012])
  const out = Math.sin(APART), down = Math.cos(APART)
  const along = (p, s, l) => [p[0] + s * out * l, p[1] - down * l, p[2]]
  J.el = [0, 1].map((i) => along(J.sh[i], i ? 1 : -1, b.upper))
  J.wr = [0, 1].map((i) => along(J.el[i], i ? 1 : -1, b.fore))
  J.kn = [0, 1].map((i) => along(J.wr[i], i ? 1 : -1, 0.062 * b.hand))
  J.hip = [-1, 1].map((s) => [s * b.hipW, b.leg, 0])
  J.knee = [-1, 1].map((s) => [s * b.hipW, b.ankle + J.shin, 0])
  J.ank = [-1, 1].map((s) => [s * b.hipW, b.ankle, 0])
  const hs = b.big
  J.eyeSize = b.eye.map((v) => v * hs)
  J.jaw = [0, J.skull[1] - 0.105 * hs, J.skull[2] - 0.15 * hs]
  J.eye = [-1, 1].map((s) => [s * 0.066 * hs, J.skull[1] - 0.008 * hs, J.skull[2] - 0.136 * hs])
  J.brow = [-1, 1].map((s) => [s * 0.07 * hs, J.skull[1] + b.brow * hs, J.skull[2] - 0.16 * hs])
  J.lip = [-1, 1].map((s) => [s * 0.045 * hs, J.skull[1] - 0.1 * hs, J.skull[2] - 0.15 * hs])
  J.grit = [0, J.skull[1] - 0.113 * hs, J.skull[2] - 0.17 * hs]
  J.high = J.skull[1] + 0.21 * hs
  return J
}

/** Where every bone is while the body is modelled: [x, y, z, turn about z, size]. */
export function bindings(J) {
  const at = {}
  const put = (name, p, turn = 0, size = null) => { at[name] = [...p, turn, size] }
  for (const n of ['hips', 'belly', 'chest', 'neck', 'head', 'jaw', 'grit']) put(n, J[n])
  put('howl', J.grit)
  for (let i = 0; i < 2; i++) {
    const s = S[i], arm = (i ? 1 : -1) * APART
    for (const n of ['eye', 'lid', 'low']) put(n + s, J.eye[i], 0, J.eyeSize)
    put(`pinch${s}`, J.eye[i]); put(`brow${s}`, J.brow[i]); put(`lip${s}`, J.lip[i])
    put(`arm${s}`, J.sh[i], arm); put(`elbow${s}`, J.el[i], arm); put(`fore${s}`, J.el[i], arm); put(`hand${s}`, J.wr[i], arm)
    put(`fing${s}`, J.kn[i], arm); put(`prop${s}`, PROP)
    put(`leg${s}`, J.hip[i]); put(`knee${s}`, J.knee[i]); put(`shin${s}`, J.knee[i]); put(`foot${s}`, J.ank[i])
    put(`toe${s}`, [J.ank[i][0], J.ank[i][1] - J.ankle + 0.022, J.ank[i][2] - J.ball])
  }
  return BONES.map((n) => at[n])
}
