// Scenes to open with, built by hand in the same few shapes the model may use
// (see RULES in services/scene3d.js on the server). Each has its picture in
// public/samples/3d and the words that ask the model for one of its own.

import { Euler, Matrix4 } from 'three'

const put = (geometry, args, position, color, more = {}) => {
  const { rotation, scale, animation = 'none', glow = 0, glowColor = color, rough = 0.45, metal = 0.1 } = more
  return {
    geometry, args, position, rotation, scale, animation,
    material: { color, emissive: glow ? glowColor : '#000000', emissiveIntensity: glow, roughness: rough, metalness: metal },
  }
}
// Leans out by `tilt`, then turns to face `a`: the leaves of a flower.
const lean = (tilt, a) => {
  const e = new Euler().setFromRotationMatrix(new Matrix4().makeRotationFromEuler(new Euler(tilt, a, 0, 'YXZ')))
  return [e.x, e.y, e.z]
}
const ring = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2, i))

const temple = {
  background: '#0a1030',
  lights: [
    { type: 'ambient', color: '#7f93ff', intensity: 0.5 },
    { type: 'directional', color: '#ffe0b0', intensity: 1.5, position: [4, 6, 5] },
    { type: 'point', color: '#ffae4d', intensity: 2.6, position: [0, -0.2, 0] },
    { type: 'point', color: '#3dffb0', intensity: 1.6, position: [-3, 4, -4] },
  ],
  meshes: [
    put('cylinder', [3.1, 2.5, 0.5, 9], [0, -1.95, 0], '#3b5f5a', { rough: 0.9 }),
    put('box', [3.3, 0.22, 2.7], [0, -1.6, 0], '#e8dcc6'),
    put('box', [2.9, 0.22, 2.3], [0, -1.38, 0], '#f3e9d6'),
    ...[-1.15, 0, 1.15].flatMap((x) => [0.8, -0.8].map((z) => put('cylinder', [0.17, 0.2, 1.7, 20], [x, -0.42, z], '#fdf6e8'))),
    put('box', [2.9, 0.24, 2.3], [0, 0.55, 0], '#f3e9d6'),
    put('cone', [2.05, 0.9, 4], [0, 1.12, 0], '#c8553d', { rotation: [0, Math.PI / 4, 0], scale: [1, 1, 0.8], rough: 0.7 }),
    put('icosahedron', [0.36, 0], [0, -0.55, 0], '#ffd27a', { glow: 2, glowColor: '#ff9d2e', animation: 'spin-xy' }),
    put('torus', [2.95, 0.05, 8, 90, 2.7], [0, -0.35, -2.2], '#0c5c43', { rotation: [0.1, 0, 0.22], glow: 1, glowColor: '#22f0a0' }),
    put('torus', [3.2, 0.09, 8, 90, 2.2], [0, -0.35, -2.5], '#0b4a63', { rotation: [0.14, 0, 0.5], glow: 0.9, glowColor: '#23b8f5' }),
    put('torus', [3.5, 0.05, 8, 90, 2.4], [0, -0.35, -2.8], '#3b1f7a', { rotation: [0.18, 0, 0.4], glow: 1, glowColor: '#9a4dff' }),
  ],
}

