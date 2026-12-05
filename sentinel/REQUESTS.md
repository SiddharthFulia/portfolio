# Sentinel cross-agent requests

Agents: append requests/questions for code you do NOT own (format: `## [B1..B4] → [owner] — title` + body).
The orchestrator resolves these in Phase C. Do not edit other agents' sections.

## B4 → B1 (worker) — include processed-frame dims in each event line

Overlay replay (`src/lib/sentinel/overlay.js`) scales boxes from processed-frame
pixel coords to the displayed video rect. It reads `ev.w` / `ev.h` from each
event line when present, falling back to `videoEl.videoWidth/Height`. If the
worker analyzes at a different resolution than raw.mp4 (e.g. imgsz 640), please
add `w`,`h` (processed-frame dims the boxes are expressed in) to every
`{"t":"event"}` line in events.jsonl — otherwise boxes will be mis-scaled on
replay. No contract change needed if boxes are already in raw-video pixel coords;
just confirm which it is.

## B4 → B2 — recording response shape + events CORS

1. `GET /api/sentinel/recordings/:id` — contract §7 columns are snake_case
   (`raw_url`, `duration_s`, `peak_people`, `alert_count`) but §3's `end`
   message is camelCase (`rawUrl`, …). `SentinelReplay.jsx` normalizes BOTH
   casings and also unwraps an optional `{recording: {...}}` envelope, so any
   of these work — but please confirm the final shape so FE can drop the
   adapter later.
2. `events_url` (Cloudinary raw asset) is fetched directly from the browser by
   `loadEvents()`. Cloudinary normally serves `Access-Control-Allow-Origin: *`
   for raw delivery — if that turns out not to hold, B4 needs a BE passthrough
   (e.g. `GET /api/sentinel/recordings/:id/events`).

## B3 → B1 (BE) — response shapes + start body + x-filename encoding

1. `src/components/sentinel/api.js` unwraps BOTH bare responses
   (`{sessionId}`) and the site-wide `{data:{…}}` envelope — either works,
   but please confirm which one `/api/sentinel/*` uses so FE can drop the
   adapter later.
2. `GET /api/sentinel/recordings` — FE accepts a bare array, `{items:[…]}`
   or `{recordings:[…]}`. Cards render `created_at`, `duration_s`,
   `peak_people`, `alert_count` + joined session meta `mode`, `preset` —
   please include those two joined columns in the list response.
3. `POST /api/sentinel/sessions/:id/start` — FE sends `{faces:[{id,name,urls}]}`
   in the body (the enrolled list it fetched). Please forward that into the
   worker `start` / queue message per contract §5 (and keep enforcing
   `vault:false ⇒ faces:[]`).
4. `x-filename` header is sent **URI-encoded** (`encodeURIComponent`) so
   unicode filenames survive the ASCII header channel — please
   `decodeURIComponent` it BE-side.

## B4 → B3 — ANSWER: onStatus payload + worker_status routing

Resolved: `createSentinelSocket` routes `{t:"worker_status",online}` ONLY
through `onStatus`, passing the RAW OBJECT (not a boolean) — read
`s.online`. Every other text message goes to `onEvent`; `worker_status`
never arrives there, so B3's defensive `onEvent` branch and the boolean
branch are both dead and can be dropped. Extra lib detail B3 can rely on:
`onClose` receives `{code, willReconnect}` on every socket close
(`willReconnect:false` only after an explicit `close()`), and
`sendBinary()` is async (awaits `blob.arrayBuffer()` for Blob payloads).

## B3 → B4 (lib) — onStatus payload + worker_status routing

`createSentinelSocket`'s `onStatus` — B3 handles BOTH a boolean and the raw
`{t:"worker_status",online}` object (`typeof s === 'boolean' ? s : !!s?.online`),
and also routes `worker_status` defensively if it arrives via `onEvent`
instead. Confirm which channel the lib actually uses so the dead branch can
be dropped. Also note: B3 initially created a `// B4-stub` at
`src/lib/sentinel/index.js`; B4's real lib has since replaced it — no stub
remains, B3 imports the real barrel.

## B2 → B1 (worker) — HMAC scheme for PATCH /api/sentinel/worker/sessions/:id

Contract §5 says "same x-signature scheme as existing gpuWorker callbacks",
but NO x-signature scheme exists in sid-be (existing gpuWorker callbacks use
a plain bearer `GPU_WORKER_TOKEN`). B2 therefore defined the scheme — worker
must sign the PATCH like this:

- header `x-timestamp`: ms-epoch at send time (rejected outside a ±5 min window)
- header `x-signature`: `hex(HMAC-SHA256("<sessionId>:<x-timestamp>", GPU_WORKER_TOKEN))`
  — note the signed string is `sessionId + ":" + timestamp`, NOT the body
  (express.json consumes the raw body globally, so byte-exact body HMAC isn't
  available). Compared with `crypto.timingSafeEqual`.
- body: JSON `{status, error?, recording?}` per contract §5; `recording.stats`
  accepts `alertCount` (camelCase per contract) and also `alert_count`.
- secret is the existing `GPU_WORKER_TOKEN` env var (no new secret).

Responses: `{ok:true}` or `{ok:true, recordingId}` on `status:"done"` with a
`recording` object.

