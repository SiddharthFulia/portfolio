// The rules of steering with a bare hand. No camera and no React: readings go in,
// actions come out. Lengths are counted in hands (wrist to middle knuckle), so a
// hand near the camera and one far away play alike.

export const RULES = {
  out: 0.6,        // so far from the rest position the outer lane begins ...
  home: 0.35,      // ... and only here it ends again: the overlap keeps the lane calm
  up: 0.58,
  down: 0.5,
  quick: 1.5,      // hands per second; slower is an arm that moves, not a jump
  swing: 0.45,     // a jump or slide has to come at least this far from where it began
  lead: 0.045,     // s by which a movement is thought ahead
  again: 0.3,      // s between two jumps or two slides
  side: 1.2,       // how far out the hand of this person usually goes
  settle: 1.4,     // s in which the middle goes along with the person ...
  sink: 0.7,       // ... and the height
}

export const GAP = 0.3       // s without a hand that change nothing
export const LOST = 1.5      // s without a hand until the game waits
const COAST = 0.12           // s a fast hand that blurs away is thought on
const BACK = 0.35            // s a hand has to be there again before it counts

const KNUCKLES = [5, 9, 13, 17]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (dt, tau) => 1 - Math.exp(-dt / tau)
const biggest = (hands) => hands.reduce((a, b) => (b.size > a.size ? b : a))

// The knuckles, not the wrist: a wrist that only tilts moves them too, and a
// closing hand leaves them where they are. In picture heights.
export function place(hand, aspect) {
  let x = 0, y = 0
  for (const i of KNUCKLES) { x += hand.points[i].x; y += hand.points[i].y }
  return { x: (x / 4) * aspect, y: y / 4 }
}

// What a person's own movements in the first seconds say about the borders.
export function reachToRules({ side, up, down } = {}) {
  const own = {}
  if (side) { own.side = side; own.out = clamp(side * 0.6, 0.42, 0.95); own.home = own.out * 0.55 }
  if (up) own.up = clamp(up * 0.5, 0.4, 0.8)
  if (down) own.down = clamp(down * 0.5, 0.38, 0.75)
  return own
}