const robot = {
  background: '#13233a',
  lights: [
    { type: 'ambient', color: '#bcd4ff', intensity: 0.6 },
    { type: 'directional', color: '#fff1d6', intensity: 1.7, position: [3, 5, 6] },
    { type: 'point', color: '#ff6f91', intensity: 1.6, position: [-4, 1, 2] },
  ],
  meshes: [
    put('cylinder', [1.9, 2.1, 0.16, 48], [0, -2.15, 0], '#1d3a5f', { rough: 0.6 }),
    put('capsule', [0.72, 0.62, 8, 28], [0, -0.55, 0], '#f7b733', { rough: 0.32, metal: 0.25 }),
    put('box', [1.75, 1.15, 1.15], [0, 1.02, 0], '#f7f4ec', { rough: 0.3, metal: 0.15, animation: 'float' }),
    put('box', [1.4, 0.74, 0.1], [0, 1.02, 0.6], '#10192b', { rough: 0.15, metal: 0.5, animation: 'none' }),
    put('sphere', [0.14, 24, 24], [-0.34, 1.1, 0.67], '#7df9ff', { glow: 2.4, animation: 'pulse' }),
    put('sphere', [0.14, 24, 24], [0.34, 1.1, 0.67], '#7df9ff', { glow: 2.4, animation: 'pulse' }),
    put('torus', [0.2, 0.03, 12, 32, Math.PI], [0, 0.92, 0.67], '#7df9ff', { rotation: [0, 0, Math.PI], glow: 2 }),
    put('cylinder', [0.035, 0.035, 0.5, 12], [0, 1.82, 0], '#9fb3c8', { metal: 0.8 }),
    put('sphere', [0.13, 24, 24], [0, 2.12, 0], '#ff5d73', { glow: 2.4, animation: 'pulse' }),
    put('capsule', [0.15, 0.7, 6, 16], [-0.98, -0.62, 0.05], '#f7f4ec', { rotation: [0, 0, -0.35] }),
    put('capsule', [0.15, 0.75, 6, 16], [1.13, 0.1, 0.1], '#f7f4ec', { rotation: [0, 0, -0.6] }),
    put('sphere', [0.23, 24, 24], [1.48, 0.66, 0.12], '#f7b733', { rough: 0.3, animation: 'float' }),
    put('capsule', [0.19, 0.4, 6, 16], [-0.34, -1.68, 0], '#9fb3c8', { metal: 0.6 }),
    put('capsule', [0.19, 0.4, 6, 16], [0.34, -1.68, 0], '#9fb3c8', { metal: 0.6 }),
    put('torus', [0.27, 0.06, 14, 40], [0, -0.45, 0.72], '#ff5d73', { glow: 1.2, animation: 'pulse' }),
  ],
}

const lotus = {
  background: '#1b0f2b',
  lights: [
    { type: 'ambient', color: '#ffd9f3', intensity: 0.45 },
    { type: 'directional', color: '#ffe7ef', intensity: 1.3, position: [2, 6, 4] },
    { type: 'point', color: '#ffb347', intensity: 2.6, position: [0, 0.4, 0] },
    { type: 'point', color: '#7b5cff', intensity: 1.8, position: [-4, 1, -3] },
  ],
  meshes: [
    put('sphere', [0.42, 32, 32], [0, 0.1, 0], '#ffe08a', { glow: 2.4, glowColor: '#ffac33', animation: 'pulse' }),
    ...ring(5, (a) => put('octahedron', [1, 0], [Math.sin(a) * 0.62, 0.32, Math.cos(a) * 0.62], '#ff8fc7', { rotation: lean(0.5, a), scale: [0.44, 1.1, 0.12], rough: 0.12, metal: 0.35, glow: 0.35, glowColor: '#ff2d87' })),
    ...ring(8, (a) => put('octahedron', [1, 0], [Math.sin(a + 0.4) * 1.45, -0.35, Math.cos(a + 0.4) * 1.45], '#d65bff', { rotation: lean(1.08, a + 0.4), scale: [0.58, 1.35, 0.12], rough: 0.12, metal: 0.35, glow: 0.3, glowColor: '#7a1fff' })),
    put('cylinder', [3.4, 3.4, 0.06, 72], [0, -1.15, 0], '#17304f', { rough: 0.08, metal: 0.85 }),
    put('torus', [2.7, 0.018, 8, 120], [0, -1.08, 0], '#8fd3ff', { rotation: [Math.PI / 2, 0, 0], glow: 0.9, glowColor: '#3da9ff', animation: 'pulse' }),
  ],
}

