// Draws the simulated cluster. Plain three.js, loaded on demand by LabCluster.
import { Color, Mesh, PCFSoftShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { createWorld, STEP } from './sim';
import { KINDS, buildGeometry } from './shapes';
import { precompile } from '../precompile';
import { ACCENTS, addLights, applyStudio, makeMaterials, paint, studioEnvironment } from './look';

const CAMERA_Z = 18;
const pause = (ms = 0) => new Promise((r) => { setTimeout(r, ms); });

// host: the box the canvas fills. stage: the box the cluster lives in (smaller,
// so a hard kick can overshoot without being cut off).
export async function createScene({ host, stage, theme, small, onLost, onAccent, signal }) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  renderer.debug.checkShaderErrors = false; // asking for the log would force a blocking link
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  await pause();
  const env = studioEnvironment(renderer);
  scene.environment = env.texture;
  const camera = new PerspectiveCamera(30, 1, 4, 40);
  camera.position.z = CAMERA_Z;
  const lights = addLights(scene, small ? 1024 : 1536);
  await pause();

  // Shapes are built one per task, so no single one holds up the page.
  const geometries = [];
  for (const kind of KINDS) {
    if (signal.aborted) break;
    geometries.push(buildGeometry(kind));
    await pause();
  }

  const total = small ? 11 : 17;
  const pieces = Array.from({ length: total }, (_, i) => {
    const kind = i % 6, round = Math.floor(i / 6);
    return { kind, role: (kind + round) % 3, finish: (kind + round * 2 + (kind > 2 ? 1 : 0)) % 3, scale: [1.02, 0.88, 0.95][(i * 2 + round) % 3] };
  });
  const world = createWorld(pieces.map((p) => ({ spheres: KINDS[p.kind].spheres, scale: p.scale })), { cameraZ: CAMERA_Z });

  const actors = signal.aborted ? [] : pieces.map((p) => {
    const mats = makeMaterials(p.finish);
    const mesh = new Mesh(geometries[p.kind], mats);
    mesh.scale.setScalar(p.scale);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return { ...p, mesh, mats, accent: ACCENTS[0], to: { main: new Color(), trim: new Color(), glow: new Color() } };
  });
  const allMats = actors.flatMap((a) => a.mats);
  await pause();
  const rimTo = new Color(ACCENTS[0]);

  let accent = 0;
  let focus = null; // { kind, hue } while a category chip is active
  let raf = 0, last = 0, acc = 0, visible = false, dead = false, lost = false, colouring = 1;
  let ratio = 1, slow = 0, seen = 0;
  const view = { w: 1, h: 1, perPx: 0.01, cx: 0, cy: 0 };

  const roleOf = (a, i) => (focus ? (a.kind === focus.kind ? 0 : 1 + (i % 2)) : a.role);
  const repaint = (i, hue) => {
    const a = actors[i];
    if (hue) a.accent = hue;
    paint(a.to, roleOf(a, i), a.finish, a.accent, theme);
    colouring = 1;
  };
  world.onWave = (i, hue) => repaint(i, hue);

  function snapColours() {
    actors.forEach((a, i) => { repaint(i); a.mats[0].color.copy(a.to.main); a.mats[0].emissive.copy(a.to.glow); a.mats[1].color.copy(a.to.trim); });
    lights.rim.color.copy(rimTo);
  }

  function resize() {
    const s = stage.getBoundingClientRect(), h = host.getBoundingClientRect();
    if (!s.width || !h.width) return;
    // the camera looks at the middle of the stage, not of the (larger) canvas
    const cx = s.left + s.width / 2 - h.left, cy = s.top + (s.height - 40) / 2 - h.top; // 40: the button's row
    const fw = 2 * Math.max(cx, h.width - cx), fh = 2 * Math.max(cy, h.height - cy);
    const need = small ? { w: 5.3, h: 5.1 } : { w: 6.7, h: 6.1 }; // room the cluster wants, in units
    view.perPx = Math.max(need.w / s.width, need.h / (s.height - 40));
    Object.assign(view, { w: h.width, h: h.height, cx, cy });
    camera.fov = (Math.atan((fh * view.perPx) / 2 / CAMERA_Z) * 360) / Math.PI;
    camera.aspect = fw / fh;
    camera.setViewOffset(fw, fh, fw / 2 - cx, fh / 2 - cy, h.width, h.height);
    world.half.x = (s.width * view.perPx) / 2;
    world.half.y = ((s.height - 40) * view.perPx) / 2 + 0.1;
    renderer.setPixelRatio(ratio);
    renderer.setSize(h.width, h.height, false);
    start();
  }

  function draw(lead = 0) {
    for (let i = 0; i < actors.length; i++) {
      const b = world.bodies[i], m = actors[i].mesh;
      m.position.set(b.x + b.vx * lead, b.y + b.vy * lead, b.z + b.vz * lead);
      m.quaternion.set(b.qx, b.qy, b.qz, b.qw);
    }
    renderer.render(scene, camera);
  }

  function colourStep(dt) {
    if (!colouring) return;
    const k = 1 - Math.exp(-11 * dt);
    colouring = Math.max(0, colouring - dt);
    for (const { mats: [main, trim], to } of actors) {
      main.color.lerp(to.main, k); main.emissive.lerp(to.glow, k); trim.color.lerp(to.trim, k);
    }
    lights.rim.color.lerp(rimTo, k);
  }

  // If frames stay slow, draw fewer pixels, then drop the shadow pass.
  function watchSpeed(ms) {
    if (++seen < 20 || ms > 120) return;
    slow = ms > 21 ? slow + 1 : Math.max(0, slow - 1);
    if (slow < 40) return;
    slow = 0;
    if (ratio > 1) { ratio = Math.max(1, ratio * 0.8); resize(); } else lights.key.castShadow = false;
  }

  function frame(now) {
    raf = 0;
    const ms = now - last;
    if (ms < 5) { raf = requestAnimationFrame(frame); return; } // 240 Hz screens: every other frame is plenty
    const dt = Math.min(0.05, ms / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) { world.step(); acc -= STEP; }
    colourStep(dt);
    draw(acc);
    watchSpeed(ms);
    if (world.asleep && !colouring) return; // nothing moves: stop drawing altogether
    raf = requestAnimationFrame(frame);
  }
  function start() {
    if (raf || dead || !visible || document.hidden) return;
    last = performance.now();
    seen = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  // viewport px -> world units on the plane through the middle of the cluster
  function toWorld(clientX, clientY) {
    const h = host.getBoundingClientRect();
    return [(clientX - h.left - view.cx) * view.perPx, -(clientY - h.top - view.cy) * view.perPx];
  }

  const onVisibility = () => (document.hidden ? stop() : start());
  const onContextLost = (e) => { e.preventDefault(); lost = true; stop(); onLost(); };
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', onContextLost);

  const api = {
    world,
    canvas,
    setVisible(v) { visible = v; if (v) start(); else stop(); },
    setTheme(t) {
      theme = t;
      applyStudio(theme, lights, allMats);
      snapColours();
      if (visible && !dead) { draw(); start(); }
    },
    // A category chip: its shape takes the category colour and comes forward.
    setFocus(next) {
      focus = next;
      const hue = next?.hue || ACCENTS[accent];
      rimTo.set(hue); onAccent(hue);
      actors.forEach((a, i) => {
        repaint(i, hue);
        const b = world.bodies[i], mine = next && a.kind === next.kind;
        if (!mine) return;
        b.pull = 3; b.vz += 5; b.wx += b.sx * 9; b.wy += b.sy * 9;
      });
      world.wake(); start();
    },
    move(x, y) { const p = toWorld(x, y); world.movePointer(...p); start(); return !!world.pick(...p); },
    leave() { world.leave(); },
    kick(x, y) {
      accent = (accent + 1) % ACCENTS.length;
      const hue = ACCENTS[accent];
      rimTo.set(hue); onAccent(hue);
      world.kick(...(x == null ? [0.5 - Math.random(), 0.5 - Math.random()] : toWorld(x, y)), hue, small ? 0.8 : 1);
      start();
    },
    resize,
    dispose() {
      dead = true;
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      geometries.forEach((g) => g.dispose());
      allMats.forEach((m) => m.dispose());
      lights.key.shadow.map?.dispose();
      env.dispose();
      renderer.dispose();
      if (!lost) renderer.forceContextLoss(); // hand the context back now, not at the next GC
      canvas.remove();
    },
  };
  if (!signal.aborted) {
    applyStudio(theme, lights, allMats);
    await precompile(renderer, scene, camera, () => signal.aborted);
  }
  if (signal.aborted) { api.dispose(); return null; }

  ratio = Math.min(window.devicePixelRatio || 1, 2);
  host.appendChild(canvas);
  api.setTheme(theme);
  resize();
  return api;
}
