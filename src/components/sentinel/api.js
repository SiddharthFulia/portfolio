// Thin REST layer over the Sentinel routes (sentinel/CONTRACT.md §5).
//
// Lives inside components/sentinel/ because B3 owns only this folder +
// the page — src/api stays untouched (the SENTINEL_* constants were
// added there in Phase A). JSON routes ride the site-wide request.js
// wrappers so the vault header + 401→unlock-modal retry come for free;
// the two multipart routes (chunk upload, face enrollment) need raw
// fetch because request.js is JSON-only.

import { get, post, del } from '../../api/request'
import { ENDPOINTS } from '../../api/endpoints'
import { readAnswer, unparsed } from '../../lib/plainError'
import { keyFor } from '../../lib/browserKey'

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'

// Same localStorage read request.js does — cheap, always fresh.
function vaultHeaders() {
  try {
    const t = localStorage.getItem('sid-vault-token')
    return t ? { Authorization: `Bearer ${t}` } : {}
  } catch { return {} }
}

// Some BE controllers answer bare ({sessionId}), others use the
// site-wide {data:{…}} envelope — unwrap either so callers don't care.
const unwrap = (res) =>
  (res && typeof res === 'object' && res.data && typeof res.data === 'object') ? res.data : res

export async function createSession(body) {
  return unwrap(await post(ENDPOINTS.SENTINEL_SESSIONS, body))
}

export async function startSession(id, body = {}) {
  return unwrap(await post(`${ENDPOINTS.SENTINEL_SESSIONS}/${id}/start`, body))
}

export async function stopSession(id) {
  return unwrap(await post(`${ENDPOINTS.SENTINEL_SESSIONS}/${id}/stop`))
}

/** scope: 'mine' are the ones of this browser, 'all' come with the Vault open. */
export async function listRecordings(limit = 60, offset = 0) {
  const { items = [], scope } = unwrap(await get(ENDPOINTS.SENTINEL_RECORDINGS, { limit, offset }))
  return { items, scope }
}

export async function deleteRecording(id) {
  return unwrap(await del(`${ENDPOINTS.SENTINEL_RECORDINGS}/${id}`))
}

export async function listFaces() {
  const res = unwrap(await get(ENDPOINTS.SENTINEL_FACES))
  if (Array.isArray(res)) return res
  return res?.items || res?.faces || []
}

export async function deleteFace(id) {
  return unwrap(await del(`${ENDPOINTS.SENTINEL_FACES}/${id}`))
}

async function readError(res, fallback) {
  let msg = fallback
  try {
    const b = await res.json()
    if (b?.message) msg = unparsed(b.message)
    else if (b?.error) msg = b.error
  } catch {}
  const err = new Error(msg)
  err.status = res.status
  return err
}

// Multipart: 1–3 photos + a name. Vault-gated on the BE.
export async function enrollFace(name, files) {
  const fd = new FormData()
  fd.append('name', name)
  for (const f of files) fd.append('photos', f)
  const res = await fetch(`${BE_URL}${ENDPOINTS.SENTINEL_FACES}`, {
    method: 'POST',
    headers: vaultHeaders(),
    body: fd,
  })
  if (!res.ok) throw await readError(res, `Enrollment failed: ${res.status}`)
  return unwrap(await readAnswer(res))
}

// One 4MB slice of the source video. Chunk index/count ride headers per
// the contract; the filename is URI-encoded so unicode names survive the
// ASCII-only header channel (BE decodes).
export async function uploadChunk(sessionId, chunk, index, total, filename) {
  const fd = new FormData()
  fd.append('chunk', chunk)
  const res = await fetch(`${BE_URL}${ENDPOINTS.SENTINEL_SESSIONS}/${sessionId}/upload-chunk`, {
    method: 'POST',
    headers: {
      ...vaultHeaders(),
      ...keyFor(ENDPOINTS.SENTINEL_SESSIONS),
      'x-chunk-index': String(index),
      'x-total-chunks': String(total),
      'x-filename': encodeURIComponent(filename || 'video.mp4'),
    },
    body: fd,
  })
  if (!res.ok) throw await readError(res, `Chunk ${index + 1}/${total} failed: ${res.status}`)
  return unwrap(await readAnswer(res))
}
