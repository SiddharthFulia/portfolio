// How far a render is: { pct, step }. pct is null when the job does not say.
// Workers send steps, or name them in their message; else the time counts.
export function progressOf(job) {
  const named = /step\s+(\d+)\s*\/\s*(\d+)/i.exec(job.progressMessage || '')
  const at = job.progressTotal ? Number(job.progressStep) || 0 : Number(named?.[1])
  const all = Number(job.progressTotal || named?.[2])
  if (all > 0) return { pct: Math.min(99, Math.round((at / all) * 100)), step: `Step ${at} of ${all}` }
  if (job.progress > 0) return { pct: Math.min(99, Math.round(job.progress)), step: '' }
  const ran = job.startedAt ? (Date.now() - new Date(job.startedAt)) / 1000 : 0
  if (ran > 0 && job.estimatedSeconds > 0) return { pct: Math.min(99, Math.round((ran / job.estimatedSeconds) * 100)), step: '' }
  return { pct: null, step: '' }
}
