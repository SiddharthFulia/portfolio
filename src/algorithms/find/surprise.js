// One question by chance: one that isn't solved yet as long as there is one, and not
// the same twice in a row.
let before = null
export function surprise(list, solved = {}) {
  const open = list.filter((p) => !solved[p.slug]), from = open.length ? open : list
  const others = from.length > 1 ? from.filter((p) => p.slug !== before) : from
  const one = others[Math.floor(Math.random() * others.length)] ?? null
  before = one?.slug ?? null
  return one
}
