// Light and materials for the cluster: a small photo studio (softboxes baked
// into an environment map), one shadow-casting key light, and three finishes.
import {
  BackSide, BoxGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, PMREMGenerator, Scene,
} from 'three';

// Brand gradient first, then the category hues. Each kick moves one on.
export const ACCENTS = ['#f79a0c', '#f01f45', '#cf2be6', '#6d3bff', '#00a8cc', '#0fb67c'];

const NEUTRALS = {
  dark: { bone: '#e9e4db', ink: '#22222d', trimBone: '#f3efe8', trimInk: '#14141b' },
  light: { bone: '#fbf8f2', ink: '#23212b', trimBone: '#ffffff', trimInk: '#1a1820' },
};
const STUDIO = {
  dark: { env: 0.62, key: 2.0, sky: 0.1, rim: 2.6 },
  light: { env: 0.72, key: 1.9, sky: 0.5, rim: 0.9 },
};

// Long strips give the glossy pieces their crisp, straight highlights.
export function studioEnvironment(renderer) {
  const room = new Scene(), box = new BoxGeometry(1, 1, 1), made = [];
  const panel = (level, [x, y, z], [sx, sy, sz]) => {
    const m = new MeshBasicMaterial({ color: new Color(level, level, level) });
    const mesh = new Mesh(box, m);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.lookAt(0, 0, 0);
    room.add(mesh); made.push(m);
  };
  const shell = new MeshBasicMaterial({ color: new Color(0.09, 0.09, 0.11), side: BackSide });
  const walls = new Mesh(box, shell); walls.scale.setScalar(30); room.add(walls); made.push(shell);
  panel(60, [-6, 6, 9], [0.55, 9, 0.2]);
  panel(36, [8, 2, 8], [0.35, 10, 0.2]);
  panel(2.2, [0, 12, 0], [9, 9, 0.2]);
  panel(0.8, [0, -11, 3], [12, 5, 0.2]);
  panel(6, [9, 1, -8], [2, 9, 0.2]);
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.004);
  pmrem.dispose(); box.dispose(); made.forEach((m) => m.dispose());
  return target;
}

export function addLights(scene, shadowSize) {
  const key = new DirectionalLight('#fff6ea', 2.2);
  key.position.set(-4.5, 7, 9);
  key.castShadow = shadowSize > 0;
  key.shadow.mapSize.set(shadowSize || 1, shadowSize || 1);
  Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 2, far: 24 });
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.035; key.shadow.radius = 5;
  const rim = new DirectionalLight('#ffffff', 1.5); // takes the accent colour, from behind
  rim.position.set(6, -3, -5);
  const sky = new HemisphereLight('#ffffff', '#40384a', 0.3);
  scene.add(key, rim, sky);
  return { key, rim, sky };
}

// finish: 0 gloss, 1 satin, 2 jelly (glows a little from inside, lighter tint)
export function makeMaterials(finish) {
  const main = finish === 1
    ? new MeshPhysicalMaterial({ roughness: 0.7, clearcoat: 0.12, clearcoatRoughness: 0.5 })
    : new MeshPhysicalMaterial({ roughness: finish === 2 ? 0.5 : 0.36, clearcoat: finish === 2 ? 0.4 : 1, clearcoatRoughness: finish === 2 ? 0.35 : 0 });
  const trim = new MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.05 });
  return [main, trim];
}

// role: 0 accent, 1 bone, 2 ink. Writes the target colours for one piece.
export function paint(out, role, finish, accent, theme) {
  const n = NEUTRALS[theme] || NEUTRALS.dark;
  out.main.set(role === 0 ? accent : role === 1 ? n.bone : n.ink);
  out.trim.set(role === 1 ? n.trimInk : n.trimBone);
  if (role === 0 && finish === 2) out.main.lerp(WHITE, 0.07);
  out.glow.copy(out.main).multiplyScalar(role === 0 ? (finish === 2 ? 0.1 : 0.03) : 0);
}
const WHITE = new Color('#ffffff');

export function applyStudio(theme, { key, rim, sky }, mats) {
  const s = STUDIO[theme] || STUDIO.dark;
  key.intensity = s.key; rim.intensity = s.rim; sky.intensity = s.sky;
  mats.forEach((m) => { m.envMapIntensity = s.env; });
}
