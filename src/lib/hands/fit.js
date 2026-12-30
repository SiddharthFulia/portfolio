// From a point of the camera picture (0 to 1) to CSS pixels of the box that
// shows it. With object-fit: cover a part of the picture is cut away, so
// "x times width" is only right when both have the same shape.
//
//   const at = onto(stage, video)      // again whenever the box or the camera changes
//   const { x, y } = at(hand.points[8])
export function onto(box, video, fit = 'cover') {
  const W = box.clientWidth ?? box.width, H = box.clientHeight ?? box.height
  const w = video.videoWidth || video.width || W, h = video.videoHeight || video.height || H
  const k = fit === 'contain' ? Math.min(W / w, H / h) : Math.max(W / w, H / h)
  const left = (W - w * k) / 2, top = (H - h * k) / 2
  return (p) => ({ x: left + p.x * w * k, y: top + p.y * h * k })
}