export function makeSteer(own) {
  let r = { ...RULES, ...own }
  const s = {
    seen: false, lost: false, ready: false,
    lane: 1, x: 0, y: 0,       // x and y in hands from the rest position, y grows upwards
    vx: 0, vy: 0, open: 1,
    at: null,                  // where the hand is, in picture heights
    size: 0, rest: null, id: null, side: null,
    act: null, actAt: -9,
  }
  let track = []               // the last readings: { t, x, y } in picture heights
  let seenAt = null, backAt = null, now = 0
  let trough = { x: 0, y: 0 }, peak = trough     // where the present upward and downward movement began
  let outerAt = null           // since when the hand has been in an outer lane
  let heldAt = null            // when the hand went up or down and has not come back yet
  let openAt = -9              // when the hand was last clearly open
  let fired = { jump: -9, slide: -9 }
  let events = []
  const others = new Set()     // hands that were seen beside this one

  const say = (type, more) => events.push({ type, t: now, ...more })

  function choose(hands, aspect) {
    if (!hands.length) return null
    const mine = hands.find((h) => h.id === s.id)
    if (mine) {
      for (const h of hands) if (h !== mine) others.add(h.id)
      return mine
    }
    if (s.id == null) return biggest(hands)
    // The tracker gave the hand a new number: take the one that fits, never one
    // that was there beside it.
    const free = hands.filter((h) => !others.has(h.id))
    const last = track[track.length - 1]
    if (!last || s.lost) {
      const same = free.filter((h) => h.side === s.side)
      return same.length ? biggest(same) : free.length ? biggest(free) : now - seenAt > 3 ? biggest(hands) : null
    }
    const reach = 1.2 + 5 * (now - last.t)
    let best = null, near = reach
    for (const h of free) {
      const p = place(h, aspect), ratio = h.size / s.size
      if (ratio < 0.55 || ratio > 1.8) continue
      const d = Math.hypot(p.x - last.x, p.y - last.y) / s.size + (h.side === s.side ? 0 : 0.8)
      if (d < near) { near = d; best = h }
    }
    return best
  }

  function speeds() {
    const from = track.filter((p) => now - p.t < 0.1)
    const use = from.length >= 3 ? from : track.slice(-2)
    if (use.length < 2) return { x: 0, y: 0 }
    let mt = 0, mx = 0, my = 0
    for (const p of use) { mt += p.t; mx += p.x; my += p.y }
    mt /= use.length; mx /= use.length; my /= use.length
    let tt = 0, tx = 0, ty = 0
    for (const p of use) { const d = p.t - mt; tt += d * d; tx += d * (p.x - mx); ty += d * (p.y - my) }
    return tt ? { x: tx / tt / s.size, y: -ty / tt / s.size } : { x: 0, y: 0 }
  }

  function act(kind) {
    if (now - fired[kind] < r.again) return
    fired[kind] = now
    s.act = kind
    s.actAt = now
    say(kind)
  }

  function judge(x, y) {
    // Sideways: the lane is where the hand is, thought a little ahead.
    const ax = x + clamp(s.vx * r.lead, -0.4, 0.4)
    let lane = s.lane
    if (lane === 1) { if (ax < -r.out) lane = 0; else if (ax > r.out) lane = 2 }
    else if (lane === 0) { if (ax > r.out) lane = 2; else if (ax > -r.home) lane = 1 }
    else if (ax < -r.out) lane = 0
    else if (ax < r.home) lane = 1
    if (lane !== s.lane) { s.lane = lane; say('lane', { lane }) }

    // Up and down: only a quick movement counts, and the way back never does.
    if (s.vy > 0) { peak = { x, y }; if (y < trough.y) trough = { x, y } }
    else { trough = { x, y }; if (y > peak.y) peak = { x, y } }
    const from = s.vy > 0 ? trough : peak
    const back = s.vy > 0 ? from.y < -0.45 : from.y > 0.45
    const ay = back ? y : y + clamp(s.vy * r.lead, -0.4, 0.4)
    const swing = Math.abs(ay - from.y)
    // An elbow on the table lets the hand sink when it goes sideways: that is no slide.
    if (Math.abs(s.vy) < r.quick || swing < r.swing || swing < 0.6 * Math.abs(x - from.x)) return
    const more = back ? 0.12 : 0
    if (s.vy > 0 ? ay > r.up + more : ay < -r.down - more) { heldAt = now; act(s.vy > 0 ? 'jump' : 'slide') }
  }

  // The rest position goes along with the person, never with a movement.
  function drift(dt) {
    const calm = Math.hypot(s.vx, s.vy) < 0.8
    const h = s.size
    if (s.lane === 1) { outerAt = null; if (calm) s.rest.x += s.x * h * ease(dt, r.settle) }
    else {
      // Only the middle tells where the middle is. Who stays outside for long has moved.
      outerAt ??= now
      const over = s.x - (s.lane - 1) * r.side
      if (calm && now - outerAt > 5) s.rest.x += over * h * ease(dt, 6)
    }
    // After a jump the height waits for the hand to come back. Otherwise it follows
    // soon: out at the side an arm on the table is lower than in the middle.
    if (heldAt != null && (Math.abs(s.y) < 0.4 || now - heldAt > 2.2)) heldAt = null
    if (heldAt == null && calm) s.rest.y -= s.y * h * ease(dt, r.sink)
  }

  function missing() {
    if (seenAt == null) return
    const gap = now - seenAt
    if (s.ready && !s.lost && gap > 0.02 && gap <= COAST) {
      const far = 0.09 * (1 - Math.exp(-gap / 0.09))
      judge(s.x + s.vx * far, s.y + s.vy * far)
    }
    if (gap > GAP) { s.seen = false; backAt = null }
    if (gap > LOST && !s.lost && s.ready) { s.lost = true; say('lost') }
  }

  return {
    get state() { return s },
    get rules() { return r },
    tune(more) { r = { ...r, ...more } },

    // t in seconds. hands as the core gives them, aspect = width / height of the picture.
    read({ t, hands, aspect = 16 / 9 }) {
      events = []
      const dt = clamp(t - now, 0, 0.25)
      now = t
      const hand = choose(hands, aspect)
      if (!hand) { missing(); return events }

      const p = place(hand, aspect)
      // The core shows a hand it has just lost where it was: nothing new to learn from that.
      const before = track[track.length - 1]
      if (before && s.seen && p.x === before.x && p.y === before.y) { missing(); return events }
      if (seenAt == null || t - seenAt > GAP) track = []
      if (!s.size || s.lost) s.size = hand.size
      // A hand that tips towards the camera looks shorter; it has not gone away.
      else s.size += (hand.size - s.size) * ease(dt, hand.size > s.size ? 0.5 : 2)
      s.id = hand.id
      others.delete(hand.id)
      s.side = hand.side
      s.seen = true
      s.at = p
      seenAt = t
      track.push({ t, x: p.x, y: p.y })
      if (track.length > 12) track.shift()
      const v = speeds()
      s.vx = v.x; s.vy = v.y
      s.open = hand.open
      if (!s.rest) return events

      s.x = (p.x - s.rest.x) / s.size
      s.y = (s.rest.y - p.y) / s.size

      if (s.lost) {
        backAt ??= t
        if (t - backAt < BACK || Math.hypot(v.x, v.y) > 1.5) return events
        // Somebody who sat down elsewhere starts from there; otherwise all stays as it was.
        if (Math.abs(s.x) > 1.7 || Math.abs(s.y) > 0.5) this.settle()
        s.lost = false
        trough = peak = { x: s.x, y: s.y }
        openAt = -9
        say('back')
        return events
      }

      judge(s.x, s.y)

      if (hand.open > 0.6) openAt = t
      else if (hand.open < 0.3 && t - openAt < 0.45) { openAt = -9; act('slide') }

      drift(dt)
      return events
    },

    // Call it when time passes without a camera picture.
    wait(t) { events = []; now = t; missing(); return events },

    // Here is the middle.
    settle(at) {
      const last = at || track[track.length - 1]
      if (!last) return false
      s.rest = { x: last.x, y: last.y }
      s.x = s.y = 0
      s.lane = 1
      s.ready = true
      trough = peak = { x: 0, y: 0 }
      heldAt = null
      return true
    },

    // The game waits for the hand, whatever was before.
    lose() { s.lost = true; s.seen = false; backAt = null },

    forget() {
      Object.assign(s, { seen: false, lost: false, ready: false, lane: 1, x: 0, y: 0, vx: 0, vy: 0, at: null, size: 0, rest: null, id: null, side: null, act: null, actAt: -9 })
      others.clear()
      track = []; seenAt = backAt = heldAt = outerAt = null; trough = peak = { x: 0, y: 0 }; openAt = -9; fired = { jump: -9, slide: -9 }
    },
  }
}
