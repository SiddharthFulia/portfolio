// Sentinel WebSocket client (CONTRACT §1–§3, §9).
//
// One factory covers both browser roles:
//   role "client" → /ws/live-client/:sid   (receives aframe binaries + events)
//   role "camera" → /ws/live-camera/:sid?vault=<jwt>  (sends h264/jpeg frames)
//
// Auto-reconnects with 1s→10s backoff until close() is called explicitly —
// a live session should survive a flaky hotel wifi blip without the page
// having to re-wire anything.

import { ENDPOINTS } from '../../api/endpoints'
import { packFrame, parseFrame } from './framing'

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'

// http://x → ws://x, https://x → wss://x — the 's' carries over for free.
function wsBase() {
  return BE_URL.replace(/^http/, 'ws').replace(/\/+$/, '')
}

const RECONNECT_MIN_MS = 1000
const RECONNECT_MAX_MS = 10000

export function createSentinelSocket({
  sid,
  role = 'client',
  vaultJwt,
  onEvent,
  onFrame,
  onStatus,
  onClose,
} = {}) {
  const path = role === 'camera' ? ENDPOINTS.WS_LIVE_CAMERA : ENDPOINTS.WS_LIVE_CLIENT
  const query = role === 'camera' && vaultJwt
    ? `?vault=${encodeURIComponent(vaultJwt)}`
    : ''
  const url = `${wsBase()}${path}/${encodeURIComponent(sid)}${query}`

  let ws = null
  let closed = false
  let attempt = 0
  let reconnectTimer = null

  function handleMessage(ev) {
    if (ev.data instanceof ArrayBuffer) {
      let frame
      try {
        frame = parseFrame(ev.data)
      } catch {
        return
      }
      const { header, payload } = frame
      // Contract hands clients an ArrayBuffer — slice only the payload
      // span (the view itself is zero-copy; this is the one unavoidable
      // copy to detach from the 4+headerLen prefix).
      const buf = payload.byteOffset === 0 && payload.byteLength === ev.data.byteLength
        ? ev.data
        : ev.data.slice(payload.byteOffset)
      onFrame?.(header, buf)
      return
    }
    let msg
    try {
      msg = JSON.parse(ev.data)
    } catch {
      return
    }
    if (msg?.t === 'worker_status') onStatus?.(msg)
    else onEvent?.(msg)
  }

  function connect() {
    if (closed) return
    try {
      ws = new WebSocket(url)
    } catch {
      scheduleReconnect()
      return
    }
    ws.binaryType = 'arraybuffer'
    ws.onopen = () => { attempt = 0 }
    ws.onmessage = handleMessage
    ws.onerror = () => {}
    ws.onclose = (ev) => {
      const willReconnect = !closed
      onClose?.({ code: ev?.code, willReconnect })
      if (willReconnect) scheduleReconnect()
    }
  }

  function scheduleReconnect() {
    if (closed || reconnectTimer) return
    const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_MIN_MS * 2 ** attempt)
    attempt += 1
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null
      connect()
    }, delay)
  }

  connect()

  return {
    sendJson(obj) {
      if (ws?.readyState !== WebSocket.OPEN) return false
      ws.send(JSON.stringify(obj))
      return true
    },

    // Accepts ArrayBuffer | Uint8Array | Blob; frames per §2 with a
    // single concat allocation.
    async sendBinary(header, payload) {
      let body = payload
      if (typeof Blob !== 'undefined' && body instanceof Blob) {
        body = await body.arrayBuffer()
      }
      if (body instanceof ArrayBuffer) body = new Uint8Array(body)
      else if (ArrayBuffer.isView(body) && !(body instanceof Uint8Array)) {
        body = new Uint8Array(body.buffer, body.byteOffset, body.byteLength)
      }
      if (!(body instanceof Uint8Array)) return false
      if (ws?.readyState !== WebSocket.OPEN) return false
      ws.send(packFrame(header, body))
      return true
    },

    bufferedAmount() {
      return ws ? ws.bufferedAmount : 0
    },

    close() {
      closed = true
      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
        reconnectTimer = null
      }
      try { ws?.close() } catch { /* already dead */ }
      ws = null
    },
  }
}
