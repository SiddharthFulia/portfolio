// What the library says about a model, in plain words.
const MAKERS = { 'shap-e': 'Shap-E', tripo: 'TripoSR', trellis: 'TRELLIS', 'trellis-v2': 'TRELLIS v2', hunyuan3d: 'Hunyuan3D' }
export const makerOf = (row) => MAKERS[row.model] || row.model || 'my graphics card'

export const isLive = (row) => row.status === 'queued' || row.status === 'processing'

export const dayOf = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '')
export const momentOf = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '')

export function sizeOf(bytes) {
  if (!bytes) return ''
  const mb = bytes / (1024 * 1024)
  return mb < 1 ? `${(bytes / 1024).toFixed(0)} KB` : `${mb.toFixed(1)} MB`
}

export function lastedFor(ms) {
  if (!ms) return ''
  const s = Math.round(ms / 1000)
  return s < 90 ? `${s} seconds` : `${Math.round(s / 60)} minutes`
}

// The worker sends its own error text. That stays readable in the details.
const REASONS = [
  [/missing prompt/i, 'It came without words to work from.'],
  [/deps missing|pip install|No module named/i, 'This engine is not set up on my PC.'],
  [/out of memory|CUDA|\bOOM\b/i, 'The graphics card ran out of memory. Fewer triangles or a smaller texture may help.'],
  [/upload|cloudinary/i, 'The model was made, but it could not be stored.'],
  [/flux|generate-image/i, 'The picture it starts from could not be made.'],
  [/time.?out|timed out|stale|lost|offline|restart|interrupt/i, 'My PC stopped before it was finished.'],
]
export const whyFailed = (error) => REASONS.find(([sign]) => sign.test(error || ''))?.[1] || 'The engine gave up on this one. Other words may work.'

/** What a waiting model waits for. `rows` are the others that are known, `worker` and `pcOn` from useWorkerStatus(). */
export function waitsFor(row, rows, worker, pcOn = false) {
  if (worker === 'offline') return pcOn ? 'Starts when its program runs' : 'Starts when my PC is on'
  const ahead = rows.filter((r) => r.jobId !== row.jobId && (r.status === 'processing' || (r.status === 'queued' && r.createdAt < row.createdAt))).length
  return ahead ? `Waits for ${ahead === 1 ? 'one other model' : `${ahead} other models`}` : 'Next in line'
}

// The worker reports in its own words. A visitor wants to know what is happening.
const STEPS = [
  [/upload/i, 'Putting it on the wall'],
  [/flux|image ready|picture/i, 'Drawing a picture to start from'],
  [/sampl|latent|denois/i, 'Shaping the form'],
  [/extract|decod|mesh|textur|bak/i, 'Building the surface'],
  [/load|weights|download/i, 'Loading the engine'],
  [/picked up|model=|start/i, 'Getting ready'],
]
export const stepOf = (message) => STEPS.find(([sign]) => sign.test(message || ''))?.[1] || message || 'Working on it'
