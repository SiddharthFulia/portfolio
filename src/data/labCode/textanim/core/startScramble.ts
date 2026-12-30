const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*'
const random = () => CHARS[Math.floor(Math.random() * CHARS.length)]

// Calls show(letters, solved) every `pace` ms: the first `solved` letters are right, the
// others random. Each letter takes three ticks. Returns a function that ends it early.
export function startScramble(text: string, pace: number, show: (letters: string[], solved: number) => void) {
  const right = [...text]
  let ticks = matchMedia('(prefers-reduced-motion: reduce)').matches ? right.length * 3 : 0

  function tick() {
    const solved = Math.floor(ticks++ / 3)
    show(right.map((letter, i) => (i < solved || letter === ' ' ? letter : random())), solved)
    if (solved >= right.length) clearInterval(timer)
  }

  const timer = setInterval(tick, pace)
  tick()
  return () => clearInterval(timer)
}
