# Sentinel — Shared Contract (v2, LOCKED)

Live video decode + detection. Three codebases build against this file; do not deviate.
Any gap or needed change → append to `sentinel/REQUESTS.md`, do NOT improvise a different shape.

- FE: `E:\Siddharth\portfolio` (React 18 + Vite + Tailwind + antd 5)
- BE: `E:\Siddharth\sid-be` (Express 5 ESM, Oracle ARM, nginx at `api.siddharthfulia.com`, PM2). BE is a PURE RELAY + store — it never decodes or processes frames.
- Worker: `E:\Siddharth\local-gpu-worker\sentinel\` (Python, RTX 5090, Windows). Connects OUTBOUND only.

## 1 · WebSocket endpoints (nginx proxies `/ws/` with upgrade headers)

| Path | Who | Notes |
|---|---|---|
| `/ws/live-worker?token=<SENTINEL_WS_TOKEN>` | GPU worker | Exactly one; a new connection replaces the old. 401 on bad/missing token. Multiplexes ALL sessions — every message to/from it carries `sid`. |
| `/ws/live-client/:sessionId` | Browser viewers | Receive `aframe` binaries + text events for that session, open for whoever has the id. Text control (`start`/`stop`) is taken from the owner (`?vault=<jwt>`) and from the browser that made the session (`?k=<key>`); others get `{t:"error"}`. The page sends none, it uses the REST routes. Multiple clients per session (Set). |
| `/ws/live-camera/:sessionId?vault=<jwt>` | Browser camera upstream | Vault-gated (verify JWT with the existing vault middleware logic at upgrade time; reject 401). Sends binary `h264`/`jpeg` frames. One per session. |

Heartbeat: BE pings all sockets every 30s, terminates dead ones. BE broadcasts `{t:"worker_status",online}` to clients on connect and on worker connect/disconnect.

## 2 · Binary framing (ALL binary WS messages, both directions)

```
[4-byte big-endian uint32 headerLen][headerLen bytes UTF-8 JSON header][payload]
```

Header base: `{kind, seq, pts}` (+ `sid` REQUIRED on the worker socket; implied by URL on per-session sockets — BE injects `sid` into the header when relaying camera→worker, and strips nothing worker→client, just routes by `header.sid`).

| kind | payload | direction | header extras |
|---|---|---|---|
| `h264` | H.264 **Annex-B** chunk (WebCodecs output, FE converts avcC→Annex-B and prepends SPS/PPS to every keyframe) | camera→worker | `{key:bool, w, h}` |
| `jpeg` | JPEG camera frame (WebCodecs-unavailable fallback, ~12fps) | camera→worker | `{w, h}` |
| `aframe` | annotated JPEG | worker→clients | — |

`pts` = milliseconds (monotonic from session start). Backpressure (BE relay): if a destination socket `bufferedAmount > 4MB`, DROP the frame for that socket (never queue unbounded). FE camera loop skips capture when its own `bufferedAmount > 1MB`.

## 3 · Text messages (JSON, always include `sid`)

Control (client/BE → worker):
```json
{"t":"start","sid":"…","mode":"upload"|"live","preset":"auto"|"fast"|"balanced"|"best",
 "budgetMs":2000, "detect":{"people":true,"faces":false,"fire":true,"density":false},
 "custom":{"labels":["drone","stroller",…],"everything":false},
 "videoUrl":"…(upload mode)", "faces":[{"id":"…","name":"…","urls":["…"]}], "vault":false}
{"t":"stop","sid":"…"}
```
BE forwards `start` but ENFORCES: `vault:false` ⇒ `detect.faces=false`, `faces:[]` (public visitors get people+fire only; worker labels every person "person").

Worker → clients (BE relays by `sid`):
```json
{"t":"ready","sid","preset","models":{"detector":"rf-detr-m","faces":"buffalo_l","fire":"…"}}
{"t":"event","sid","pts","preset","latencyMs",
 "people":{"count":n,"tracks":[{"id":7,"box":[x1,y1,x2,y2],"name":"Siddharth"}]},
 "faces":[{"name":"…","conf":0.72,"box":[…]}],
 "alerts":[{"type":"fire"|"smoke","conf":0.81,"box":[…]}],
 "custom":[{"label":"drone","conf":0.66,"box":[…]}],
 "fps":14.2,"gpu":{"util":63,"temp":58}}            // throttle: max ~8/s
{"t":"end","sid","recording":{"rawUrl","annotatedUrl","eventsUrl","duration_s","frames","peak_people","alertCount"},"dbId":"…"}
{"t":"error","sid","message"}
```
BE-generated → clients: `{"t":"worker_status","online":bool}`

## 4 · Presets (worker-enforced; TensorRT FP16 engines when built, PyTorch FP16 fallback so first run always works)

| preset | detector | imgsz | target analysis fps | latency budget |
|---|---|---|---|---|
| `fast` | YOLO26-S (`yolo26s.pt`, ultralytics) | 640 | 20 | ≤1000ms |
| `balanced` (model default) | RF-DETR-M (`rfdetr` pip pkg) | native (~576) | 15 | ≤2000ms |
| `best` | RF-DETR-L | native large | 10 | ≤5000ms |
| `auto` (UI default) | scheduler | — | — | `budgetMs` (default 2000, Advanced slider 1000–5000) |

Auto scheduler: start at the strongest preset whose expected latency fits `budgetMs`; measure per-frame glass-to-glass estimate as EMA (α=0.2) + p90 window(30); step DOWN immediately when p90 > budget; step UP only after 10s with p90 < 60% of budget (hysteresis). Always drop frames rather than queue (mailbox-latest for live; PTS-paced skip for upload).

**Custom objects (open vocabulary):** YOLOE via ultralytics — prefer a YOLO26-based YOLOE checkpoint if the installed ultralytics ships one, else the newest available YOLOE (e.g. `yoloe-11l-seg`); document the actual choice. Runs ALONGSIDE the main detector, **balanced/best presets only** (fast skips it; auto runs it only while currently in balanced/best), every **2nd** analyzed frame. `custom.labels`: up to **1000** comma-separated labels — `set_classes()` text embeddings computed ONCE at session start (cheap per frame after that). `custom.everything:true` = YOLOE prompt-free mode with its built-in ~4.5k-class vocabulary (ignores labels). Detections conf ≥0.35 → event `custom` array `{label,conf,box}` + drawn in a distinct violet/fuchsia on annotated frames and FE overlays. Written to events.jsonl like everything else.

All presets: ByteTrack via `supervision` (person class). Faces: InsightFace `buffalo_l` (SCRFD det + ArcFace embed), cosine similarity threshold **0.45**, embeddings computed by the worker from enrolled photo URLs at session start. Fire/smoke: YOLO weights from env `SENTINEL_FIRE_WEIGHTS` (YOLOv8-era fine-tunes acceptable), every **3rd** analyzed frame, conf ≥0.5 ⇒ alert. Density (best only, `detect.density`, OFF by default): optional; if weights unavailable, report via REQUESTS.md and disable gracefully.

## 5 · REST (sid-be, mounted at `/api/sentinel`) — Vault = existing vault JWT middleware

Maker = the browser that made it, known by its key in `X-Client-Key` (src/lib/browserKey.js); the server keeps only the hash. The Vault may do everything a maker may. A session made without a key is nobody's: it runs by its id, only the Vault deletes it, and no list but the Vault's names it. Others get 403 `NOT_YOURS`.

| Route | Auth | Behaviour |
|---|---|---|
| `POST /api/sentinel/sessions` `{mode,preset,budgetMs?,detect?}` | live mode: Vault; upload: public | create SQLite row (status `created`), → `{sessionId}` (crypto.randomUUID) |
| `POST /api/sentinel/sessions/:id/upload-chunk` | Maker | multipart field `chunk` + headers `x-chunk-index`, `x-total-chunks`, `x-filename`; assemble on last chunk → `{received:i}` / `{assembled:true, videoUrl}` (absolute URL to `GET /api/sentinel/sessions/:id/video`) |
| `GET /api/sentinel/sessions/:id/video` | public | stream source file, Range support |
| `POST /api/sentinel/sessions/:id/start` | live mode: Vault; upload: Maker | upload ⇒ publish RabbitMQ `live.process` `{sessionId,mode,preset,budgetMs,detect,videoUrl,faces,vault}` + wakeWorker (reuse existing); live ⇒ send `start` directly over worker WS. → `{ok}` (503 `{error:"worker offline"}` for live when worker WS down) |
| `POST /api/sentinel/sessions/:id/stop` | Maker | forward `{t:"stop"}` → `{ok}` |
| `GET /api/sentinel/sessions/:id` | public, by its id | row |
| `DELETE /api/sentinel/sessions/:id` | Maker | delete row + recording row + Cloudinary assets (destroy by stored public_ids) + local temp files |
| `GET /api/sentinel/recordings?limit&offset` | Maker or Vault | the maker's own recordings, with the Vault all of them (joined session meta), newest first → `{items, scope:"mine"\|"all"}` |
| `GET /api/sentinel/recordings/:id` | public, by its id | one recording (urls + stats + events url), `mine` when this browser may delete it |
| `DELETE /api/sentinel/recordings/:id` | Maker | delete recording row + Cloudinary assets |
| `POST /api/sentinel/faces` | **Vault** | multipart `photos` (1–3) + field `name` → store photos (local uploads dir, served statically or via route) → `{id,name,urls}` |
| `GET /api/sentinel/faces` / `DELETE /api/sentinel/faces/:id` | **Vault** | list / delete |
| `GET /api/sentinel/status` | public | `{workerOnline}` |
| `PATCH /api/sentinel/worker/sessions/:id` | **HMAC** (same `x-signature` scheme as existing gpuWorker callbacks) | worker updates `{status, error?, recording?:{rawUrl,annotatedUrl,eventsUrl,rawPublicId,annotatedPublicId,eventsPublicId,stats:{duration_s,frames,peak_people,alertCount}}}` — BE inserts recordings row on `status:"done"` |

Sanitize every `:id` (`[a-zA-Z0-9-]` only). Cleanup cron: temp upload chunks + source files older than 24h.

## 6 · RabbitMQ

Queue `live.process` (durable), JSON message as in §5 start. Worker consumes it for UPLOAD jobs only; LIVE sessions bypass the queue (direct WS `start`).

## 7 · SQLite (sid-be `db/`, follow existing store/migration/index patterns)

```sql
sessions(id TEXT PK, mode TEXT, preset TEXT, budget_ms INT, detect TEXT/*json*/, vault INT,
         status TEXT /*created|uploading|queued|processing|live|done|error|deleted*/,
         error TEXT, created_at, started_at, ended_at)
