// A photo studio inside the scene: a dark room with one large softbox off to the
// side and two strip lights, one amber and one fuchsia. It is baked into a
// reflection map, so the metal has something to mirror. No lamp is ever drawn.
import { BackSide, Color, DirectionalLight, Mesh, MeshBasicMaterial, PMREMGenerator, PlaneGeometry, PointLight, Scene, ShaderMaterial, SphereGeometry } from 'three';

const ROOM = { dark: '#1c1c24', light: '#66646c' };

// A panel is bright in the middle and falls off to its edge, like cloth over a lamp.
const panel = (w, h, power, tint, [x, y, z]) => {
  const glow = new ShaderMaterial({
    uniforms: { uTint: { value: new Color(tint).multiplyScalar(power) } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uTint; varying vec2 vAt; void main() { vec2 e = smoothstep(1.0, 0.72, abs(vAt)); gl_FragColor = vec4(uTint * e.x * e.y * (1.0 - 0.45 * dot(vAt, vAt)), 1.0); }',
  });
  const m = new Mesh(new PlaneGeometry(w, h), glow);
  m.position.set(x, y, z);
  m.lookAt(0, 0, 0);
  return m;
};

export function bakeStudio(renderer, theme) {
  const studio = new Scene();
  studio.add(
    new Mesh(new SphereGeometry(60, 24, 16), new MeshBasicMaterial({ color: ROOM[theme], side: BackSide })),
    panel(36, 22, theme === 'light' ? 6 : 5.4, '#fff4e6', [-17, 24, -20]), // key softbox, off-axis
    panel(3.2, 38, 11, '#ffb24a', [31, 9, 6]),
    panel(3.2, 38, 10, '#e65ad8', [-31, 6, 9]),
    panel(50, 18, 2.2, '#e4e2ff', [4, 13, 34]), // weak fills, so that the sides are not black
    panel(26, 26, 1.1, '#ffe9d8', [40, 16, -14]),
    panel(26, 26, 1.1, '#ecdcff', [-40, 12, -10]),
  );
  const maker = new PMREMGenerator(renderer);
  const map = maker.fromScene(studio, 0.012, 0.1, 100);
  maker.dispose();
  studio.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return map;
}

/** One lamp in the place of the softbox, for the shadows. And the light of the chip itself. */
export function lamps(size) {
  const key = new DirectionalLight('#fff1e0', 1.5);
  key.position.set(-190, 460, -180);
  key.castShadow = size > 0;
  key.shadow.mapSize.set(size, size);
  Object.assign(key.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 60, far: 900 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.5;
  key.shadow.radius = 5;
  const glow = new PointLight('#ff6a55', 0, 0, 1);
  return { key, glow };
}
