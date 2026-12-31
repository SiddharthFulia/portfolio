// The rules of steering with a bare hand. No camera and no React: readings go in,
// actions come out. Lengths are counted in hands (wrist to middle knuckle), so a
// hand near the camera and one far away play alike.

export const RULES = {
  side: 1,         // how far out the hand of this person usually goes, learned while playing
  sure: 0.35,      // ... and how far that guess may be wrong
  out: 0.6,        // at this share of that way the outer lane begins ...
  home: 0.55,      // ... and at this share of the way to the border it ends: the overlap keeps the lane calm
  up: 0.58,
  down: 0.5,
  quick: 1.5,      // hands per second; slower is an arm that moves, not a jump
  steep: 0.9,      // a jump goes up at least about as fast as sideways
  swing: 0.45,     // a jump or slide has to come at least this far from where it began
  lead: 0.045,     // s by which a movement is thought ahead
  again: 0.25,     // s between two jumps or two slides
  settle: 1.2,     // s in which the middle goes along with the person ...
  sink: 0.7,       // ... and the height
}

const GAP = 0.3       // s without a hand that change nothing
export const LOST = 1.5      // s without a hand until the game waits
const COAST = 0.12           // s a fast hand that blurs away is thought on
const BACK = 0.35            // s a hand has to be there again before it counts

const BRISK = 2.2            // hands per second of an arm that means it; a person who leans over is slower
const APART = 5              // readings
const QUIET = 0.12           // hands per second; a hand that is carried aside slowly is quicker, one that only sways is not
const GOING = 1.5            // hands per second sideways; trembling stays below
const SPOT = 0.1             // hands
const MORE = 0.75            // share of the way that a hand has to go further out for that
const LEAN = 0.3             // hands the middle goes along with a person who leans over, not more
const HELD = 0.65            // share of the way at which a hand that crept there and stays is in the outer lane
const HOME = 0.25            // ... and at which one that crept back is in the middle again: outside, a person rather leans over
const SEAT = 15              // s in which somebody who stays like that sits there
const TWITCH = 0.3           // hands
const STOP = 0.45            // s the page has to stand still until the hand is read afresh; a shorter one hides a movement that was meant
const UPRIGHT = 0.25         // so much further out the border is while the hand goes up or down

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
  if (side) { own.side = side; own.sure = 0.12 }
  if (up) own.up = clamp(up * 0.5, 0.4, 0.8)
  if (down) own.down = clamp(down * 0.5, 0.38, 0.75)
  return own
}

