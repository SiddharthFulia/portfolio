// What a time such as O((V + E) · log V) means as a power of n. Null when it grows
// faster than any power.
const POWER = { '²': 2, '³': 3, '⁴': 4 }

export function powerOf(time) {
  const t = time.slice(2, -1)
  if (/!|ⁿ|\^[a-z(]|[ᵏᵐⁿ]/.test(t)) return null
  const term = (x) => {
    let sum = 0
    x = x.replace(/α\([^)]*\)/g, '').replace(/log(²|³)? ?(\([^)]*\)|[a-zA-Z]+)?/g, () => { sum += 0.12; return '' }).replace(/√\(?([a-zA-Z])\)?/g, () => { sum += 0.5; return '' })
    for (const [, letter, up] of x.matchAll(/([a-zA-Z])\w*(²|³|⁴)?/g)) if (letter) sum += POWER[up] ?? 1
    return sum
  }
  const value = (x) => { x = x.replace(/\(([^()]*)\)/g, (_, y) => ` #${value(y).toFixed(3)}# `); return Math.max(...x.split('+').map((q) => { let s = 0; q = q.replace(/#([\d.]+)#(²|³)?/g, (_, n, up) => { s += +n * (POWER[up] ?? 1); return '' }); return s + term(q) })) }
  return value(t.replace(/log ?\(([^()]*)\)/g, 'log n').replace(/√ ?\(?([a-zA-Z])\)?/g, '√$1').replace(/α\([^)]*\)/g, ''))
}

/** The time of the fastest approach, for the lists. Of two alike, the later one. */
export const bestTime = (approaches) => approaches.reduce((a, b) => ((powerOf(b.time) ?? Infinity) <= (powerOf(a.time) ?? Infinity) ? b : a)).time
