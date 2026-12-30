// What a scene may hold, and the check of every scene that comes from outside.
import { FORMS } from './sceneFrame.js'

export const ANIMATION_NAMES = {
  none: 'Stands still', 'spin-y': 'Turns', 'spin-x': 'Rolls', 'spin-xy': 'Tumbles', float: 'Floats', pulse: 'Pulses', 'orbit-center': 'Circles the middle',
}
const ANIMATIONS = Object.keys(ANIMATION_NAMES)

// Sanitise raw LLM JSON → safe scene spec. Trust boundary. Anything
// out-of-schema gets dropped, anything missing gets sensible defaults.
export function sanitiseScene(raw) {
  if (!raw || typeof raw !== 'object') return null
  const num   = (v, d = 0)        => { const n = typeof v === 'string' && v.trim() ? Number(v) : v; return typeof n === 'number' && isFinite(n) ? n : d }
  const near  = (v)               => v.map(x => Math.min(40, Math.max(-40, x))) // in sight of the camera
  // always #rrggbb — the only form both three.js and <input type="color"> take
  const hex   = (v, d)            => {
    const h = typeof v === 'string' && /^#?([0-9a-f]{3,8})$/i.exec(v)?.[1]
    if (!h) return d
    return '#' + (h.length < 6 ? [...h.slice(0, 3)].map(c => c + c).join('') : h.slice(0, 6))
  }
  const v3    = (v, d = [0, 0, 0]) => (Array.isArray(v) && v.length === 3 ? v.map(x => num(x, 0)) : d)
  const arr   = (v, max)          => (Array.isArray(v) ? v.slice(0, max) : [])
  const lights = arr(raw.lights, 4)
  return {
    background: hex(raw.background, '#06060a'),
    lights: (lights.length ? lights : [{ type: 'ambient', intensity: 0.6 }, { type: 'point', intensity: 2, position: [4, 5, 5] }]).map(l => ({
      type:      ['ambient', 'point', 'directional'].includes(l?.type) ? l.type : 'ambient',
      color:     hex(l?.color, '#ffffff'),
      intensity: Math.max(0, num(l?.intensity, 1)),
      position:  v3(l?.position, [4, 4, 4]),
    })),
    meshes: arr(raw.meshes, 16).map(m => ({
      geometry: Object.hasOwn(FORMS, m?.geometry) ? String(m.geometry) : 'icosahedron', // own names only: every object also has a "toString"
      args:     Array.isArray(m?.args) ? m.args.map(x => Math.min(256, num(x, 1))).slice(0, 6) : undefined,
      position: near(v3(m?.position, [0, 0, 0])),
      rotation: v3(m?.rotation, [0, 0, 0]),
      scale:    v3(typeof m?.scale === 'number' ? [m.scale, m.scale, m.scale] : m?.scale, [1, 1, 1]).map(x => Math.min(20, Math.abs(x)) || 1),
      material: {
        color:             hex(m?.material?.color, '#8b5cf6'),
        emissive:          hex(m?.material?.emissive, '#000000'),
        emissiveIntensity: Math.max(0, num(m?.material?.emissiveIntensity, 0.4)),
        wireframe:         !!m?.material?.wireframe,
        roughness:         Math.min(1, Math.max(0, num(m?.material?.roughness, 0.4))),
        metalness:         Math.min(1, Math.max(0, num(m?.material?.metalness, 0.3))),
      },
      animation: ANIMATIONS.includes(m?.animation) ? m.animation : 'spin-y',
    })),
  }
}
