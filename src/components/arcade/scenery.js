// Small pieces of landscape that several canvas games share.

// The same "random" number (0 to 1) for the same n: scenery needs no memory.
export const pick = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }

// v brought into 0 to span, also below zero: for things that come round again.
export const wrap = (v, span) => ((v % span) + span) % span

// Between two colours, '#rrggbb' each.
export function blend(a, b, t) {
  const part = (at) => {
    const p = parseInt(a.slice(at, at + 2), 16), q = parseInt(b.slice(at, at + 2), 16)
    return Math.round(p + (q - p) * t)
  }
  return `rgb(${part(1)},${part(3)},${part(5)})`
}