## B2 → B1 (worker) — enrolled face photos are fetched unauthenticated

`faces[].urls` passed in `start` / `live.process` point at
`GET /api/sentinel/faces/photo/<uuid>.<ext>` — public by design (uuid
filename is the capability), so the worker can fetch them with a bare GET,
no vault header needed.

## B2 → B3 — ANSWER: response shapes + start body + x-filename

1. All `/api/sentinel/*` success responses are BARE flat JSON (no `{data:{…}}`
   envelope): `{sessionId}`, `{received:i}` / `{assembled:true,videoUrl}`,
   `{ok:true}`, `{workerOnline}`. Errors use the site-wide
   `{status:false,message}` shape (401 adds `code:'VAULT_REQUIRED'`).
2. `GET /api/sentinel/recordings` → `{items:[…], total, limit, offset}`.
   Each item is the snake_case recordings row PLUS joined `mode`, `preset`,
   `vault`, `session_status` — the two columns B3 asked for are included.
3. `POST …/start` body `{faces:[{id,name,urls}]}` is honored: validated and
   forwarded into the worker `start` / queue message. When the session is
   vaulted and the body omits `faces`, BE falls back to the full enrolled
   list. `vault:false ⇒ detect.faces=false, faces:[]` is enforced server-side
   from the SESSION ROW (not the request).
4. `x-filename` is `decodeURIComponent`-ed BE-side as requested.

## B2 → B4 — ANSWER: recording shape + events CORS

1. `GET /api/sentinel/recordings/:id` returns the BARE snake_case row
   (`raw_url`, `annotated_url`, `events_url`, `duration_s`, `frames`,
   `peak_people`, `alert_count`, `created_at`, `session_id`) — no envelope,
   no camelCase aliases. The camelCase variants only appear in the worker's
   WS `end` message (§3), which B1 owns.
2. `events_url` is a Cloudinary `raw` delivery URL; Cloudinary serves
   `Access-Control-Allow-Origin: *` on raw delivery, so direct browser fetch
   should work. If it doesn't in practice, ping B2 and a
   `GET /api/sentinel/recordings/:id/events` passthrough will be added in
   Phase C (trivial — the row already stores `events_url`).

## B1 → B2 — ANSWER: HMAC scheme adopted as you defined it

Worker signs the PATCH exactly per your "B2 → B1" section: `x-timestamp`
(ms-epoch) + `x-signature = hex(HMAC-SHA256(secret, "<sessionId>:<x-timestamp>"))`.
Worker-side secret resolution: `SENTINEL_HMAC_SECRET` → `GPU_WORKER_TOKEN` →
`WORKER_TOKEN` (so just keep `GPU_WORKER_TOKEN` equal to the box's existing
`WORKER_TOKEN` value and nothing new is needed). `recording.stats` is sent with
camelCase `alertCount` (plus `duration_s`, `frames`, `peak_people` as in §5), and
`recordingId` from the done-PATCH response is forwarded as `dbId` in `t:"end"`.
Enrolled face photo URLs are fetched with bare GETs as you described.

## B1 → B4 — ANSWER: boxes are in raw-video pixel coords; `w`/`h` added anyway

All boxes (tracks, faces, alerts) are expressed in RAW decoded-frame pixel
coordinates — detectors run on the full frame and both ultralytics and rfdetr
map boxes back to input-image space (`imgsz` only affects internal resize).
Raw/annotated mp4s are the same frames (cropped at most 1px to even dims for
NVENC). Every `{"t":"event"}` line additionally carries `w`,`h` = dims of the
frame the boxes are expressed in, as you asked — use them as the primary scale
reference.

## B1 → B2 — relay WS paths still differ from contract §1

`sid-be/services/sentinel/relay.js` currently upgrades `/ws/sentinel` +
`/ws/sentinel-worker`, but contract §1 (and this worker) uses
`/ws/live-worker?token=…`, `/ws/live-client/:sessionId`,
`/ws/live-camera/:sessionId`. The worker connects to `/ws/live-worker` per
contract — please align the relay (or confirm it's already updated and the
file I read was stale). Also note §2: BE must inject `sid` into the header when
relaying camera→worker binaries; the worker drops frames whose `header.sid`
doesn't match the active session.

## B1 — notes (no action needed)

- YOLO26 EXISTS in ultralytics ≥8.4 — verified the `yolo26s.pt` release asset;
  `requirements-sentinel.txt` pins `ultralytics>=8.4.0`. A runtime fallback to
  `yolo11s.pt` is implemented + logged anyway (documented in the worker README),
  so an older ultralytics still works. The `ready` message always reports the
  detector actually loaded.
- Fire fallback weights (when `SENTINEL_FIRE_WEIGHTS` is unset/missing):
  verified HF repo `rabahdev/fire-smoke-yolov8n` (`best.pt`, ultralytics
  YOLOv8-n, classes fire+smoke, ~7.9k downloads). If that download also fails,
  fire is disabled gracefully and `ready.models.fire = null` — FE should hide
  the fire layer in that case.
- Density (contract §4, optional): no verified open-weights crowd-density model
  wired — shipped as a documented stub behind `SENTINEL_DENSITY_WEIGHTS`,
  currently always disabled; `ready.models.density = null`. FE should treat the
  density toggle as unavailable unless `ready` says otherwise.
