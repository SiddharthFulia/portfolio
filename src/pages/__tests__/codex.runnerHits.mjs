// Every person of the two running games through every way to be hit: nobody lies in
// the ground or in what was hit, nobody smiles about it, nothing jumps from one
// picture to the next, what came off lies still beside the body and not on it, and
// is back in the next run.
// Run with: node src/pages/__tests__/codex.runnerHits.mjs          about half a minute, no browser

import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const quiet = { matches: false, addEventListener() {} } // reduced motion, switched below
globalThis.window = { matchMedia: () => quiet, addEventListener() {} }
globalThis.matchMedia = window.matchMedia

const from = fileURLToPath(new URL('../../components/arcade/runner/', import.meta.url)).replace(/\\/g, '/')
const { outputFiles: [bundle] } = await build({
  stdin: { contents: "export * from './figures.js'; export * from './hits.js'; export { BONES } from './joints.js'; export { default as body } from './bodies.js'; export { Matrix4 } from 'three'", resolveDir: from },
  bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error',
})
const { makeFigure, CASTS, HITS, USUAL, slowly, BONES, body, Matrix4 } = await import(`data:text/javascript;base64,${Buffer.from(bundle.contents).toString('base64')}`)

// Typical things to run into, as the games have them. `high`: how high they were in the air.
const INTO = {
  trip: { hit: { top: 0.62, wall: -0.32, deep: 0.9, side: 1 } },
  flip: { hit: { under: 0.98, wall: -0.3, deep: 0.25 } },
  splat: { hit: { wall: -0.3, high: 0.6 }, before: 'jump' },
  plow: { hit: { wall: -0.55, side: 1 }, before: 'slide' },
  drop: { hit: { wall: -0.3, high: 0.45, top: 0.62 }, before: 'jump' },
  side: { hit: { side: 1, wall: 0.3 } },
  plunge: { hole: true }, brink: { hole: true },
}
const DT = 1 / 60, kinds = Object.keys(HITS), people = Object.values(CASTS).flat().map((c) => c.id)

const m = new Matrix4()
/** Calls see(x, y, z, bone) for every third corner where the pose has put it. */
function corners(figure, see) {
  figure.root.updateMatrixWorld(true)
  let mesh
  figure.root.traverse((o) => { if (o.isSkinnedMesh) mesh = o })
  const { position: { array: P }, skinIndex: { array: I }, skinWeight: { array: W } } = mesh.geometry.attributes
  const to = mesh.skeleton.bones.map((b, i) => m.multiplyMatrices(b.matrixWorld, mesh.skeleton.boneInverses[i]).elements.slice())
  for (let v = 0; v < P.length / 3; v += 3) {
    const a = P[v * 3], b = P[v * 3 + 1], c = P[v * 3 + 2]
    let x = 0, y = 0, z = 0, most = 0, bone = 0
    for (let k = v * 4; k < v * 4 + 4; k++) {
      const w = W[k], e = to[I[k]]
      if (!w) continue
      x += w * (e[0] * a + e[4] * b + e[8] * c + e[12]); y += w * (e[1] * a + e[5] * b + e[9] * c + e[13]); z += w * (e[2] * a + e[6] * b + e[10] * c + e[14])
      if (w > most) { most = w; bone = I[k] }
    }
    see(x, y, z, bone)
  }
}
const reach = (figure) => { let r = 0; corners(figure, (x, y, z) => { r = Math.max(r, Math.hypot(x, y - 0.6, z)) }); return r }

const worst = {}
const note = (what, value, where) => { if (!(value <= (worst[what]?.value ?? -Infinity))) worst[what] = { value, where } }

const FAR = 0.3 // metres between the body and what came off, surface to surface
/** How near the things that have come off are to the body, and where their middles are. */
function apart(figure, things) {
  const skin = [], loose = new Map(things.map((b) => [b, []]))
  corners(figure, (x, y, z, bone) => { if (bone < BONES.length) skin.push([x, y, z]); else loose.get(bone)?.push([x, y, z]) })
  let near = Infinity
  const middles = [...loose.values()].map((list) => {
    for (let i = 0; i < list.length; i += 5) for (let k = 0; k < skin.length; k += 3) near = Math.min(near, Math.hypot(...list[i].map((v, n) => v - skin[k][n])))
    return [0, 1, 2].map((n) => list.reduce((sum, p) => sum + p[n], 0) / list.length)
  })
  return { near, middles }
}