const lighthouse = {
  background: '#101a3a',
  lights: [
    { type: 'ambient', color: '#9db4ff', intensity: 0.5 },
    { type: 'directional', color: '#c9d8ff', intensity: 1.4, position: [-4, 6, 5] },
    { type: 'point', color: '#ffb84d', intensity: 2.4, position: [0.2, 2, 1.2] },
  ],
  meshes: [
    put('cylinder', [3.3, 3.3, 0.12, 72], [0, -2.02, 0], '#1c4f74', { rough: 0.12, metal: 0.7 }),
    put('dodecahedron', [1.25, 0], [-0.1, -1.95, 0], '#6d5f6b', { scale: [1.5, 0.75, 1.25], rough: 0.95 }),
    put('cylinder', [0.62, 0.72, 0.75, 40], [0, -0.75, 0], '#f7f1e6'),
    put('cylinder', [0.52, 0.62, 0.75, 40], [0, 0, 0], '#e2483d'),
    put('cylinder', [0.43, 0.52, 0.75, 40], [0, 0.75, 0], '#f7f1e6'),
    put('cylinder', [0.36, 0.43, 0.45, 40], [0, 1.35, 0], '#e2483d'),
    put('cylinder', [0.6, 0.5, 0.1, 40], [0, 1.6, 0], '#2b2f45', { metal: 0.5 }),
    put('sphere', [0.26, 28, 28], [0, 1.9, 0], '#fff0c2', { glow: 2.8, glowColor: '#ffb52e', animation: 'pulse' }),
    put('cone', [0.52, 0.5, 32], [0, 2.4, 0], '#e2483d'),
    put('box', [0.85, 0.55, 0.7], [1.15, -1.1, 0.35], '#f7f1e6'),
    put('cone', [0.72, 0.45, 4], [1.15, -0.62, 0.35], '#3a4a78', { rotation: [0, Math.PI / 4, 0] }),
    put('box', [0.16, 0.2, 0.05], [1.15, -1.08, 0.71], '#ffd27a', { glow: 2.4, glowColor: '#ff9d2e' }),
    put('sphere', [0.62, 36, 36], [-2.6, 1.7, -2.6], '#f4f1ff', { glow: 0.9, glowColor: '#cfd4ff' }),
    put('torus', [2.05, 0.02, 8, 90], [0, -1.94, 0], '#bfe6ff', { rotation: [Math.PI / 2, 0, 0], glow: 0.9, animation: 'pulse' }),
    put('torus', [2.7, 0.015, 8, 90], [0, -1.94, 0], '#bfe6ff', { rotation: [Math.PI / 2, 0, 0], glow: 0.6, animation: 'pulse' }),
  ],
}

const tower = (x, z, w, h, color) => put('box', [w, h, w], [x, -1.7 + h / 2, z], color, { rough: 0.3, metal: 0.35, glow: 0.35 })
const strip = (x, y, z, size, color) => put('box', size, [x, y, z], '#1a1030', { glow: 1.5, glowColor: color })
const city = {
  background: '#120a2b',
  lights: [
    { type: 'ambient', color: '#b1a4ff', intensity: 0.9 },
    { type: 'directional', color: '#c9b8ff', intensity: 1.6, position: [-3, 6, 5] },
    { type: 'point', color: '#ff2fa0', intensity: 2.4, position: [2.6, 0.4, 3] },
    { type: 'point', color: '#1fe5ff', intensity: 2.4, position: [-3, 0, 2.4] },
  ],
  meshes: [
    put('cylinder', [2.9, 2.6, 0.3, 6], [0, -1.86, 0], '#2a1f63', { rough: 0.2, metal: 0.6 }),
    tower(-1.55, 0.35, 0.72, 1.5, '#5a49c9'), tower(-0.75, -0.9, 0.8, 2.7, '#3d55c4'), tower(0.25, -1.1, 0.85, 3.5, '#6a3fc0'),
    tower(1.25, -0.5, 0.75, 2.3, '#3d55c4'), tower(1.5, 0.75, 0.68, 1.3, '#6a3fc0'), tower(-0.25, 0.9, 0.7, 0.9, '#5a49c9'),
    strip(-0.75, 0.62, -0.9, [0.84, 0.06, 0.84], '#1fe5ff'),
    strip(0.25, 0.1, -0.66, [0.09, 2.5, 0.05], '#ff2fa0'),
    strip(1.25, -0.45, -0.11, [0.42, 0.42, 0.05], '#ffd23f'),
    strip(-1.55, -0.42, 0.35, [0.76, 0.06, 0.76], '#ff2fa0'),
    strip(1.5, -0.62, 0.75, [0.72, 0.06, 0.72], '#1fe5ff'),
    put('torus', [0.36, 0.05, 12, 48], [-0.25, -0.3, 0.9], '#33240a', { glow: 1.5, glowColor: '#ffb800', animation: 'spin-y' }),
    put('cone', [0.09, 0.8, 8], [0.25, 2.2, -1.1], '#1a1030', { glow: 1.4, glowColor: '#ff2fa0' }),
    put('octahedron', [0.13, 0], [2.2, 1.1, 1.1], '#7df9ff', { glow: 2.4, animation: 'orbit-center' }),
    put('octahedron', [0.1, 0], [-1.7, 1.7, 0.9], '#ff8ad1', { glow: 2.4, animation: 'orbit-center' }),
  ],
}

