// The model behind one door, wherever it runs:
//   const finder = await openFinder(2)
//   const { found, light } = await finder.look(video, t)
//   finder.close()

// Half or a third of a large picture, which averages the grain away; browsers
// scale a video coarsely, so any other size would keep it.
function smaller(video) {
  const { videoWidth: w, videoHeight: h } = video, part = Math.max(1, Math.floor(Math.max(w, h) / 640))
  return part === 1 ? createImageBitmap(video) : createImageBitmap(video, { resizeWidth: Math.round(w / part), resizeHeight: Math.round(h / part) })
}

async function inWorker(hands, onPart) {
  const worker = new Worker(new URL('./hands.worker.js', import.meta.url), { type: 'module' })
  let got
  worker.onmessage = ({ data }) => (data.part === undefined ? got?.(data) : onPart?.(data.part))
  worker.onerror = (e) => { e.preventDefault(); got?.({ failed: e.message || 'worker' }) }
  const answer = (message, transfer) => new Promise((done, fail) => {
    got = (data) => (data.failed ? fail(new Error(data.failed)) : done(data))
    worker.postMessage(message, transfer)
  })
  const { ready } = await answer({ open: { hands } }).catch((e) => { worker.terminate(); throw e })
  return {
    on: `worker, ${ready}`,
    async look(video, t) {
      const picture = await smaller(video)
      return answer({ picture, t }, [picture])
    },
    close: () => worker.terminate(),
  }
}

async function onPage(hands, onPart) {
  const { openModel } = await import('./model.js')
  const model = await openModel({ hands, asModule: false, onPart })
  return {
    on: `page, ${model.on}`,
    async look(video, t) {
      const picture = await smaller(video)
      try { return model.look(picture, t) } finally { picture.close() }
    },
    close: () => model.close(),
  }
}

export const openFinder = (hands, onPart) => (typeof OffscreenCanvas === 'undefined'
  ? onPage(hands, onPart)
  : inWorker(hands, onPart).catch(() => onPage(hands, onPart)))
