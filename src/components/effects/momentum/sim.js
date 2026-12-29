// A small rigid-body world for the lab cluster. No engine, no allocations per step.
//
// Each body is a rigid bundle of spheres, so shapes can hook into each other.
// Fixed 120 Hz step: forces -> contacts -> impulses (with friction, so knocks
// turn into spin) -> integrate -> ease overlaps apart. When nothing has
// happened for a while the idle drift fades out and the whole world sleeps.

export const STEP = 1 / 120;

const ITERATIONS = 5;
const FRICTION = 0.32;
const BOUNCE = 0.24;
const SLOP = 0.012;
const MAX_V = 15;
const MAX_W = 11;
const POINTER_R = 0.58;
const POINTER_FORCE = 0.34; // most it can push per step: it parts the cluster instead of carrying it
const WAVE_SPEED = 26; // units/s a kick travels through the cluster
const AWAKE_FOR = 14; // seconds of idle drift after the last touch
const FADE = 4;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function mulberry(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// defs: [{ spheres: [[x, y, z, r], …], scale }]
export function createWorld(defs, { seed = 11, cameraZ = 18 } = {}) {
  const rnd = mulberry(seed);
  const half = { x: 4, y: 3.4, z: 2.2 };
  const flat = { x: 1, y: 1, z: 1.7 }; // pull per axis; stronger z keeps the cluster wide

  const bodies = defs.map(({ spheres, scale }, i) => {
    const local = new Float64Array(spheres.length * 4);
    let bound = 0;
    spheres.forEach(([x, y, z, r], k) => {
      local.set([x * scale, y * scale, z * scale, r * scale], k * 4);
      bound = Math.max(bound, (Math.hypot(x, y, z) + r) * scale);
    });
    const mass = scale ** 3;
    const a = i * 2.39996;
    return {
      i, local, world: new Float64Array(spheres.length * 3), n: spheres.length, bound,
      im: 1 / mass, ii: 1 / (0.5 * mass * (bound * 0.78) ** 2),
      // start spread out, so the first thing you see is the cluster gathering
      x: Math.cos(a) * (2.4 + rnd() * 2.6), y: Math.sin(a) * (2 + rnd() * 2), z: (rnd() - 0.5) * 3.4,
      vx: 0, vy: 0, vz: 0,
      qx: rnd() - 0.5, qy: rnd() - 0.5, qz: rnd() - 0.5, qw: rnd() - 0.5,
      wx: (rnd() - 0.5) * 5, wy: (rnd() - 0.5) * 5, wz: (rnd() - 0.5) * 5,
      sx: rnd() - 0.5, sy: rnd() - 0.5, sz: rnd() - 0.5, ph: rnd() * 9, // own idle drift
      pull: 1, // raised for a moment when a category calls this shape forward
    };
  });
  bodies.forEach(syncSpheres);

  const pointer = { active: false, x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, r: 0, still: 0 };
  const waves = [];
  const pool = [];
  let count = 0;
  let idle = 0;
  let quiet = 0;
  let time = 0;
  const world = { bodies, half, pointer, asleep: false, onWave: null, step, wake, kick, movePointer, leave, pick };

  function syncSpheres(b) {
    const l = Math.hypot(b.qx, b.qy, b.qz, b.qw) || 1;
    const x = (b.qx /= l), y = (b.qy /= l), z = (b.qz /= l), w = (b.qw /= l);
    for (let k = 0; k < b.n; k++) {
      const px = b.local[k * 4], py = b.local[k * 4 + 1], pz = b.local[k * 4 + 2];
      const tx = 2 * (y * pz - z * py), ty = 2 * (z * px - x * pz), tz = 2 * (x * py - y * px);
      b.world[k * 3] = b.x + px + w * tx + y * tz - z * ty;
      b.world[k * 3 + 1] = b.y + py + w * ty + z * tx - x * tz;
      b.world[k * 3 + 2] = b.z + pz + w * tz + x * ty - y * tx;
    }
  }

  // impulse j at offset r from the body's centre
  function push(b, jx, jy, jz, rx, ry, rz) {
    b.vx += jx * b.im; b.vy += jy * b.im; b.vz += jz * b.im;
    b.wx += (ry * jz - rz * jy) * b.ii;
    b.wy += (rz * jx - rx * jz) * b.ii;
    b.wz += (rx * jy - ry * jx) * b.ii;
  }

  function contact(a, b, nx, ny, nz, pen, px, py, pz) {
    const c = pool[count] || (pool[count] = {});
    count++;
    c.a = a; c.b = b; c.nx = nx; c.ny = ny; c.nz = nz; c.pen = pen; c.jn = 0;
    c.ax = px - a.x; c.ay = py - a.y; c.az = pz - a.z;
    let k = a.im + a.ii * crossSq(c.ax, c.ay, c.az, nx, ny, nz);
    if (b) {
      c.bx = px - b.x; c.by = py - b.y; c.bz = pz - b.z;
      k += b.im + b.ii * crossSq(c.bx, c.by, c.bz, nx, ny, nz);
    }
    c.k = 1 / k;
    relVel(c);
    const vn = rv.x * nx + rv.y * ny + rv.z * nz;
    c.target = vn < -0.9 ? -BOUNCE * vn : 0;
  }

  const crossSq = (x, y, z, nx, ny, nz) =>
    (y * nz - z * ny) ** 2 + (z * nx - x * nz) ** 2 + (x * ny - y * nx) ** 2;

  const rv = { x: 0, y: 0, z: 0 };
  function relVel(c) {
    const { a, b } = c;
    rv.x = a.vx + a.wy * c.az - a.wz * c.ay;
    rv.y = a.vy + a.wz * c.ax - a.wx * c.az;
    rv.z = a.vz + a.wx * c.ay - a.wy * c.ax;
    if (b) {
      rv.x -= b.vx + b.wy * c.bz - b.wz * c.by;
      rv.y -= b.vy + b.wz * c.bx - b.wx * c.bz;
      rv.z -= b.vz + b.wx * c.by - b.wy * c.bx;
    } else {
      rv.x -= pointer.vx;
      rv.y -= pointer.vy;
    }
  }

  function collide(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, R = a.bound + b.bound;
    if (dx * dx + dy * dy + dz * dz > R * R) return;
    for (let i = 0; i < a.n; i++) {
      const ax = a.world[i * 3], ay = a.world[i * 3 + 1], az = a.world[i * 3 + 2], ar = a.local[i * 4 + 3];
      for (let j = 0; j < b.n; j++) {
        const x = ax - b.world[j * 3], y = ay - b.world[j * 3 + 1], z = az - b.world[j * 3 + 2];
        const r = ar + b.local[j * 4 + 3], d2 = x * x + y * y + z * z;
        if (d2 >= r * r || d2 < 1e-9) continue;
        const d = Math.sqrt(d2), nx = x / d, ny = y / d, nz = z / d, s = ar - (r - d) / 2;
        contact(a, b, nx, ny, nz, r - d, ax - nx * s, ay - ny * s, az - nz * s);
      }
    }
  }

  // The pointer is a solid rod along the line of sight: what it covers on
  // screen is what it touches, whatever the depth.
  function collidePointer(b) {
    const lx = pointer.x, ly = pointer.y, l = Math.hypot(lx, ly, cameraZ);
    const dx = lx / l, dy = ly / l, dz = -cameraZ / l;
    for (let i = 0; i < b.n; i++) {
      const cx = b.world[i * 3], cy = b.world[i * 3 + 1], cz = b.world[i * 3 + 2] - cameraZ;
      const t = cx * dx + cy * dy + cz * dz;
      const x = cx - dx * t, y = cy - dy * t, z = cz - dz * t;
      const br = b.local[i * 4 + 3], r = br + pointer.r, d = Math.hypot(x, y, z);
      if (d >= r || d < 1e-5) continue;
      const nx = x / d, ny = y / d, nz = z / d;
      contact(b, null, nx, ny, nz, r - d, cx - nx * br, cy - ny * br, cz + cameraZ - nz * br);
    }
  }

  function solve() {
    for (let it = 0; it < ITERATIONS; it++) {
      for (let i = 0; i < count; i++) {
        const c = pool[i], { a, b, nx, ny, nz } = c;
        relVel(c);
        const vn = rv.x * nx + rv.y * ny + rv.z * nz;
        const before = c.jn;
        c.jn = Math.max(0, before + (c.target - vn) * c.k);
        if (!b) c.jn = Math.min(c.jn, POINTER_FORCE);
        const j = c.jn - before;
        // friction works against the sliding part, up to a share of the push
        let tx = rv.x - vn * nx, ty = rv.y - vn * ny, tz = rv.z - vn * nz;
        const vt = Math.hypot(tx, ty, tz);
        const f = vt > 1e-5 ? -Math.min(vt * c.k * 0.5, FRICTION * c.jn) / vt : 0;
        const jx = nx * j + tx * f, jy = ny * j + ty * f, jz = nz * j + tz * f;
        push(a, jx, jy, jz, c.ax, c.ay, c.az);
        if (b) push(b, -jx, -jy, -jz, c.bx, c.by, c.bz);
      }
    }
  }

  function runWaves(dt) {
    for (let w = waves.length - 1; w >= 0; w--) {
      const k = waves[w];
      k.t += dt;
      let left = 0;
      for (const b of bodies) {
        if (k.hit[b.i]) continue;
        const dx = b.x - k.x, dy = b.y - k.y, dz = b.z - k.z, d = Math.hypot(dx, dy, dz) || 1;
        if (d > k.t * WAVE_SPEED) { left++; continue; }
        k.hit[b.i] = 1;
        const f = (k.power / (1 + (d / 2.5) ** 2)) / b.im;
        // struck a little off centre, so everything the wave passes also spins
        push(b, (dx / d) * f, (dy / d) * f, (dz / d) * f * 0.8,
          b.sy * b.bound * 0.9, b.sz * b.bound * 0.9, b.sx * b.bound * 0.9);
        world.onWave?.(b.i, k.tag);
      }
      if (!left) waves.splice(w, 1);
    }
  }

  function step() {
    const dt = STEP;
    time += dt;
    idle += dt;
    runWaves(dt);

    // idle drift: full while someone is around, then fades to nothing
    const life = clamp((AWAKE_FOR + FADE - idle) / FADE, 0, 1);
    const calm = (1 - life) * 4; // settle for good once the drift has faded
    const drag = Math.exp(-(1.0 + calm) * dt), spin = Math.exp(-(0.8 + calm) * dt);

    const p = pointer;
    p.still += dt;
    const want = p.active && p.still < 1.3 ? POINTER_R : 0;
    p.r += (want - p.r) * (1 - Math.exp(-(want ? 16 : 3.5) * dt));
    if (p.r < 0.01 && !want) p.r = 0;
    const follow = 1 - Math.exp(-30 * dt), ox = p.x, oy = p.y;
    p.x += (p.tx - p.x) * follow;
    p.y += (p.ty - p.y) * follow;
    p.vx = clamp((p.x - ox) / dt, -13, 13);
    p.vy = clamp((p.y - oy) / dt, -13, 13);

    let top = 0;
    for (const b of bodies) {
      // spring near the middle, constant pull further out: far pieces glide home
      const d = Math.hypot(b.x, b.y, b.z), g = (4.3 * b.pull) / (1 + d * 0.45);
      b.pull += (1 - b.pull) * dt * 1.2;
      b.vx -= b.x * g * flat.x * dt;
      b.vy -= b.y * g * flat.y * dt;
      b.vz -= b.z * g * flat.z * dt;
      if (life) {
        const s = Math.sin(time * 0.5 + b.ph) * life * dt;
        b.vx += b.sx * s; b.vy += b.sy * s * 1.6;
        b.wx += b.sx * 1.5 * life * dt; b.wy += b.sy * 1.5 * life * dt; b.wz += b.sz * 1.1 * life * dt;
      }
      wall(b, 'x', 'vx', half.x, dt);
      wall(b, 'y', 'vy', half.y, dt);
      wall(b, 'z', 'vz', half.z, dt);
      b.vx *= drag; b.vy *= drag; b.vz *= drag;
      b.wx *= spin; b.wy *= spin; b.wz *= spin;
      const v = Math.hypot(b.vx, b.vy, b.vz), w = Math.hypot(b.wx, b.wy, b.wz);
      if (v > MAX_V) { const s = MAX_V / v; b.vx *= s; b.vy *= s; b.vz *= s; }
      if (w > MAX_W) { const s = MAX_W / w; b.wx *= s; b.wy *= s; b.wz *= s; }
      top = Math.max(top, v, w * 0.5);
    }

    count = 0;
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) collide(bodies[i], bodies[j]);
      if (p.r > 0.02) collidePointer(bodies[i]);
    }
    solve();

    for (const b of bodies) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const { qx, qy, qz, qw } = b, h = dt * 0.5;
      b.qx += h * (b.wx * qw + b.wy * qz - b.wz * qy);
      b.qy += h * (b.wy * qw + b.wz * qx - b.wx * qz);
      b.qz += h * (b.wz * qw + b.wx * qy - b.wy * qx);
      b.qw -= h * (b.wx * qx + b.wy * qy + b.wz * qz);
    }
    // overlaps are eased out by position only, so they never add speed
    for (let i = 0; i < count; i++) {
      const { a, b, nx, ny, nz, pen } = pool[i];
      const m = Math.min(Math.max(pen - SLOP, 0) * 0.14, 0.03) / (a.im + (b ? b.im : 0));
      a.x += nx * m * a.im; a.y += ny * m * a.im; a.z += nz * m * a.im;
      if (b) { b.x -= nx * m * b.im; b.y -= ny * m * b.im; b.z -= nz * m * b.im; }
    }
    bodies.forEach(syncSpheres);

    quiet = !life && !p.r && !waves.length && (top < 0.07 || idle > AWAKE_FOR + FADE + 5) ? quiet + dt : 0;
    if (quiet > 0.4) {
      world.asleep = true;
      for (const b of bodies) b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0;
    }
  }

  function wall(b, axis, vel, limit, dt) {
    const over = Math.abs(b[axis]) - Math.max(limit - b.bound, 0);
    if (over <= 0) return;
    const s = Math.sign(b[axis]);
    b[vel] -= s * over * 130 * dt;
    if (b[vel] * s > 0) b[vel] *= 1 - 16 * dt;
  }

  function wake() { idle = 0; quiet = 0; world.asleep = false; }

  function movePointer(x, y) {
    wake();
    if (!pointer.active) { pointer.active = true; pointer.x = x; pointer.y = y; }
    pointer.tx = x; pointer.ty = y; pointer.still = 0;
  }
  function leave() { pointer.active = false; }

  // First body on the line of sight through (x, y): used for the cursor and for kicks.
  function pick(x, y) {
    const l = Math.hypot(x, y, cameraZ), dx = x / l, dy = y / l, dz = -cameraZ / l;
    let best = null, near = Infinity;
    for (const b of bodies) for (let i = 0; i < b.n; i++) {
      const cx = b.world[i * 3], cy = b.world[i * 3 + 1], cz = b.world[i * 3 + 2] - cameraZ, r = b.local[i * 4 + 3];
      const t = cx * dx + cy * dy + cz * dz, m = r * r - (cx * cx + cy * cy + cz * cz - t * t);
      if (m < 0) continue;
      const s = t - Math.sqrt(m);
      if (s < near) { near = s; best = { b, x: dx * s, y: dy * s, z: dz * s + cameraZ, cx, cy, cz: cz + cameraZ, r }; }
    }
    return best;
  }

  // A kick lands at (x, y). The piece it hits is struck along its surface:
  // dead centre shoves it away, near an edge it is flicked sideways and spins.
  function kick(x, y, tag, power = 1) {
    wake();
    const at = pick(x, y);
    const wave = { x, y, z: 0, t: 0, tag, power: (at ? 16 : 11) * power, hit: new Uint8Array(bodies.length) };
    if (at) {
      const { b } = at, nx = (at.x - at.cx) / at.r, ny = (at.y - at.cy) / at.r, nz = (at.z - at.cz) / at.r;
      const f = (12.5 * power) / b.im;
      push(b, -nx * f, -ny * f, (-nz * 0.6 - 0.35) * f, at.x - b.x, at.y - b.y, at.z - b.z);
      wave.x = at.x; wave.y = at.y; wave.z = at.z;
      wave.hit[b.i] = 1;
      world.onWave?.(b.i, tag);
    }
    waves.push(wave);
    return at;
  }

  return world;
}
