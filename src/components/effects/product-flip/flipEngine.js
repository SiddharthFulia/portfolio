// The motion, with no drawing in it: a heavy cartridge that pops out of its
// slot, spins one full turn per step, hangs, then drops home with a knock.
//   turn   how many whole flips the cartridge is showing (float; +1 = next)
//   lift   height above its seat     kick   deck recoil, px-ish
// Pressing again mid-air simply moves the target on, so speed carries over.
import { LIFT } from './cart'

const W = 8.3, Z = 0.6          // spin spring: about 9% (34 degrees) overshoot
const G = 44, REST = 0.2        // fall and bounce
const CROUCH = 0.075            // the little push down before it jumps
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const ease = (v, to, dt, tau) => v + (to - v) * (1 - Math.exp(-dt / tau))

export function createFlip({ onLand } = {}) {
  const s = {
    turn: 0, vTurn: 0, target: 0, hello: 0, vHello: 0,
    lift: 0, vLift: 0, air: false, crouch: 0,
    kick: 0, vKick: 0, yaw: 0, pitch: 0, tilt: 0,
    drag: 0, dragging: false, near: 0, dip: 0, tumble: 0, tumbleTo: 0,
  }
  const aim = { x: 0, y: 0, near: 0, dip: 0 }

  const pop = () => { if (!s.air && !s.crouch) s.crouch = CROUCH }

  const land = () => {
    const hit = -s.vLift
    s.lift = 0
    if (hit > 1.6) { s.vLift = hit * REST; s.vKick += clamp(hit * 27, 0, 220); if (hit > 3) onLand?.() }
    else { s.vLift = 0; s.air = false }
  }

  function tick(dt) {
    if (s.crouch > 0) {
      s.crouch -= dt; s.lift = ease(s.lift, -0.07, dt, 0.03)
      if (s.crouch <= 0) { s.crouch = 0; s.air = true; s.vLift = 7.4 }
    }
    // spin
    const to = s.target + (s.dragging ? s.drag : 0)
    const free = s.air || s.dragging || s.lift > 0.2
    if (free) {
      const w = s.dragging ? 16 : W, z = s.dragging ? 1 : Z
      s.vTurn += (w * w * (to - s.turn) - 2 * z * w * s.vTurn) * dt
      s.turn += s.vTurn * dt
      s.vHello += (W * W * -s.hello - 2 * Z * W * s.vHello) * dt
      s.hello += s.vHello * dt
    } else if (!s.crouch) {
      s.turn = ease(s.turn, to, dt, 0.05); s.vTurn = 0; s.hello = ease(s.hello, 0, dt, 0.05); s.vHello = 0
    }
    // height: spring up to the hover, then plain gravity once it lines up
    const off = Math.abs(to - s.turn) + Math.abs(s.hello)
    const speed = Math.abs(s.vTurn) + Math.abs(s.vHello)
    if (s.air || s.dragging) {
      const holding = s.dragging || off > 0.055 || speed > 0.75
      if (holding && (s.lift > 0.24 || s.vLift > 0 || s.dragging || off > 0.1)) {
        const hover = s.dragging ? LIFT * clamp(Math.abs(s.drag) * 7, 0, 0.8) : LIFT
        s.vLift += (190 * (hover - s.lift) - 19 * s.vLift) * dt
      } else s.vLift -= G * dt
      s.lift += s.vLift * dt
      if (s.lift <= 0 && s.vLift < 0) land()
      if (s.dragging) s.air = true
    } else if (!s.crouch) {
      // resting: rises a touch under the pointer, dips when Play is about to be pressed
      s.lift = ease(s.lift, s.near * 0.07 - s.dip * 0.09, dt, 0.09)
    }
    // deck recoil
    s.vKick += (-900 * s.kick - 26 * s.vKick) * dt
    s.kick += s.vKick * dt
    // pointer lean, about 0.4 s behind the hand
    s.near = ease(s.near, aim.near, dt, 0.1); s.dip = ease(s.dip, aim.dip, dt, 0.05)
    s.yaw = ease(s.yaw, aim.x, dt, 0.16); s.pitch = ease(s.pitch, aim.y, dt, 0.16)
    s.tilt = ease(s.tilt, clamp(s.vTurn, -3, 3), dt, 0.05)
    const was = s.tumble
    s.tumble = ease(s.tumble, s.tumbleTo, dt, 0.09)
    if ((was < 0.985 && s.tumble >= 0.985) || (was > 0.015 && s.tumble <= 0.015)) s.vKick += 130
  }

  let acc = 0
  return {
    s, aim,
    step(dt) {
      acc = Math.min(acc + dt, 0.1)
      while (acc >= 1 / 240) { tick(1 / 240); acc -= 1 / 240 }
    },
    go(dir) { s.target += dir; s.drag = 0; s.dragging = false; pop() },
    hello() { s.hello = -1; pop() },
    grab() { s.dragging = true; s.drag = 0; s.crouch = 0 },
    pull(turns) { s.drag = clamp(turns, -0.45, 0.45) },
    drop() { s.dragging = false; s.drag = 0 },
    resting() {
      return !s.air && !s.crouch && !s.dragging && Math.abs(s.vTurn) + Math.abs(s.target - s.turn) < 0.002 &&
        Math.abs(s.hello) < 0.002 && Math.abs(s.kick) + Math.abs(s.vKick) < 0.1 && Math.abs(s.tilt) < 0.01 &&
        Math.abs(aim.x - s.yaw) + Math.abs(aim.y - s.pitch) + Math.abs(aim.near - s.near) + Math.abs(aim.dip - s.dip) < 0.004 &&
        Math.abs(s.tumbleTo - s.tumble) < 0.001
    },
  }
}

// Scroll progress 0..1 -> one forward roll, clear of the slot in the middle.
export function rollAt(p) {
  const t = clamp((p - 0.1) / 0.8, 0, 1)
  return { angle: t * t * (3 - 2 * t) * Math.PI * 2, lift: Math.sin(clamp(p, 0, 1) * Math.PI) ** 0.7 * 1.3 }
}
