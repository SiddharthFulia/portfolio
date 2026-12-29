// A random number below n that has not come up yet for this game and level.
// Once all of them have, it starts over, but never with the one just played.
const memory = {} // used when storage is blocked

export default function pickFresh(slug, mode, n, random = Math.random) {
  const key = `codex.${slug}.seen.${mode}`
  let seen = memory[key] ?? []
  try { seen = JSON.parse(localStorage.getItem(key)) ?? seen } catch { /* private mode */ }
  if (seen.length >= n) seen = seen.slice(-1)
  const left = Array.from({ length: n }, (_, i) => i).filter((i) => !seen.includes(i))
  const pick = left[Math.floor(random() * left.length)]
  memory[key] = [...seen, pick]
  try { localStorage.setItem(key, JSON.stringify(memory[key])) } catch { /* private mode */ }
  return pick
}