faces(id TEXT PK, name TEXT, photo_urls TEXT/*json*/, created_at)
recordings(id TEXT PK, session_id TEXT, raw_url TEXT, annotated_url TEXT, events_url TEXT,
           raw_public_id TEXT, annotated_public_id TEXT, events_public_id TEXT,
           duration_s REAL, frames INT, peak_people INT, alert_count INT, created_at)
```

## 8 · Recording (worker-side)

During session: NVENC H.264 2s segments for RAW frames + ANNOTATED frames (two writers), `events.jsonl` (one line per analyzed frame: the full event JSON). On stop/EOF: concat/finalise `raw.mp4` + `annotated.mp4`, upload all three to Cloudinary folder `sentinel/<sessionId>/` (reuse `cloudinary_upload.py`), PATCH the BE worker callback with urls + public_ids + stats, send `{t:"end"}` over WS, clean local files.

## 9 · FE ownership + lib API (B3 consumes B4's libs)

- **B3 owns:** `src/pages/Sentinel.jsx`, `src/components/sentinel/**`, route+nav wiring is Phase C (orchestrator).
- **B4 owns:** `src/pages/SentinelReplay.jsx` (route `/sentinel/r/:id`), `src/lib/sentinel/**`.

`src/lib/sentinel/` exports (exact signatures — B3 imports these):
```js
createSentinelSocket({ sid, role /* "client"|"camera" */, vaultJwt?, onEvent, onFrame /*(header, ArrayBuffer)*/, onStatus, onClose })
  → { sendJson(obj), sendBinary(header, payloadArrayBufferOrBlob), bufferedAmount(), close() }   // auto-reconnect while open