async function crash(id, kind, side = 1) {
  const figure = makeFigure(id), { hit: own, before = 'run', hole } = INTO[kind] ?? {}, hit = { ...USUAL[kind], ...own, side }, { lasts } = HITS[kind]
  const things = lasts || hole || quiet.matches ? [] : (await body(id)).loose.filter((l) => l.fly).map((l) => l.bone)
  await figure.ready
  const run = (seconds) => { for (let t = 0; t < seconds; t += DT) figure.update(DT, { move: 'run', speed: 9 }) }
  run(0.5)
  const whole = reach(figure)
  for (let t = 0; t < 0.24; t += DT) {
    figure.root.position.y = before === 'jump' ? hit.high * (t / 0.24) : 0
    figure.update(DT, { move: before, speed: 9, t: 0.26 + t, scare: 1 })
  }
  let last = null
  for (let n = 0, t = 0; t < (lasts ?? 3); n++, t += DT) {
    figure.root.position.y = hole ? -6 * Math.max(0, t - 0.3) ** 2 : 0
    figure.update(DT * slowly(t, quiet.matches), { move: kind, speed: 0, hit })
    const where = `${id}, ${kind}, ${t.toFixed(2)} s`
    if (t > 0.12) note('smile', figure.smile, where)
    const at = [figure.spots.hips, figure.spots.head, ...figure.spots.hand, ...figure.spots.foot].map((p) => p.clone().applyMatrix4(figure.root.children[0].matrix))
    if (last) at.forEach((p, i) => note('jump', p.distanceTo(last[i]), where))
    last = at
    if (hole || n % 2 || side < 0) continue
    corners(figure, (x, y, z, bone) => {
      const body = bone < BONES.length
      note(body ? 'body under the ground' : 'things under the ground', -y, where)
      if (!body) return
      if (kind === 'side') { if (y < 0.62) note('body in the wall', x - hit.wall, where) }
      else if (own && kind !== 'trip' && y > (hit.under ?? 0) && y < (hit.top ?? 9)) note('body in the wall', Math.min(hit.wall - z, hit.under ? y - hit.under : 9, hit.top ? hit.top - y : 9), where)
    })
  }
  if (things.length) {
    const lie = (seconds) => { for (let t = 0; t < seconds; t += DT) figure.update(DT, { move: kind, hit }); return apart(figure, things) }
    const { middles: resting } = lie(1), { near, middles } = lie(0.3), where = `${id}, ${kind}, side ${side}` // paper sails for a while
    note('things too near the body', FAR - near, where)
    note('things still on the move', Math.max(...middles.map((p, i) => Math.hypot(...p.map((v, n) => v - resting[i][n])))), where)
  }
  figure.root.position.y = 0
  run(1.5)
  note('left behind', reach(figure) - whole, `${id}, after ${kind}`)
  figure.dispose()
}

const LIMITS = { 'body under the ground': 0.03, 'things under the ground': 0.07, 'body in the wall': 0.09, 'things too near the body': 0, 'things still on the move': 0.05, smile: 0, jump: 0.36, 'left behind': 0.25 }
for (const calm of [false, true]) {
  quiet.matches = calm
  for (const id of calm ? people.slice(0, 2) : people) for (const kind of kinds) for (const side of calm ? [1] : [1, -1]) await crash(id, kind, side)
  for (const [what, { value, where }] of Object.entries(worst)) {
    console.log(`  ${what}: ${value.toFixed(3)} (${where})`)
    assert.ok(value <= LIMITS[what], `${what}: ${value.toFixed(3)} at ${where}`)
    delete worst[what]
  }
  console.log(`PASS ${calm ? 'with reduced motion' : `${people.length} people, ${kinds.length} ways to be hit`}`)
}
