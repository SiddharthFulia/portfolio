// The camera with one word for everything that can go wrong with it.
const WHY = {
  NotAllowedError: 'denied', SecurityError: 'denied',
  NotFoundError: 'none', OverconstrainedError: 'none',
  NotReadableError: 'busy', AbortError: 'busy',
}
export const why = (reason) => Object.assign(new Error(reason), { reason })

/** → { stream, mirrored }. Throws an error with .reason. */
export async function openCamera(facing) {
  if (!navigator.mediaDevices?.getUserMedia) throw why('insecure')
  let stream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } },
    })
  } catch (e) { throw why(WHY[e.name] || 'busy') }
  // A computer has no back camera: asked for one, it gives the one there is.
  const real = stream.getVideoTracks()[0].getSettings().facingMode
  return { stream, mirrored: real ? real !== 'environment' : facing === 'user' || !/mobi|android|iphone|ipad/i.test(navigator.userAgent) }
}

export const closeCamera = (stream) => stream?.getTracks().forEach((t) => t.stop())
