// The model behind one door, wherever it runs:
//   const { ready, close } = openFinder({ hands: 2, also: [] }, onPart)      // close() also while it loads
//   const finder = await ready
//   const { found, light, face, pose } = await finder.look(video, t)

// Half or a third of a large picture, which averages the grain away; browsers
// scale a video coarsely, so any other size would keep it.
function smaller(video) {
  const { videoWidth: w, videoHeight: h } = video, part = Math.max(1, Math.floor(Math.max(w, h) / 640))
  return part === 1 ? createImageBitmap(video) : createImageBitmap(video, { resizeWidth: Math.round(w / part), resizeHeight: Math.round(h / part) })
}

function inWorker(what, onPart) {
  const worker = new Worker(new URL('./hands.worker.js', import.meta.url), { type: 'module' })
  let got
  worker.onmessage = ({ data }) => (data.part === undefined ? got?.(data) : onPart?.(data.part))
  worker.onerror = (e) => { e.preventDefault(); got?.({ failed: e.message || 'worker' }) }
  const answer = (message, transfer) => new Promise((done, fail) => {
    got = (data) => (data.failed ? fail(new Error(data.failed)) : done(data))
    worker.postMessage(message, transfer)
  })
  return {
    close: () => worker.terminate(),
    ready: answer({ open: what }).then(({ ready }) => ({
      on: `worker, ${ready}`,
      async look(video, t) {
        const picture = await smaller(video)
        return answer({ picture, t }, [picture])
      },
    })),
  }
}

function onPage(what, onPart) {
  const model = import('./model.js').then((m) => m.openModel({ ...what, asModule: false, onPart }))
  return {
    close: () => { model.then((m) => m.close(), () => {}) },
    ready: model.then((m) => ({
      on: `page, ${m.on}`,
      async look(video, t) {
        const picture = await smaller(video)
        try { return m.look(picture, t) } finally { picture.close() }
      },
    })),
  }
}

export function openFinder(what, onPart) {
  if (typeof OffscreenCanvas === 'undefined') return onPage(what, onPart)
  let over = false, now = inWorker(what, onPart)
  const ready = now.ready.catch((e) => {
    now.close()
    if (over) throw e
    now = onPage(what, onPart)
    return now.ready
  })
  return { ready, close: () => { over = true; now.close() } }
}