// Where the middle is and how far this person goes to the left and to the right,
// told from the places where the hand comes to rest: a small Kalman filter. Whoever
// moves on their chair while the hand is outside is noticed there and not only
// back in the middle.
function makePerson({ side, sure }) {
  const reach = [side, 0, side], v = sure * sure
  let p = [[0.01, 0, 0], [0, v, 0.7 * v], [0, 0.7 * v, v]]      // of the middle, the left and the right
  return {
    reach,
    // The hand rests at x in a lane, `gone` seconds after the last time. → how far the middle has moved
    rests(lane, x, gone) {
      p[0][0] += 0.01 * Math.min(gone, 20)
      p[1][1] += 2e-4; p[2][2] += 2e-4
      const h = [1, lane === 0 ? -1 : 0, lane === 2 ? 1 : 0]
      const off = clamp(x - (lane - 1) * reach[lane], -0.8, 0.8)
      const ph = p.map((row) => row[0] * h[0] + row[1] * h[1] + row[2] * h[2])
      const all = ph[0] * h[0] + ph[1] * h[1] + ph[2] * h[2] + (lane === 1 ? 0.012 : 0.03)
      const k = ph.map((q) => q / all)
      p = p.map((row, i) => row.map((q, j) => q - k[i] * ph[j]))
      reach[0] = clamp(reach[0] + k[1] * off, 0.7, 2)
      reach[2] = clamp(reach[2] + k[2] * off, 0.7, 2)
      return k[0] * off
    },
  }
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
  let used = null              // the movement that has had its jump or slide
  let person = makePerson(r)
  let home = 0                 // the middle without the leaning, in picture heights
  let way = []                 // where the hand was since it last went somewhere: { t, x }
  let spot = null, meant = true, noted = false     // where it came to stay, whether it went there quickly, whether that place has been taken into account
  let spotLane = 1, from = null        // the lane it had there; the place before that
  let calmAt = null, restAt = null     // since when the hand is calm, and when a place was last taken into account
  let off = 0, fastest = 0     // where the present movement began, in picture heights, and its speed
  let heldAt = null            // when the hand went up or down and has not come back yet
  let openAt = -9, closed = 0  // when the hand was last clearly open, and for how many readings it has been closed
  let fist = -9                // when the hand that closed for a slide was last seen closed
  let fired = { jump: -9, slide: -9 }
  let stood = 0                // s since the hand was seen in which the page itself stood still
  let awake = null             // when it went on; null once a picture from after that was read
  let events = []
  const others = new Map()     // hands beside this one: for how many readings they were clearly somewhere else

  const say = (type, more) => events.push({ type, t: now, ...more })

  function choose(hands, aspect) {
    if (!hands.length) return null
    // Before the middle is taken it is the hand that is held up, not one that lies
    // at the edge of the picture and happened to be seen first.
    if (!s.ready) {
      const held = (h) => { const p = place(h, aspect); return (h.open > 0.55) + (p.x > h.size && p.x < aspect - h.size && p.y > h.size && p.y < 1 - h.size * 0.7) + h.size + (h.id === s.id ? 0.3 : 0) }
      const best = hands.reduce((a, b) => (held(b) > held(a) ? b : a))
      if (best.id !== s.id) { track = []; s.size = 0; others.clear() }
      return best
    }
    const mine = hands.find((h) => h.id === s.id), last = track[track.length - 1]
    const at = mine && place(mine, aspect)
    // After a quick movement one hand can have two numbers for a moment, the old
    // one where it was and a new one where it is. So only a hand that was clearly
    // somewhere else for a while, with this one in sight, is another hand.
    if (mine && !(last && at.x === last.x && at.y === last.y)) {
      for (const h of hands) {
        const p = place(h, aspect)
        if (h !== mine && Math.hypot(p.x - at.x, p.y - at.y) > mine.size) others.set(h.id, (others.get(h.id) || 0) + 1)
      }
      return mine
    }
    const free = hands.filter((h) => h !== mine && !(others.get(h.id) >= APART))
    if (!last || s.lost) {
      const same = free.filter((h) => h.side === s.side)
      return same.length ? biggest(same) : free.length ? biggest(free) : now - seenAt > 3 ? biggest(hands) : mine || null
    }
    const reach = 1.2 + 5 * (now - last.t)
    let best = null, near = reach
    for (const h of free) {
      const p = place(h, aspect), ratio = h.size / s.size
      if (ratio < 0.55 || ratio > 1.8) continue
      const d = Math.hypot(p.x - last.x, p.y - last.y) / s.size + (h.side === s.side ? 0 : 0.8)
      if (d < near) { near = d; best = h }
    }
    return best || mine || null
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

  // From the middle to the border of an outer lane.
  const near = (lane) => clamp(person.reach[lane] * r.out, 0.4, 0.95)

  // How much further it will go. A hand that slows down is about to stop.
  const ahead = (v, just, before) => clamp(Math.abs(just) < 0.9 * Math.max(Math.abs(v), Math.abs(before)) ? just * 0.02 : v * r.lead, -0.4, 0.4)

  // guessed: the hand was not found in this picture, x and y are thought ahead already.
  function judge(x, y, guessed) {
    // Sideways: the lane is where the hand is, thought a little ahead. A jump that
    // leans to one side is still a jump, and whoever leans over takes the hand
    // along slowly: both have to go further.
    const upright = heldAt != null || (Math.abs(s.vy) > r.quick && Math.abs(s.vy) > 1.4 * Math.abs(s.vx)) ? UPRIGHT * Math.max(1, Math.abs(y)) : 0
    // A twitch of somebody who has leant over does not count as quick.
    const slow = Math.abs(s.at.x - off) < TWITCH * s.size ? 1 : clamp((2.5 - Math.abs(s.vx)) / 1.5, 0, 1), home = r.home - 0.3 * slow
    const far = (lane) => clamp(person.reach[lane] * (r.out + 0.25 * slow), 0.4, 0.95 + 0.2 * slow) + upright
    const ax = guessed || upright ? x : x + ahead(s.vx, s.jx, s.wx)
    // Thinking ahead never skips a lane, also not one the hand has only flown through:
    // for that the hand itself has to be there.
    let lane = s.lane
    if (ax > far(2) && lane !== 2 && ((lane === 1 && spotLane !== 0) || (!guessed && x > far(2)))) lane = 2
    else if (ax < -far(0) && lane !== 0 && ((lane === 1 && spotLane !== 2) || (!guessed && x < -far(0)))) lane = 0
    else if (lane === 0 && ax > upright - near(0) * home) lane = 1
    else if (lane === 2 && ax < near(2) * home - upright) lane = 1
    if (lane !== s.lane) { s.lane = lane; say('lane', { lane }) }

    // Up and down: only a quick movement counts, and the way back never does.
    if (s.vy > 0) { peak = { x, y }; if (y < trough.y) trough = { x, y } }
    else { trough = { x, y }; if (y > peak.y) peak = { x, y } }
    const from = s.vy > 0 ? trough : peak
    const back = s.vy > 0 ? from.y < -0.45 : from.y > 0.45
    // Never more than a third of what was seen: half a movement is a fidget.
    const most = 0.35 * Math.abs(y - from.y)
    const ay = back || guessed ? y : y + clamp(ahead(s.vy, s.jy, s.wy), -most, most)
    const swing = Math.abs(ay - from.y)
    // An elbow on the table lets the hand sink when it goes sideways: that is no slide.
    if (Math.abs(s.vy) < r.quick || Math.abs(s.vy) < r.steep * Math.abs(s.vx) || swing < r.swing || swing < 0.6 * Math.abs(x - from.x)) return
    const more = back ? 0.12 : 0
    if (from !== used && (s.vy > 0 ? ay > r.up + more : ay < -r.down - more)) {
      used = from
      // A hand that opens again after a slide looks for a moment as if it went down.
      if (s.vy < 0 && now - fist < 0.3) return
      heldAt = now
      act(s.vy > 0 ? 'jump' : 'slide')
    }
  }

  // The lane the hand is nearest to, whatever lane it comes from.
  function stand(border = 0.45) {
    const lane = s.x < -border * person.reach[0] ? 0 : s.x > border * person.reach[2] ? 2 : 1
    if (lane !== s.lane) { s.lane = lane; say('lane', { lane }) }
  }

  // Whether a calm hand stays where it is, told from more than half a second: a
  // slow way to one side is as calm as a hand that rests, but it is meant.
  function stays() {
    while (way.length && now - way[0].t > 0.7) way.shift()
    const n = Math.floor(way.length / 3)
    if (!n || now - way[0].t < 0.35) return false
    const mean = (list) => list.reduce((a, q) => ({ t: a.t + q.t / n, x: a.x + q.x / n }), { t: 0, x: 0 })
    const a = mean(way.slice(0, n)), z = mean(way.slice(-n))
    return Math.abs(z.x - a.x) < QUIET * (z.t - a.t) * s.size
  }

  // Moves the middle, in picture heights. Whoever leans over takes it along a little.
  function shift(by) {
    const before = s.rest.x
    if (meant || s.lane !== 1) home = s.rest.x += by
    else s.rest.x = home + clamp(before + by - home, -LEAN * s.size, LEAN * s.size)
    s.x -= (s.rest.x - before) / s.size
  }

  // The rest position goes along with the person, never with a movement. Where a
  // hand arrives quickly this person has the lane. Where it only creeps to is that
  // lane too, or the person leans over.
  function drift(dt) {
    const calm = Math.hypot(s.vx, s.vy) < 0.8
    const h = s.size
    fastest = Math.max(fastest, Math.abs(s.vx))
    if (Math.abs(s.vx) > GOING) way = []
    way.push({ t: now, x: s.at.x })
    if (!calm) calmAt = null
    // Up there in a jump the place says nothing.
    else if (heldAt == null) {
      calmAt ??= now
      if (spot == null || (fastest >= BRISK && Math.abs(s.at.x - off) > TWITCH * h)) {
        if (spot != null && noted) from = { x: spot, lane: spotLane }
        spot = s.at.x
        meant = true
        noted = false
      }
      else if (stays()) {
        if (Math.abs(s.at.x - spot) > SPOT * h) {
          meant = false
          stand(s.lane === 1 ? HELD : HOME)
          noted = s.lane === 1
          spotLane = s.lane
        }
        spot = s.at.x
      }
      if (now - calmAt > 0.08) { off = s.at.x; fastest = 0 }
      if (Math.abs(s.at.x - spot) < SPOT * h) {
        if (!noted && now - calmAt > 0.08) {
          // A movement counts for the lane it ended nearest to, also when it stopped
          // a little short of the border.
          if (meant && restAt != null) {
            // Nobody goes a whole lane further out from an outer lane: then it was the
            // middle one, and the middle was taken wrongly.
            if (from && from.lane !== 1 && from.lane === s.lane && (s.at.x - from.x) * (s.lane - 1) > MORE * person.reach[s.lane] * h) shift(from.x - s.rest.x)
            stand()
          }
          shift(person.rests(s.lane, s.x, now - (restAt ?? now)) * h)
          restAt = now
          noted = true
          spotLane = s.lane
        }
        if (s.lane === 1) {
          shift(s.x * ease(dt, r.settle) * h)
          home += (s.rest.x - home) * ease(dt, SEAT)
        }
      }
    }
    // After a jump the height waits for the hand to come back. Otherwise it follows
    // soon: out at the side an arm on the table is lower than in the middle.
    if (heldAt != null && ((Math.abs(s.y) < 0.4 && now - heldAt > 0.35) || now - heldAt > 2.2)) heldAt = null
    if (heldAt == null && calm) s.rest.y -= s.y * h * ease(dt, r.sink)
  }

  function missing() {
    if (seenAt == null) return
    const gap = now - seenAt - stood
    if (s.ready && !s.lost && gap > 0.02 && gap <= COAST) {
      const far = 0.09 * (1 - Math.exp(-gap / 0.09))
      judge(s.x + s.vx * far, s.y + s.vy * far, true)
    }
    if (gap > GAP) { s.seen = false; backAt = null }
    if (gap > LOST && !s.lost && s.ready) { s.lost = true; say('lost') }
  }

  return {
    get state() { return s },
    get rules() { return r },
    /** How far this person goes to the left and to the right, in hands. */
    get reach() { return { left: person.reach[0], right: person.reach[2] } },
    /** Where the lane under the hand changes now, in hands from the middle. */
    get borders() { return { left: near(0) * (s.lane === 0 ? r.home : 1), right: near(2) * (s.lane === 2 ? r.home : 1) } },
    tune(more) { r = { ...r, ...more }; if (more.side) person = makePerson(r) },

    // t in seconds. hands as the core gives them, aspect = width / height of the picture.
    read({ t, hands, aspect = 16 / 9 }) {
      events = []
      const dt = clamp(t - now, 0, 0.25), hung = awake != null
      now = t
      const hand = choose(hands, aspect)
      if (!hand) { missing(); return events }

      const p = place(hand, aspect)
      // The core shows a hand it has just lost where it was: nothing new to learn from that.
      const before = track[track.length - 1]
      if (before && s.seen && p.x === before.x && p.y === before.y) { missing(); return events }
      // Where it went while nobody saw it, it went on purpose.
      if (seenAt == null || t - seenAt > GAP) { track = []; way = []; spot = from = calmAt = null; fastest = BRISK }
      if (!s.size || s.lost) s.size = hand.size
      // A hand that tips towards the camera looks shorter; it has not gone away.
      else s.size += (hand.size - s.size) * ease(dt, hand.size > s.size ? 0.5 : 2)
      s.id = hand.id
      others.delete(hand.id)
      s.side = hand.side
      s.seen = true
      s.at = p
      seenAt = t
      // The first picture after a stop often still shows the time before it.
      stood = awake != null && t < awake ? awake - t : 0
      track.push({ t, x: p.x, y: p.y })
      if (track.length > 12) track.shift()
      const v = speeds()
      s.wx = s.vx; s.wy = s.vy
      s.vx = v.x; s.vy = v.y
      const b = track[track.length - 2], rested = Math.hypot(s.jx, s.jy) < 1
      s.jx = b ? (p.x - b.x) / (t - b.t) / s.size : 0
      s.jy = b ? (b.y - p.y) / (t - b.t) / s.size : 0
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

      // The way of the hand while the page stood still is neither a jump nor a slide;
      // the runner goes to the lane where the hand is now, and from here on all counts again.
      if (hung) {
        if (t >= awake) { awake = null; stand() }
        track = [{ t, x: p.x, y: p.y }]
        way = []
        s.vx = s.vy = s.jx = s.jy = 0
        fastest = BRISK
        trough = peak = { x: s.x, y: s.y }
        heldAt = Math.abs(s.y) > 0.45 ? t : null
        openAt = fist = -9
        closed = 0
        return events
      }

      // Now and then the hand is wrong in one single picture. No arm is that fast out
      // of a standstill, so the next picture has to say the same.
      const leap = b && rested && t - b.t < 0.06 && Math.hypot(p.x - b.x, p.y - b.y) > 0.35 * s.size
      if (!leap) judge(s.x, s.y)

      // Closing the hand is a slide too. A hand that rushes past another one looks
      // closed for a moment, and so does a single bad reading; where readings are
      // rare one has to be enough.
      closed = hand.open < 0.2 ? closed + 1 : 0
      if (closed && t - fist < 0.3) fist = t
      if (hand.open > 0.6) openAt = t
      else if ((closed > 1 || (closed && dt > 0.09)) && Math.abs(v.x) < 3 && t - openAt < 0.6) { openAt = -9; fist = t; act('slide') }

      drift(dt)
      return events
    },

    // Call it when time passes without a camera picture.
    wait(t) { events = []; now = t; missing(); return events },

    // The page stood still for so long, until now: that says nothing about the hand.
    stood(seconds, t) { stood += seconds; if (seconds > STOP) awake = t },

    // Here is the middle.
    settle(at) {
      const last = at || track[track.length - 1]
      if (!last) return false
      s.rest = { x: last.x, y: last.y }
      home = off = last.x
      way = []
      spot = from = null
      s.x = s.y = 0
      s.lane = 1
      s.ready = true
      trough = peak = { x: 0, y: 0 }
      heldAt = calmAt = restAt = null
      spotLane = 1
      return true
    },

    // The game waits for the hand, whatever was before.
    lose() { s.lost = true; s.seen = false; backAt = null },

    forget() {
      Object.assign(s, { seen: false, lost: false, ready: false, lane: 1, x: 0, y: 0, vx: 0, vy: 0, at: null, size: 0, rest: null, id: null, side: null, act: null, actAt: -9 })
      others.clear()
      track = []; way = []; spot = from = seenAt = backAt = heldAt = calmAt = restAt = null; person = makePerson(r); trough = peak = { x: 0, y: 0 }; openAt = fist = -9; awake = null; fired = { jump: -9, slide: -9 }
    },
  }
}
