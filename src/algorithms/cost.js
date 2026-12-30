// What a time such as O((V + E) · log V) means as a power of n. Null when it grows
// faster than any power, or when that cannot be read from it: 2ⁿ, n!, C(n, k), nᵏ.
const UP = { '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6 }
const LOG = 0.12

export function powerOf(time) {
  const t = time.slice(2, -1).replace(/\^(\d+\.\d+)/g, '§$1 ').replace(/\^\((\d+)\/(\d+)\)/g, (_, a, b) => `§${(a / b).toFixed(3)} `)
  if (/!|\^|C\(|[ʰ-ʸᴬ-ᶿⁱⁿ]/.test(t)) return null
  // A bracket becomes the number of its largest part, from the inside out.
  const sum = (x) => Math.max(...x.split('+').map(product))
  const product = (x) => {
    let power = 0
    const take = (what, f) => { x = x.replace(what, (...m) => { power += f(...m); return ' ' }) }
    take(/α ?#[\d.]+#|α/g, () => 0)
    take(/log log ?(#[\d.]+#|[a-zA-Z]+)|(?<=^|\W)log[²³]? ?(#[\d.]+#|[a-zA-Z]+)/g, (all) => (all.startsWith('log log') ? 0 : LOG))
    take(/min ?#([\d.]+)#/g, (_, n) => +n)
    take(/√ ?(?:#([\d.]+)#|[a-zA-Z])/g, (_, n) => (n === undefined ? 0.5 : n / 2))
    take(/(?:#([\d.]+)#|[a-zA-Z])([²³⁴⁵⁶]|§([\d.]+))?/g, (_, n, up, part) => (n === undefined ? 1 : +n) * (part ? +part : UP[up] ?? 1))
    return power
  }
  let x = t.replace(/, */g, '+')
  while (x.includes('(')) x = x.replace(/\(([^()]*)\)/g, (_, y) => `#${sum(y)}#`)
  return sum(x)
}

/** The time of the fastest approach, for the lists. Of two alike, the later one. */
export const bestTime = (approaches) => approaches.reduce((a, b) => ((powerOf(b.time) ?? Infinity) <= (powerOf(a.time) ?? Infinity) ? b : a)).time
