// events.jsonl loader + pts index (CONTRACT §8 file format, §9 API).
//
// `buildEventsIndex` is pure (no fetch, no DOM) so the node selftest can
// exercise the binary search without a browser.

const NEAREST_TOLERANCE_MS = 250
const MAX_CHART_POINTS = 600

export function buildEventsIndex(text) {
  const all = []
  for (const line of String(text || '').split('\n')) {
    const s = line.trim()
    if (!s) continue
    try {
      const ev = JSON.parse(s)
      if (ev && typeof ev.pts === 'number') all.push(ev)
    } catch { /* tolerate a torn final line from a mid-write upload */ }
  }
  all.sort((a, b) => a.pts - b.pts)

  // Index of the last event with pts ≤ target, or -1.
  function floorIndex(ptsMs) {
    let lo = 0
    let hi = all.length - 1
    let best = -1
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      if (all[mid].pts <= ptsMs) {
        best = mid
        lo = mid + 1
      } else {
        hi = mid - 1
      }
    }
    return best
  }

  function at(ptsMs) {
    if (!all.length) return null
    const i = floorIndex(ptsMs)
    if (i >= 0) return all[i]
    // Nothing at-or-before — the first event still counts if it's close
    // enough (video often starts a beat before the first analyzed frame).
    return all[0].pts - ptsMs <= NEAREST_TOLERANCE_MS ? all[0] : null
  }

  // Events with fromPts ≤ pts ≤ toPts — overlay trails query this window.
  function range(fromPts, toPts) {
    if (!all.length || toPts < fromPts) return []
    let lo = floorIndex(fromPts - 1) + 1
    const hi = floorIndex(toPts)
    if (hi < lo) return []
    return all.slice(lo, hi + 1)
  }

  const alerts = []
  for (const ev of all) {
    for (const a of ev.alerts || []) {
      alerts.push({ pts: ev.pts, type: a.type, conf: a.conf })
    }
  }

  // People-count series for charts, max-pooled so peaks survive the
  // downsample to ≤600 points.
  const raw = all.map((ev) => ({ pts: ev.pts, count: ev.people?.count ?? 0 }))
  let counts = raw
  if (raw.length > MAX_CHART_POINTS) {
    const bucket = Math.ceil(raw.length / MAX_CHART_POINTS)
    counts = []
    for (let i = 0; i < raw.length; i += bucket) {
      let best = raw[i]
      for (let j = i + 1; j < Math.min(i + bucket, raw.length); j++) {
        if (raw[j].count > best.count) best = raw[j]
      }
      counts.push(best)
    }
  }

  return { all, at, range, alerts, counts }
}

export async function loadEvents(eventsUrl) {
  const res = await fetch(eventsUrl)
  if (!res.ok) throw new Error(`Events fetch failed: ${res.status}`)
  return buildEventsIndex(await res.text())
}
