/**
 * A head in parts of the picture: x and y say where its name goes; brow is how
 * low the name of somebody else may come there, half is how wide the face is.
 */
export default function headAt(v, camera, x, y, z) {
  const seen = (dx, dy) => { v.set(x + dx, y + dy, z).project(camera); return [(v.x + 1) / 2, (1 - v.y) / 2] }
  const [px, py] = seen(0, 0)
  return { x: px, y: py, brow: seen(0, -0.25)[1], half: seen(0.2, 0)[0] - px }
}
