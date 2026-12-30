// What lies under the path: a dark sea that mirrors the sky, or a sea of clouds,
// and between the two a bank of fog that rolls over the water.
//
//   const water = makeWater(stage, air)
//   water.show(way, place, into)      into: metres since this place began
import { Mesh, PlaneGeometry } from 'three'
import { WATER } from './air'
import { LONG, PLACES } from './places'

export default function makeWater(stage, air) {
  const u = { uWay: { value: 0 }, uBorder: { value: -999 }, uFrom: { value: 0 }, uTo: { value: 0 } }
  const g = new PlaneGeometry(460, 236, 46, 40).rotateX(-Math.PI / 2).translate(0, WATER, -106)
  const mesh = new Mesh(g, air.shader({
    transparent: true,
    uniforms: { ...u, uDeep: air.u.uDeep, uLight: air.u.uLight },
    head: `uniform float uWay, uBorder, uFrom, uTo; uniform vec3 uDeep, uLight; varying vec2 vSpot; varying float vCloud;
      float lump(vec2 p) { return sin(p.x * 0.31 + 1.7 * sin(p.y * 0.17)) * sin(p.y * 0.27 + 1.3 * sin(p.x * 0.21 + 0.8)); }`,
    vertex: `vSpot = vec2(position.x, position.z - uWay); vCloud = mix(uFrom, uTo, smoothstep(uBorder + 26.0, uBorder - 30.0, position.z));
      transformed.y += vCloud * (0.75 * lump(vSpot * 0.8 + uTime * 0.05) * smoothstep(3.0, 9.0, abs(position.x)) - 0.55 + 2.2 * smoothstep(18.0, 60.0, abs(position.x)) * (0.4 + 0.6 * lump(vSpot * 0.24)));`,
    paint: `float far = length(vView), t = uTime; vec3 see = normalize(vView) * mat3(viewMatrix);
      vec2 p = vSpot; float calm = 1.0 - smoothstep(12.0, 90.0, far);
      vec2 w = vec2(sin(p.x * 0.55 + p.y * 0.21 + t * 0.8) + 0.6 * sin(p.x * 1.25 - p.y * 0.8 - t * 1.2), cos(p.y * 0.48 - p.x * 0.23 + t * 0.7) + 0.6 * sin(p.y * 1.4 + p.x * 0.6 + t * 1.5));
      w += calm * 0.7 * vec2(sin(p.x * 3.1 + p.y * 1.7 + t * 2.1), cos(p.y * 3.4 - p.x * 1.3 - t * 1.9));
      vec3 n = normalize(vec3(w.x * 0.045, 1.0, w.y * 0.06)), back = reflect(see, n); back.y = abs(back.y);
      float graze = pow(1.0 - max(0.0, dot(-see, n)), 4.0);
      vec3 sea = mix(uDeep, sky(normalize(back)), 0.16 + 0.80 * graze);
      // the light in the sky lies on the water as a broken road
      vec2 side = vec2(uAt.x, -uAt.z); float off = vSpot.x - (-(vSpot.y + uWay)) * side.x / side.y;
      float road = exp(-pow(off / (2.2 + 0.075 * far), 2.0)), spark = smoothstep(0.55, 1.45, w.x * 0.5 + w.y * 0.62 + 0.35);
      sea += uGlow * road * spark * (0.10 + 0.34 * smoothstep(8.0, 60.0, far)) * uShine * 1.5;
      float a = mix(0.62, 0.74, graze);
      if (vCloud > 0.004) {
        float drift = t * 0.35; vec2 q = vSpot * 0.16;
        float puff = 0.5 + 0.5 * lump(vSpot * 0.8 + t * 0.05), fine = 0.0;
        fine = 0.5 * lump(vSpot * 2.3 + drift) + 0.3 * lump(vSpot.yx * 4.9 - drift) + 0.2 * lump(vSpot * 9.7 + drift * 1.4);
        float lit = clamp(0.34 + 0.52 * puff + 0.22 * fine, 0.0, 1.0);
        vec3 cloud = mix(uDeep, uLight, lit); cloud += uGlow * 0.10 * road + 0.05 * fine;
        float thick = smoothstep(0.25, 0.75, vCloud + 0.35 * fine);
        sea = mix(sea, cloud, thick); a = mix(a, 1.0, thick);
      }
      c = vec4(hazy(sea, vView, 0.0) + (grit(gl_FragCoord.xy) - 0.5) / 160.0, max(a, smoothstep(uNear, uFar, far)));`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = -2
  stage.scene.add(mesh)
  return {
    mesh,
    show(way, place, into) {
      u.uWay.value = way % 4000
      const next = PLACES[(place + 1) % PLACES.length].clouds, here = PLACES[place].clouds, before = PLACES[(place + PLACES.length - 1) % PLACES.length].clouds
      const ahead = into < LONG / 2 && way >= LONG
      u.uBorder.value = ahead ? into : into - LONG
      u.uFrom.value = ahead ? before : here
      u.uTo.value = ahead ? here : next
    },
  }
}
