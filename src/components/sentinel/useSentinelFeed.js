// Aggregates the worker's throttled `event` stream (max ~8/s) into
// render-ready stats shared by the Upload and Live tabs: the latest
// event (telemetry + boxes), a 60-sample people-count series for the
// sparkline, the unique recognised names, and a capped alert timeline.
//
// Lives at page level so the stats strip under the tabs keeps its data
// when a tab re-renders; reset() runs whenever a new session starts.

import { useCallback, useRef, useState } from 'react'

const MAX_SAMPLES = 60
const MAX_ALERTS = 120

export default function useSentinelFeed() {
  const [last, setLast] = useState(null)
  const [series, setSeries] = useState([])
  const [names, setNames] = useState([])
  const [alerts, setAlerts] = useState([])
  const [lastAlertAt, setLastAlertAt] = useState(0)
  const namesRef = useRef(new Set())

  const ingest = useCallback((ev) => {
    if (!ev || ev.t !== 'event') return
    setLast(ev)
    setSeries(prev => [...prev.slice(-(MAX_SAMPLES - 1)), { pts: ev.pts || 0, count: ev.people?.count ?? 0 }])

    const incoming = []
    for (const f of ev.faces || []) if (f?.name) incoming.push(f.name)
    for (const t of ev.people?.tracks || []) if (t?.name) incoming.push(t.name)
    let changed = false
    for (const n of incoming) {
      if (!namesRef.current.has(n)) { namesRef.current.add(n); changed = true }
    }
    if (changed) setNames([...namesRef.current])

    if (ev.alerts?.length) {
      setAlerts(prev => [
        ...ev.alerts.map(a => ({ ...a, pts: ev.pts || 0 })),
        ...prev,
      ].slice(0, MAX_ALERTS))
      setLastAlertAt(Date.now())
    }
  }, [])

  const reset = useCallback(() => {
    namesRef.current = new Set()
    setLast(null)
    setSeries([])
    setNames([])
    setAlerts([])
    setLastAlertAt(0)
  }, [])

  return { last, series, names, alerts, lastAlertAt, ingest, reset }
}