createCameraEncoder({ stream, fps = 15, onChunk /*(header, payload)*/ })
  → { start(), stop(), mode /* "h264" | "jpeg" */ }       // WebCodecs VideoEncoder, avcC→AnnexB, SPS/PPS on keyframes; JPEG canvas fallback
createCanvasFeed(canvasEl) → { drawJpeg(arrayBuffer), destroy() }     // createImageBitmap, letterboxed, bitmaps closed
loadEvents(eventsUrl) → Promise<eventsIndex>              // parse jsonl, sort by pts
eventsIndex.at(ptsMs) → nearest event (binary search)
createOverlay(videoEl, canvasEl, eventsIndex) → { setLayers({people,faces,fire,custom,trails}), destroy() }  // rAF sync to video.currentTime; custom boxes violet/fuchsia
```

## 10 · FE endpoints constants — already added in Phase A to `src/api/endpoints.js`:
`SENTINEL_SESSIONS, SENTINEL_RECORDINGS, SENTINEL_FACES, SENTINEL_STATUS` + WS paths `WS_LIVE_CLIENT: '/ws/live-client'`, `WS_LIVE_CAMERA: '/ws/live-camera'`. Derive ws base from `VITE_BE_URL` (http→ws, https→wss).

## 11 · Env

- BE: `SENTINEL_WS_TOKEN` (worker WS auth), existing `RABBITMQ_URL`, existing HMAC secret for worker callbacks, existing Cloudinary creds (delete only).
- Worker: `SENTINEL_WS_URL` (default `wss://api.siddharthfulia.com/ws/live-worker`), `SENTINEL_WS_TOKEN`, `SENTINEL_API_BASE` (default `https://api.siddharthfulia.com`), existing HMAC secret env, `SENTINEL_FIRE_WEIGHTS`, existing `CLOUDINARY_*`.

## 12 · Access rules (enforced BE-side, surfaced FE-side)

Public: upload mode, people/object + fire/smoke only, faces labelled "person". Vault: live camera, face enrollment CRUD, face recognition. Every session/recording has Delete. Enrolled faces deletable.