const GLASS = ['#ff5d73', '#ffb52e', '#2ec4b6', '#3f8cff', '#a05cff', '#ff7ac6', '#7bd389', '#ff8c42']
const octopus = {
  background: '#06202e',
  lights: [
    { type: 'ambient', color: '#aee9ff', intensity: 0.5 },
    { type: 'directional', color: '#ffffff', intensity: 1.6, position: [3, 6, 5] },
    { type: 'point', color: '#ff7ac6', intensity: 2, position: [-3, 2, 3] },
    { type: 'point', color: '#2effc4', intensity: 1.8, position: [3, -2, -2] },
  ],
  meshes: [
    put('sphere', [1.05, 12, 9], [0, 0.95, 0], '#a05cff', { scale: [1, 1.18, 1], rough: 0.08, metal: 0.3, glow: 0.35, glowColor: '#4a14c9' }),
    ...ring(8, (a, i) => put('torus', [0.85, 0.2 - (i % 2) * 0.03, 10, 28, 3.5], [Math.cos(a + 0.39) * 1.42, -0.95, -Math.sin(a + 0.39) * 1.42], GLASS[i], { rotation: [0, a + 0.39, -0.15], rough: 0.08, metal: 0.3, glow: 0.3, glowColor: GLASS[i] })),
    put('sphere', [0.24, 24, 24], [-0.4, 0.85, 0.92], '#ffffff', { rough: 0.2 }),
    put('sphere', [0.24, 24, 24], [0.4, 0.85, 0.92], '#ffffff', { rough: 0.2 }),
    put('sphere', [0.12, 20, 20], [-0.38, 0.85, 1.12], '#0b1020', { rough: 0.05 }),
    put('sphere', [0.12, 20, 20], [0.42, 0.85, 1.12], '#0b1020', { rough: 0.05 }),
    put('torus', [0.2, 0.035, 10, 24, Math.PI], [0, 0.5, 1.02], '#0b1020', { rotation: [0.25, 0, Math.PI] }),
  ],
}

export const EXAMPLES = [
  { id: 'temple', name: 'Temple', say: 'a small temple under aurora lights', scene: temple },
  { id: 'robot', name: 'Robot', say: 'a friendly robot waving hello', scene: robot },
  { id: 'lotus', name: 'Lotus', say: 'a crystal lotus flower with a glowing core', scene: lotus },
  { id: 'lighthouse', name: 'Lighthouse', say: 'a lighthouse on a rock by moonlight', scene: lighthouse },
  { id: 'city', name: 'Neon city', say: 'a neon city at night', scene: city },
  { id: 'octopus', name: 'Octopus', say: 'an octopus made of stained glass', scene: octopus },
]
