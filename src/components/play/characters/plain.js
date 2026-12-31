// A simple figure in the colours of a look, made at once: it stands in until the real
// body is modelled, with the same joints, so it runs and jumps like the real one.
//
//   plain(look, J) → { geometry, bind }      J: joints() of the person
import { BufferAttribute, CapsuleGeometry, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { rgb } from '../../arcade/runner/build'
import { B, bindings } from '../../arcade/runner/joints'
import { colourOf } from '../shared/look.js'

const UP = new Vector3(0, 1, 0), along = new Vector3(), turn = new Quaternion(), Z = new Vector3(0, 0, 1), one = new Vector3(1, 1, 1)

// One bone moves the whole piece. surf and rest are what the material of the figures asks for.
function piece(geometry, bone, color, skin = 0) {
  const n = geometry.attributes.position.count, fill = (size, value) => { const a = new Float32Array(n * size); for (let i = 0; i < n; i++) a.set(value, i * size); return new BufferAttribute(a, size) }
  geometry.deleteAttribute('uv')
  geometry.setAttribute('color', fill(3, color))
  geometry.setAttribute('surf', fill(3, [0.8, 0, skin]))
  geometry.setAttribute('rest', fill(4, [0, 0, 0, 0]))
  geometry.setAttribute('skinIndex', new BufferAttribute(new Uint8Array(n * 4).map((_, i) => (i % 4 ? 0 : B[bone])), 4))
  geometry.setAttribute('skinWeight', fill(4, [1, 0, 0, 0]))
  return geometry
}
const limb = (from, to, r) => {
  along.fromArray(to).sub(new Vector3().fromArray(from))
  const long = along.length()
  return new CapsuleGeometry(r, long, 3, 9).applyQuaternion(turn.setFromUnitVectors(UP, along.normalize())).translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2)
}
const ball = ([x, y, z], [a, b, c], from = 0, to = Math.PI, lean = 0) => new SphereGeometry(1, 14, 9, 0, Math.PI * 2, from, to).rotateX(lean).scale(a, b, c).translate(x, y, z)

export default function plain(look, J) {
  const c = Object.fromEntries(['skin', 'hair', 'top', 'legs', 'shoes'].map((part) => [part, rgb(colourOf(look, part))])), [x, y, z] = J.skull, big = J.big, wide = J.shW
  const parts = [
    piece(ball([0, J.hips[1] + 0.005, 0], [J.hipW + 0.065, 0.1, 0.105]), 'hips', c.legs),
    piece(ball([0, J.belly[1] + 0.02, 0], [wide * 0.78, 0.13, 0.108]), 'belly', c.top),
    piece(ball([0, J.chest[1] + 0.055, 0], [wide * 0.98, 0.165, 0.12]), 'chest', c.top),
    piece(limb(J.neck, J.head, 0.045), 'neck', c.skin, 1),
    piece(ball([x, y, z], [0.158 * big, 0.17 * big, 0.158 * big]), 'head', c.skin, 1),
    piece(ball([x, y + 0.012, z + 0.012], [0.176 * big, 0.185 * big, 0.176 * big], 0, 1.45, 0.42), 'head', c.hair),
  ]
  for (let i = 0; i < 2; i++) {
    const s = i ? 'R' : 'L', [ex, ey] = J.eye[i], [ax, , az] = J.ank[i]
    parts.push(
      piece(ball([ex * 0.9, ey, z - 0.146 * big], [0.017 * big, 0.026 * big, 0.012 * big]), 'head', [0.02, 0.015, 0.02]),
      piece(limb(J.sh[i], J.el[i], 0.05), `arm${s}`, c.top), piece(limb(J.el[i], J.wr[i], 0.041), `fore${s}`, c.top), piece(ball(J.kn[i], [0.044, 0.05, 0.044]), `hand${s}`, c.skin, 1),
      piece(limb(J.hip[i], J.knee[i], 0.068), `leg${s}`, c.legs), piece(limb(J.knee[i], J.ank[i], 0.054), `shin${s}`, c.legs), piece(ball([ax, 0.045, az - 0.045], [0.056, 0.045, 0.115]), `foot${s}`, c.shoes),
    )
  }
  return {
    geometry: mergeGeometries(parts),
    bind: bindings(J).map(([bx, by, bz, a, size]) => new Matrix4().compose(new Vector3(bx, by, bz), new Quaternion().setFromAxisAngle(Z, a), size ? new Vector3(...size) : one)),
  }
}
