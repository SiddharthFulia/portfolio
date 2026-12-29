// Builds the grains in a worker so the page never waits for them. If the
// browser refuses the worker, the same code runs on the main thread.
export default function loadGrains(n) {
  let worker
  const inWorker = new Promise((resolve, reject) => {
    worker = new Worker(new URL('./grains.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = (e) => resolve(e.data)
    worker.onerror = reject
    worker.postMessage(n)
  })
  return inWorker
    .catch(() => import('./buildGrains').then((m) => m.default(n)))
    .finally(() => worker?.terminate())
}
