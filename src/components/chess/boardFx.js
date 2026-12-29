// Effects on the board: lift and landing, captures, check, blasts, finales.
//
// Two rules keep the game fast:
//   1. Nothing here changes the position or waits for anything. A new move
//      clears what is still playing and starts its own.
//   2. Everything is a Web Animation on transform/opacity of a few short-lived
//      elements, so there is no frame loop and an idle board costs nothing.
//
// Pieces are chessground's own elements: it writes their position into
// `transform`, so our scale / rotate is ADDED to that (composite: 'add').

export const prefersStill = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
}

const OUT = 'cubic-bezier(0.16, 1, 0.3, 1)'
const TONE = { white: ['#fffdf5', '#ffe9b8', '#f6b23c'], black: ['#1c1a24', '#fb7185', '#f6b23c'] }
const GOLD = ['#fff3c4', '#f6b23c', '#f43f5e', '#d946ef']

const fileOf = (key) => key.charCodeAt(0) - 97
const rankOf = (key) => key.charCodeAt(1) - 49

export function createFx({ frame, under, over, board, white, animate = true }) {
  const live = new Set()
  let held = null         // the toppled king, kept until the position changes
  let entering = []

  // Square → column / row on screen, whichever way the board is turned.
  const col = (key) => (white() ? fileOf(key) : 7 - fileOf(key))
  const row = (key) => (white() ? 7 - rankOf(key) : rankOf(key))
  const on = () => animate && !prefersStill() && typeof frame.animate === 'function'

  const play = (el, frames, opts, drop) => {
    const a = el.animate(frames, opts)
    live.add(a)
    a.onfinish = a.oncancel = () => { live.delete(a); if (drop) el.remove() }
    return a
  }
  // One throwaway element centred on a square; `size` is in squares.
  const spawn = (layer, cls, key, { size = 1, color, dx = 0, dy = 0, h = size } = {}) => {
    const el = document.createElement('i')
    el.className = cls
    if (color) el.style.setProperty('--c', color)
    el.style.width = `${size * 12.5}%`
    el.style.height = `${h * 12.5}%`
    el.style.left = `${(col(key) + 0.5 + dx - size / 2) * 12.5}%`
    el.style.top = `${(row(key) + 0.5 + dy - h / 2) * 12.5}%`
    layer.appendChild(el)
    return el
  }
  const pieceAt = (key) => {
    for (let el = board()?.firstChild; el; el = el.nextSibling) {
      if (el.tagName === 'PIECE' && el.cgKey === key && !el.classList.contains('fading')) return el
    }
    return null
  }

  const ring = (key, color, { from = 0.3, to = 1.25, delay = 0, duration = 420, layer = under } = {}) =>
    play(spawn(layer, 'gb-ring', key, { color }),
      [{ transform: `scale(${from})`, opacity: 0.95 }, { transform: `scale(${to})`, opacity: 0 }],
      { duration, delay, easing: OUT, fill: 'backwards' }, true)

  const burst = (key, colors, { count = 9, reach = 0.95, delay = 0, duration = 460, size = 0.14, lean = [0, 0], cls = 'gb-shard' } = {}) => {
    for (let i = 0; i < count; i++) {
      const el = spawn(over, cls, key, { size: size * (0.7 + Math.random() * 0.7), color: colors[i % colors.length] })
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.7
      const far = reach * (0.55 + Math.random() * 0.6)
      // Percentages are of the shard itself, so a square is 1 / size of them.
      const unit = 100 / (parseFloat(el.style.width) / 12.5)
      const x = (Math.cos(angle) * far + lean[0]) * unit
      const y = (Math.sin(angle) * far + lean[1]) * unit
      play(el, [
        { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1 },
        { transform: `translate(${x}%, ${y}%) rotate(${200 - Math.random() * 400}deg) scale(0.2)`, opacity: 0 },
      ], { duration: duration * (0.8 + Math.random() * 0.5), delay, easing: OUT, fill: 'backwards' }, true)
    }
  }

  // The taken piece is knocked off along the line of the move.
  const knock = (key, piece, [dx, dy], delay, float = false) => {
    const el = spawn(over, `gb-piece ${piece.role} ${piece.color}`, key)
    const len = Math.hypot(dx, dy) || 1
    const spin = (dx >= 0 ? 1 : -1) * 38
    play(el, float
      ? [ // Antichess: giving a piece away is good news, so it floats off.
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
          { transform: 'translate(8%, -70%) scale(1.12)', opacity: 0.95, offset: 0.55 },
          { transform: 'translate(-6%, -150%) scale(0.9)', opacity: 0 },
        ]
      : [
          { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1 },
          { transform: `translate(${(dx / len) * 62}%, ${(dy / len) * 62}%) rotate(${spin}deg) scale(0.62)`, opacity: 0 },
        ],
    { duration: float ? 760 : 340, delay, easing: float ? 'ease-in-out' : OUT, fill: 'backwards' }, true)
  }

  const trail = (from, to, duration, color) => {
    const x = col(to) - col(from)
    const y = row(to) - row(from)
    const len = Math.hypot(x, y)
    const el = document.createElement('i')
    el.className = 'gb-trail'
    if (color) el.style.setProperty('--c', color)
    el.style.width = `${len * 12.5}%`
    el.style.left = `${(col(from) + 0.5) * 12.5}%`
    el.style.top = `calc(${(row(from) + 0.5) * 12.5}% - 1.8%)`
    under.appendChild(el)
    const turn = `rotate(${Math.atan2(y, x)}rad)`
    play(el, [
      { transform: `${turn} scaleX(0)`, opacity: 0.95, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' },
      { transform: `${turn} scaleX(1)`, opacity: 0.85, offset: 0.3, easing: 'ease-in' },
      { transform: `${turn} scaleX(1)`, opacity: 0 },
    ], { duration: duration / 0.3 }, true)
  }

  const add = (el, frames, opts) => el && play(el, frames, { composite: 'add', ...opts })

  const api = {
    /** Stop everything and stand the king up again. */
    clear() {
      for (const a of [...live]) a.cancel()
      live.clear()
      held?.cancel(); held = null
      entering = []
    },

    /** First input ends the entrance at once. */
    finishEntrance() { for (const a of entering) a.finish(); entering = [] },

    /**
     * Pieces set themselves up. `keep` holds elements that were already there
     * (they glide home by themselves); everything else drops in.
     */
    enter(variant, keep) {
      if (!on()) return
      const nodes = [...(board()?.children || [])].filter(el => el.tagName === 'PIECE' && !keep?.has(el))
      const shuffle = variant === 'chess960' && !keep ? classicalFiles(nodes) : null
      entering = []
      for (const el of nodes) {
        const c = col(el.cgKey)
        const r = row(el.cgKey)
        const depth = Math.min(r, 7 - r)
        const march = variant === 'horde' && el.classList.contains('white') && el.classList.contains('pawn')
        const start = shuffle?.get(el)
        const delay = march ? (7 - r) * 70 + Math.abs(c - 3.5) * 14 : (1 - Math.min(depth, 1)) * 60 + Math.abs(c - 3.5) * 34 + depth * 130
        entering.push(
          el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay, fill: 'backwards' }),
          el.animate(start !== undefined
            ? [ // 960: everybody starts on the usual square and changes places.
                { transform: `translateX(${(start - c) * 100}%)` },
                { transform: `translateX(${(start - c) * 100}%) translateY(-14%)`, offset: 0.3 },
                { transform: 'translateX(0)' },
              ]
            : march
              ? [{ transform: 'translateY(160%)' }, { transform: 'translateY(0)' }]
              : [
                  { transform: 'translateY(-55%) scale(1.22)' },
                  { transform: 'translateY(0) scale(0.95)', offset: 0.72 },
                  { transform: 'translateY(0) scale(1)' },
                ],
          { duration: start !== undefined ? 620 : march ? 380 : 340, delay: start !== undefined ? 160 : delay, easing: OUT, fill: 'backwards', composite: 'add' }),
        )
      }
    },

    /**
     * Play one move. `glide` is how long chessground needs to carry the piece
     * (0 when it was dropped by hand), so contact effects land with it.
     */
    move(ev, { glide = 180, variant, check, hue, trailed = true, quick = false }) {
      if (!on()) return
      const land = glide * 0.72
      const lands = ev.drop ? ev.to : ev.lands
      const dir = ev.drop ? [0, 0] : [col(ev.to) - col(ev.from), row(ev.to) - row(ev.from)]
      const mover = lands && pieceAt(lands)

      if (ev.blast) return blast(ev, land)

      if (ev.drop) {
        add(mover, [{ transform: 'translateY(-70%) scale(1.35)' }, { transform: 'translateY(0) scale(0.94)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 300, easing: OUT })
        ring(ev.to, hue || '#d946ef', { delay: 170, to: 1.7 })
      } else if (glide) {
        // Lift while travelling: heavier pieces rise less and land harder.
        const lift = { pawn: 0.1, knight: 0.2, bishop: 0.12, rook: 0.09, queen: 0.12, king: 0.08 }[ev.piece.role] || 0.1
        add(mover, [{ transform: 'scale(1)' }, { transform: `scale(${1 + lift})`, offset: 0.45 }, { transform: 'scale(0.96)', offset: 0.86 }, { transform: 'scale(1)' }], { duration: glide * 1.35, easing: 'ease-in-out' })
        if (trailed && !quick) trail(ev.from, ev.to, glide, ev.capture ? '#fb7185' : undefined)
      } else {
        add(mover, [{ transform: 'scale(1.1)' }, { transform: 'scale(0.96)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 170, easing: 'ease-out' })
      }
      if (ev.castle) {
        ring(lands, '#f6b23c', { delay: land, to: 1.6 })
      }

      if (ev.capture) {
        const taken = ev.lost.find(l => l.key === ev.capture) || ev.lost[0]
        if (taken) {
          const heavy = { queen: 1.5, rook: 1.2 }[taken.piece.role] || 1
          knock(taken.key, taken.piece, dir, land, variant === 'antichess')
          burst(taken.key, TONE[taken.piece.color], { delay: land, count: quick ? 5 : Math.round(9 * heavy), reach: 0.9 * heavy, lean: [dir[0] ? Math.sign(dir[0]) * 0.25 : 0, dir[1] ? Math.sign(dir[1]) * 0.25 : 0] })
          ring(taken.key, '#fb7185', { delay: land, to: 1.35 * heavy })
        }
      }

      if (ev.promotion) {
        play(spawn(under, 'gb-beam', lands, { size: 0.9, h: 2.6, dy: row(lands) > 3 ? -0.8 : 0.8, color: '#f6b23c' }),
          [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 0.85, offset: 0.35 }, { transform: 'scaleY(1)', opacity: 0 }],
          { duration: 800, delay: land, easing: OUT, fill: 'backwards' }, true)
        burst(lands, GOLD, { delay: land, count: 14, reach: 1.5, duration: 720, cls: 'gb-dot', size: 0.09 })
        add(mover, [{ transform: 'scale(0.4)' }, { transform: 'scale(1.18)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 420, delay: land, easing: OUT })
      }

      if (check) api.check(check, land)
    },

    /** The king feels it: a jolt, and a ring closing in on him. */
    check(key, delay = 0) {
      if (!on()) return
      add(pieceAt(key), [0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}%)` })), { duration: 360, delay })
      play(spawn(over, 'gb-ring', key, { color: '#f43f5e' }),
        [{ transform: 'scale(2.3)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.6 }, { transform: 'scale(0.95)', opacity: 0 }],
        { duration: 480, delay, easing: 'ease-out', fill: 'backwards' }, true)
    },

    /** Three-check: the count jumps out of the king's square. */
    count(key, n) {
      if (!on()) return
      const el = spawn(over, 'gb-count', key, { size: 1.6 })
      el.textContent = `${n} / 3`
      play(el, [{ transform: 'scale(0.4)', opacity: 0 }, { transform: 'scale(1.7)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.7)', opacity: 1, offset: 0.65 }, { transform: 'scale(2.2)', opacity: 0 }],
        { duration: 950, easing: OUT }, true)
    },

    /** Puzzle feedback on one square. */
    /** A right move. `big` ends a puzzle; `streak` makes a run of them gold. */
    good(key, big = false, streak = 0) {
      if (!on()) return
      const side = big && ['white', 'black'].find(c => pieceAt(key)?.classList.contains(c))
      if (side) { wave(key, streak >= 3 ? '#f6b23c' : '#34d399', side, 60); if (streak >= 3) confetti() }
      ring(key, '#34d399', { to: big ? 2.6 : 1.5, duration: big ? 700 : 420, layer: over })
      burst(key, ['#34d399', '#a7f3d0', '#f6b23c'], { count: big ? 18 : 8, reach: big ? 2 : 1, duration: big ? 800 : 460, cls: 'gb-dot', size: 0.09 })
    },
    bad(key) {
      if (!on()) return
      ring(key, '#f43f5e', { to: 1.2, layer: over })
      play(frame, [0, -5, 5, -3, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 300 })
    },

    /**
     * The end of the game. `fallen` is the losing king's square (it topples),
     * `winner` the side that salutes, `kings` both kings for a draw. `quiet`
     * only lays the king down: the visitor has seen the rest before.
     */
    finale({ kind, fallen, winner, kings = [], cheer = false, from, quiet = false }) {
      held?.cancel(); held = null
      const king = fallen && pieceAt(fallen)
      if (king && kind !== 'blast') {
        const side = col(fallen) > 3 ? -1 : 1
        const lie = [
          { transform: 'rotate(0deg)', easing: 'ease-in' },
          { transform: `translate(${side * 10}%, 14%) rotate(${side * 88}deg)`, offset: 0.55, easing: 'ease-out' },
          { transform: `translate(${side * 10}%, 11%) rotate(${side * 74}deg)`, offset: 0.74, easing: 'ease-in' },
          { transform: `translate(${side * 10}%, 14%) rotate(${side * 88}deg)` },
        ]
        // Held after the fall: a lost king stays down, also without motion.
        const slow = on() && !quiet
        held = king.animate(lie, { duration: slow ? 780 : 1, delay: slow ? 260 : 0, fill: 'forwards', composite: 'add' })
      }
      if (!on() || quiet) return
      const tone = kind === 'draw' ? '#cbd5e1' : cheer ? '#f6b23c' : '#f43f5e'
      const centre = from || fallen || kings[0]
      if (kind === 'draw') {
        for (const key of kings) {
          ring(key, tone, { to: 2.2, duration: 1000, delay: 120, layer: over })
          add(pieceAt(key), [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-13deg)', offset: 0.4 }, { transform: 'rotate(0deg)' }], { duration: 900, delay: 120, easing: 'ease-in-out' })
        }
      } else if (centre) {
        wave(centre, tone, winner, 200)
      }
      if (cheer) confetti()
    },
  }

  // One wave over the whole board, starting where it was decided. The pieces
  // of the side that did it hop as the wave passes under them.
  function wave(centre, color, side, delay) {
    play(spawn(under, 'gb-sweep', centre, { size: 22, color }),
      [{ transform: 'scale(0.02)', opacity: 1 }, { transform: 'scale(1)', opacity: 0.25 }],
      { duration: 1100, delay, easing: 'cubic-bezier(0.3, 0.1, 0.3, 1)', fill: 'backwards' }, true)
    for (const el of board()?.children || []) {
      if (el.tagName !== 'PIECE' || !side || !el.classList.contains(side)) continue
      const d = Math.hypot(col(el.cgKey) - col(centre), row(el.cgKey) - row(centre))
      add(el, [{ transform: 'translateY(0)' }, { transform: 'translateY(-17%) scale(1.05)', offset: 0.4 }, { transform: 'translateY(0)' }], { duration: 420, delay: delay + 40 + d * 95, easing: 'ease-in-out' })
    }
  }

  // Atomic: the 3×3 goes up, and everything that stood there flies out.
  function blast(ev, delay) {
    play(spawn(over, 'gb-fire', ev.to, { size: 3.3 }),
      [{ transform: 'scale(0.1)', opacity: 1 }, { transform: 'scale(0.95)', opacity: 1, offset: 0.35 }, { transform: 'scale(1.12)', opacity: 0 }],
      { duration: 560, delay, easing: OUT, fill: 'backwards' }, true)
    ring(ev.to, '#ffd166', { from: 0.5, to: 5.4, duration: 620, delay, layer: over })
    burst(ev.to, ['#fff7d6', '#ffd166', '#fb923c', '#ef4444'], { count: 20, reach: 2.5, duration: 700, delay, size: 0.13 })
    for (const { key, piece } of [...ev.lost, { key: ev.to, piece: ev.piece }]) {
      const x = col(key) - col(ev.to) || (Math.random() - 0.5)
      const y = row(key) - row(ev.to) || (Math.random() - 0.5)
      const len = Math.hypot(x, y)
      play(spawn(over, `gb-piece ${piece.role} ${piece.color}`, key), [
        { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1 },
        { transform: `translate(${(x / len) * 230}%, ${(y / len) * 230}%) rotate(${(x > 0 ? 1 : -1) * 280}deg) scale(0.35)`, opacity: 0 },
      ], { duration: 640, delay, easing: 'cubic-bezier(0.1, 0.7, 0.4, 1)', fill: 'backwards' }, true)
    }
    play(frame, [0, -7, 6, -4, 3, 0].map((x, i) => ({ transform: `translate(${x}px, ${i % 2 ? 4 : -2}px)` })), { duration: 340, delay })
  }

  function confetti() {
    for (let i = 0; i < 34; i++) {
      const el = document.createElement('i')
      el.className = 'gb-shard'
      el.style.cssText = `left:${Math.random() * 98}%;top:-3%;width:1.4%;height:2.4%`
      el.style.setProperty('--c', GOLD[i % GOLD.length])
      over.appendChild(el)
      play(el, [
        { transform: 'translate(0, 0) rotate(0deg)', opacity: 0 },
        { opacity: 1, offset: 0.05 },
        { transform: `translate(${(Math.random() - 0.5) * 900}%, 3900%) rotate(${600 - Math.random() * 1200}deg)`, opacity: 0.1 },
      ], { duration: 1500 + Math.random() * 1100, delay: 350 + Math.random() * 450, easing: 'cubic-bezier(0.2, 0.4, 0.6, 1)', fill: 'backwards' }, true)
    }
  }

  // Which usual file each shuffled back-rank piece came from.
  function classicalFiles(nodes) {
    const home = { rook: [0, 7], knight: [1, 6], bishop: [2, 5], queen: [3], king: [4] }
    const out = new Map()
    for (const color of ['white', 'black']) {
      const left = Object.fromEntries(Object.entries(home).map(([r, f]) => [r, white() ? [...f] : f.map(x => 7 - x).sort((a, b) => a - b)]))
      nodes.filter(el => el.classList.contains(color) && !el.classList.contains('pawn'))
        .sort((a, b) => col(a.cgKey) - col(b.cgKey))
        .forEach(el => {
          const role = Object.keys(home).find(r => el.classList.contains(r))
          const f = left[role]?.shift()
          if (f !== undefined) out.set(el, f)
        })
    }
    return out
  }

  return api
}
