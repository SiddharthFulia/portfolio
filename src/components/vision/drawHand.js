// The 21 points of a hand as a skeleton, on the camera and on the example.
export const HAND_BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4],          // thumb
  [0, 5], [5, 6], [6, 7], [7, 8],          // index
  [5, 9], [9, 10], [10, 11], [11, 12],     // middle
  [9, 13], [13, 14], [14, 15], [15, 16],   // ring
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],  // pinky + palm
]
const TIPS = [4, 8, 12, 16, 20]

/** pts: [{x, y}] from 0 to 1. upTo: how much of every bone and point is there yet, 0 to 1.
    only: the number of one finger to bring out, thumb 0 to pinky 4. */
export function drawHand(ctx, pts, pal, { pinch = false, upTo = 1, only = -1 } = {}) {
  const { width: W, height: H } = ctx.canvas
  const u = W / 1280
  // Every finger grows from the wrist outwards.
  const part = (n) => Math.min(1, Math.max(0, upTo * 1.8 - ((n - 1) % 4) * 0.2))
  const finger = (i) => (i ? Math.floor((i - 1) / 4) : -1)
  const path = new Path2D()
  ctx.save()
  if (only >= 0) ctx.globalAlpha = 0.28
  for (const [a, b] of HAND_BONES) {
    const k = upTo < 1 ? part(b) : 1
    if (!k) continue
    path.moveTo(pts[a].x * W, pts[a].y * H)
    path.lineTo((pts[a].x + (pts[b].x - pts[a].x) * k) * W, (pts[a].y + (pts[b].y - pts[a].y) * k) * H)
  }
  ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgba(6, 8, 12, 0.5)'; ctx.lineWidth = 9 * u; ctx.stroke(path)
  ctx.strokeStyle = pinch ? pal.pinch : pal.bone; ctx.lineWidth = 4.5 * u; ctx.stroke(path)
  if (only >= 0) {
    ctx.globalAlpha = 1
    ctx.beginPath()
    for (let i = only * 4 + 1; i < only * 4 + 5; i++) ctx.lineTo(pts[i].x * W, pts[i].y * H)
    ctx.strokeStyle = 'rgba(6, 8, 12, 0.6)'; ctx.lineWidth = 16 * u; ctx.stroke()
    ctx.strokeStyle = pal.tips[only]; ctx.lineWidth = 9 * u; ctx.stroke()
  }
  pts.forEach((p, i) => {
    ctx.globalAlpha = only < 0 || finger(i) === only ? 1 : 0.28
    const k = upTo < 1 && i ? part(i) : 1
    if (k < 1) return
    const tip = TIPS.indexOf(i)
    ctx.beginPath(); ctx.arc(p.x * W, p.y * H, (tip < 0 ? 6 : 11) * u, 0, Math.PI * 2)
    ctx.fillStyle = tip < 0 ? pal.joint : pal.tips[tip]; ctx.fill()
    ctx.strokeStyle = 'rgba(6, 8, 12, 0.6)'; ctx.lineWidth = 2 * u; ctx.stroke()
  })
  ctx.restore()
}
