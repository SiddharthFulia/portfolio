// Where everything in the station hall stands, in CSS pixels of the stage. The
// painters, the flaps and the buttons all read this one plan.
//
//   machine { x, y, w, h, rim, key, say, act }   the ticket machine; key, say and
//                                   act are the heights of a key, the slip of
//                                   paper and the row of buttons under the keys
//   board { x, y, w, h, head, pad, gap, side, tw, th }   the case with the flaps
//   rows                            how many rows of flaps there are
//   tile(row, col), small(col)      a flap of the board, one of the hidden word
//   arch { x, half, crown, ground } the opening to the platform
//   clock { x, y, r }, or null where there is no room for one
import { COLS } from './engine.js'

const clamp = (v, least, most) => Math.max(least, Math.min(most, v))

export function places(w, h, rows) {
  // The machine stands beside the board only where both have room: it takes 300 px itself.
  const wide = w > h * 1.1 && w >= 520, rim = clamp(Math.min(w, h) * 0.02, 6, 16), edge = clamp(w * 0.02, 5, 26)
  // Under 320 px the keys give some of their height to the board, or it would have no room at all.
  const low = h < 320, key = clamp(h * (wide ? 0.086 : 0.084), low ? 34 : 44, 68), say = clamp(h * 0.076, low ? 26 : 32, 58), act = clamp(h * 0.07, low ? 34 : 44, 52)
  const mw = wide ? clamp(w * 0.44, 300, 640) : Math.min(w, 620), mh = say + 3 * key + act + rim * 2.6
  const machine = { x: wide ? w - mw - edge : (w - mw) / 2, y: wide ? h - mh - clamp(h * 0.045, 4, 38) : h - mh, w: mw, h: mh, rim, key, say, act }

  const right = wide ? machine.x : w, top = wide ? clamp(h * 0.04, 4, 32) : clamp(h * 0.012, 4, 14), room = (wide ? h - clamp(h * 0.045, 4, 38) : machine.y - clamp(h * 0.014, 5, 14)) - top
  const head = clamp(room * 0.088, low ? 20 : 24, 64), pad = clamp(room * 0.02, 4, 15), gap = clamp(room * 0.011, 3, 9)
  const flaps = (halves) => {
    // While the page is still being laid out there may be less room than none: a flap keeps a size all the same.
    const lines = Math.ceil(rows / halves), high = Math.max(12, (room - head - 2 * pad - (lines - 1) * gap) / lines), side = clamp(high * 0.44, 20, halves > 1 ? 20 : 46)
    // Low flaps are wide ones: a letter and its sign keep room beside each other.
    const tw = Math.max(10, Math.min(high * clamp(1.9 - high / 48, 0.96, 1.45), ((right - 2 * edge - 2 * pad) / halves - 2 * side - 4 * gap) / COLS))
    return { halves, lines, side, tw, th: Math.min(high, tw * 1.25) }
  }
  // Where the rows would get too low to be read, they stand in two halves side by side.
  const one = flaps(1), { halves, lines, side, tw, th } = one.th < 18 ? flaps(2) : one
  const block = COLS * tw + 4 * gap + 2 * side, bw = halves * block + 2 * pad, bh = head + 2 * pad + lines * th + (lines - 1) * gap
  const board = { x: (right - bw) / 2, y: top + (room - bh) * 0.4, w: bw, h: bh, head, pad, gap, side, tw, th }
  const sh = head * 0.72, sw = sh * 0.8, sgap = Math.max(2, gap * 0.5), from = board.x + bw - pad - side - 5 * sw - 4 * sgap

  return {
    w, h, wide, rows, machine, board,
    tile: (r, c) => ({ x: board.x + pad + Math.floor(r / lines) * block + side + c * (tw + gap), y: board.y + head + pad + (r % lines) * (th + gap), w: tw, h: th }),
    small: (c) => ({ x: from + c * (sw + sgap), y: board.y + (head - sh) / 2 + pad * 0.3, w: sw, h: sh }),
    arch: wide ? { x: machine.x + mw / 2, half: mw / 2 + edge * 0.4, crown: h * 0.05, ground: machine.y - h * 0.01 } : { x: w / 2, half: w * 0.47, crown: -h * 0.05, ground: machine.y - 2 },
    clock: wide && machine.y > 210 ? { x: machine.x + mw * 0.5, y: machine.y * 0.37, r: machine.y * 0.135 } : null,
  }
}
