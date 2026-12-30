// The mallet of the ship's carpenter, in the units of a hatch. It hits at 0, 0
// with the lower side of its head. `lift` 0 is the blow, 1 is held ready.
export default function mallet(g, lift) {
  g.save()
  g.translate(lift * 15, -20 - lift * 30)
  g.rotate(0.12 + lift * 0.62)
  g.lineJoin = 'round'
  const handle = g.createLinearGradient(0, -6, 0, 7)
  handle.addColorStop(0, '#f3c892'); handle.addColorStop(0.45, '#c78a4c'); handle.addColorStop(1, '#7a451c')
  g.fillStyle = handle; g.strokeStyle = '#4a2610'; g.lineWidth = 1.8
  g.beginPath(); g.moveTo(16, -5.5); g.quadraticCurveTo(60, -4, 96, -7); g.quadraticCurveTo(106, 0, 96, 7.5); g.quadraticCurveTo(60, 4.5, 16, 5.5); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = '#a5323a'
  g.beginPath(); g.moveTo(74, -6); g.lineTo(94, -7.4); g.quadraticCurveTo(103, 0, 94, 7.6); g.lineTo(74, 6); g.closePath(); g.fill()
  g.strokeStyle = 'rgba(255,220,190,0.5)'; g.lineWidth = 1.2
  for (let x = 78; x < 96; x += 5) { g.beginPath(); g.moveTo(x, -6.4); g.lineTo(x + 2, 6.6); g.stroke() }
  const head = g.createLinearGradient(-22, 0, 24, 0)
  head.addColorStop(0, '#ffdcae'); head.addColorStop(0.3, '#dc9f60'); head.addColorStop(0.72, '#a3632f'); head.addColorStop(1, '#6f3b17')
  g.fillStyle = head; g.strokeStyle = '#4a2610'; g.lineWidth = 2
  g.beginPath(); g.moveTo(-19, -31); g.quadraticCurveTo(0, -36, 21, -31); g.quadraticCurveTo(24, 0, 21, 21); g.quadraticCurveTo(0, 27, -19, 21); g.quadraticCurveTo(-23, 0, -19, -31); g.closePath(); g.fill(); g.stroke()
  g.strokeStyle = 'rgba(96,50,20,0.4)'; g.lineWidth = 1.1
  for (const x of [-11, -3, 6, 14]) { g.beginPath(); g.moveTo(x, -30); g.quadraticCurveTo(x + 2.5, -4, x - 0.5, 21); g.stroke() }
  const brass = g.createLinearGradient(-22, 0, 24, 0)
  brass.addColorStop(0, '#fff2bd'); brass.addColorStop(0.35, '#e6b04a'); brass.addColorStop(1, '#8a5718')
  g.fillStyle = brass; g.strokeStyle = '#5a350d'; g.lineWidth = 1.2
  for (const y of [-26, 11]) { g.beginPath(); g.moveTo(-20.6, y); g.quadraticCurveTo(0, y + 5, 22.4, y); g.lineTo(22.6, y + 6); g.quadraticCurveTo(0, y + 11, -20.8, y + 6); g.closePath(); g.fill(); g.stroke() }
  g.restore()
}
