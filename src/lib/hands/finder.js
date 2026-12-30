// The model behind one door, wherever it runs:
//   const finder = await openFinder(2)
//   const { found, light } = await finder.look(video, t)
//   finder.close()
const SIDE = 640      // the longer side of the picture the model gets

const smaller = (video) => {
  const k = Math.min(1, SIDE / Math.max(video.videoWidth, video.videoHeight))
  return createImageBitmap(video, { resizeWidth: Math.round(video.videoWidth * k), resizeHeight: Math.round(video.videoHeight * k), resizeQuality: 'medium' })
}

async function inWorker(hands, onPart) {
  const worker = new Worker(new URL('./hands.worker.js', import.meta.url), { type: 'module' })
  let got
  worker.onmessage = ({ data }) => (data.part === undefined ? got?.(data) : onPart?.(data.part))
  worker.onerror = (e) => { e.preventDefault(); got?.({ failed: e.message || 'worker' }) }
  const answer = (message, transfer) => new Promise((done) => { got = done; worker.postMessage(message, transfer) })
  const first = await answer({ open: { hands } })
  if (first.failed) { worker.terminate(); throw new Error(first.failed) }
  return {
    on: `worker, ${first.ready}`,
    async look(video, t) {
      const picture = await smaller(video)
      return answer({ picture, t }, [picture])
    },
    close: () => worker.terminate(),
  }
}

async function onPage(hands, onPart) {
  const { lightOf, openModel } = await import('./model')
  const model = await openModel({ hands, asModule: false, onPart })
  let light = 0.5, n = 0
  return {
    on: `page, ${model.on}`,
    async look(video, t) {
      const picture = await smaller(video)
      if (n++ % 10 === 0) light = lightOf(picture)
      try { return { found: model.look(picture, t), light, t } } finally { picture.close() }
    },
    close: () => model.close(),
  }
}

export const openFinder = (hands, onPart) => (typeof OffscreenCanvas === 'undefined'
  ? onPage(hands, onPart)
  : inWorker(hands, onPart).catch(() => onPage(hands, onPart)))
