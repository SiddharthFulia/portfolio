// Room Designer V2 API client.
//   uploadAndAnalyze(file)            → { jobId, status: 'analyzing' } (ack)
//   startRender(jobId, pickedItems)   → { jobId, status: 'rendering' } (ack)
//   getRoomStatus(jobId)              → { status, analysis, mp4Url, logs, ... }
//
// Both analyze and render are async on the BE: each returns an ack
// immediately and the page watches /status/:jobId (SSE via watchJob,
// polling fallback) until status='analyzed' / 'completed' + mp4Url.

import { get } from './request';
import { readAnswer, unparsed } from '../lib/plainError';
import { keyFor } from '../lib/browserKey';
import { orderKey } from '../lib/order';
import { placeOrder } from './order';

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001';

function vaultHeaders() {
  try {
    const t = localStorage.getItem('sid-vault-token');
    return t ? { Authorization: `Bearer ${t}` } : {};
  } catch { return {}; }
}

// The number of the job is made here, out of the key of the order: who sends the
// same video again because no answer came means the same job. The FE sends it with the
// upload so the BE writes it on the row immediately — that way the
// FE can persist the breadcrumb BEFORE the analyze response lands.
// If the tab closes mid-analyze, the BE still finishes (the request
// handler runs to completion regardless of who's listening), and a
// subsequent visit picks the same jobId up from URL / localStorage
// and re-fetches state via /status/:jobId.
export const newRoomJobId = (file) => `room_${orderKey('/api/room/analyze', file)}`;

// Multipart upload — fetch directly because the shared post() in
// request.js force-sets Content-Type: application/json.
export async function uploadAndAnalyze(file, { signal, jobId } = {}) {
  const res = await placeOrder('/api/room/analyze', file, (key) => {
    const fd = new FormData();
    fd.append('video', file);
    if (jobId) fd.append('jobId', jobId);
    return fetch(`${BE_URL}/api/room/analyze`, {
      method: 'POST',
      body: fd,
      headers: { ...vaultHeaders(), ...keyFor('/api/room/analyze'), ...key },
      signal,
    });
  }, { signal });
  if (!res.ok) {
    let msg = `The video could not be sent: HTTP ${res.status}`;
    try { const j = await res.json(); if (j?.message) msg = unparsed(j.message); } catch {}
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  const body = await readAnswer(res);
  return body?.data || body;
}

export async function startRender(jobId, pickedItems) {
  const text = JSON.stringify({ jobId, pickedItems });
  const res = await placeOrder('/api/room/render', text, (key) => fetch(`${BE_URL}/api/room/render`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...vaultHeaders(), ...key },
    body: text,
  }));
  if (!res.ok) {
    let msg = `The video could not be started: HTTP ${res.status}`;
    try { const j = await res.json(); if (j?.message) msg = unparsed(j.message); } catch {}
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  const body = await readAnswer(res);
  return body?.data || body;
}

export async function getRoomStatus(jobId, { once } = {}) {
  const body = await get(`/api/room/status/${jobId}`, {}, { once });
  return body?.data || body;
}
