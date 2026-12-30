// The large still pictures behind a game that changes its place or its hour on
// the way. The next one is painted while this one is played, a little each
// frame, and the two fade into each other.
//
//   const scenes = makeScenes(canvas, view, { slow, paint })
//     slow(n)              paintSlowly() from noise.js: the dear part of picture n
//     paint(g, n, made)    all of picture n, in the units of the game
//   scenes.show(n, then)   n is wanted now, `then` comes after it; each frame
//   scenes.move(gone, busy)     frames gone; `busy` works ahead on `then`
//   scenes.draw(ctx)       scenes.forget()  after a new size of the stage
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const FADE = 70, MS = 1.5

export default function makeScenes(canvas, view, { slow, paint }) {
  let now = null, old = null, next = null, faded = 1
  const make = (n, made) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), kx = canvas.width / view.w, ky = canvas.height / view.h
    c.width = canvas.width
    c.height = canvas.height
    g.setTransform(kx, 0, 0, ky, -view.left * kx, -view.top * ky)
    g.imageSmoothingQuality = 'high'
    paint(g, n, made)
    return { n, c }
  }
  return {
    get n() { return now?.n },
    forget() { now = old = next = null; faded = 1 },
    show(n, then) {
      if (now?.n !== n) {
        old = now
        faded = calm.matches || !now ? 1 : 0
        now = next?.n === n && next.c ? next : make(n, slow(n).go())
        next = null
      }
      if (then !== n && next?.n !== then) next = { n: then, job: slow(then) }
    },
    move(gone, busy) {
      faded = Math.min(1, faded + gone / FADE)
      if (faded === 1) old = null
      const made = busy && next?.job?.go(MS)
      if (made) next = make(next.n, made)
    },
    draw(ctx) {
      ctx.drawImage(now.c, view.left, view.top, view.w, view.h)
      if (!old) return
      ctx.globalAlpha = 1 - faded
      ctx.drawImage(old.c, view.left, view.top, view.w, view.h)
      ctx.globalAlpha = 1
    },
  }
}
