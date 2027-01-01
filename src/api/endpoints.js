export const ENDPOINTS = {
  // AI
  SCENE: '/api/ai/scene',
  GEMINI_VISION: '/api/gemini/vision',
  PROMPT_COACH: '/api/ai/prompt-coach',
  GENERATE_IMAGE: '/api/generate-image',
  IMAGE_EDIT: '/api/image-edit',
  IMAGE_TOOLS: '/api/image-tools',
  TTS: '/api/tts',
  SUMMARIZE: '/api/summarize',

  // AI Video (queue-based)
  AI_VIDEO_GENERATE: '/api/ai-video/generate',
  AI_VIDEO_STATUS: '/api/ai-video/status',
  AI_VIDEO_TODAY: '/api/ai-video/today',
  AI_VIDEO_LIST: '/api/ai-video/list',
  AI_VIDEO_PROVIDERS: '/api/ai-video/providers',
  AI_VIDEO_UPLOAD_IMAGE: '/api/ai-video/upload-image',
  AI_VIDEO_JOBS:        '/api/ai-video/jobs',
  IMAGE_ENHANCE:        '/api/image-enhance',
  IMAGE_ENHANCE_STATUS: '/api/image-enhance/status',
  IMAGE_ENHANCE_LIST:   '/api/image-enhance/list',
  IMAGE_ENHANCE_BULK:   '/api/image-enhance/bulk',
  AI_VIDEO_BULK:        '/api/ai-video/bulk',
  // Studio lanes (Tier 3)
  LIPSYNC:              '/api/lipsync',
  LIPSYNC_STATUS:       '/api/lipsync/status',
  LIPSYNC_LIST:         '/api/lipsync/list',
  LIPSYNC_BULK:         '/api/lipsync/bulk',
  AUDIO:                '/api/audio',
  AUDIO_STATUS:         '/api/audio/status',
  AUDIO_LIST:           '/api/audio/list',
  AUDIO_BULK:           '/api/audio/bulk',
  STT:                  '/api/stt',                // Speech-to-Text (Whisper / HF)
  CINEMA:               '/api/cinema',
  CINEMA_STATUS:        '/api/cinema/status',
  CINEMA_LIST:          '/api/cinema/list',
  CINEMA_BULK:          '/api/cinema/bulk',
  // Per-render resumable state — POST /cinema/:projectId/render returns
  // a renderId; the FE then navigates to /cinema/render/:renderId
  CINEMA_RENDER_CREATE: '/api/cinema',          // POST <projectId>/render appended at call site
  CINEMA_RENDER:        '/api/cinema/render',   // /:renderId appended for GET / PATCH / DELETE
  CINEMA_RENDERS:       '/api/cinema/renders',  // paginated list
  // 3D Mesh generation (Shap-E / Point-E on 5090)
  MESH_GENERATE:        '/api/mesh/generate',
  MESH_STATUS:          '/api/mesh/status',   // /:jobId appended at call site
  MESH_LIST:            '/api/mesh/list',
  // Deepfake lane — Vault-gated (face-swap + voice-clone-of-anyone)
  DEEPFAKE_GENERATE:    '/api/deepfake/generate',
  DEEPFAKE_STATUS:      '/api/deepfake/status',
  DEEPFAKE_LIST:        '/api/deepfake/list',
  // Runner game — hand-gesture endless runner
  GAMES_SCORES:         '/api/games/scores',
  GAMES_BOARD:          '/api/games/board',         // the scoreboards of all other games: GET, POST, DELETE
  GAMES_COUNTS:         '/api/games/counts',        // likes, plays and time of every game
  GAMES_LIKE:           '/api/games/like',
  GAMES_PLAYED:         '/api/games/played',
  // Chess (Stockfish via BE)
  CHESS_BEST_MOVE:      '/api/chess/best-move',
  CHESS_ANALYZE:        '/api/chess/analyze',
  CHESS_PLAY:           '/api/chess/play',
  CHESS_STATUS:         '/api/chess/status',
  CHESS_GAMES:          '/api/chess/games',       // /:id appended at call site for one-game ops
  CHESS_MATCHES:        '/api/chess/matches',     // /:id, /:id/join, /:id/move, /:id/resign appended at call site
  CHESS_OPENINGS:       '/api/chess/openings',    // /:slug appended at call site for detail
  CHESS_OPENINGS_EXPLORER: '/api/chess/openings/explorer', // BE proxy to lichess masters DB
  CHESS_OPENINGS_IDENTIFY: '/api/chess/openings/identify', // POST { moves: [SAN,...] } — live opening name detection
  CHESS_VARIANT_PLAY:   '/api/chess/variant/play',     // POST { variant, fen, moveHistory?, options? } — Stockfish move for a variant position
  // Puzzles lane (lichess-imported puzzle trainer)
  CHESS_PUZZLES_USERS:    '/api/chess/puzzles/users',      // GET list, POST create; /:id appended for DELETE
  CHESS_PUZZLES_NEXT:     '/api/chess/puzzles/next',       // ?userId=&difficulty=
  CHESS_PUZZLES_ATTEMPT:  '/api/chess/puzzles/attempt',
  CHESS_PUZZLES_STATS:    '/api/chess/puzzles/stats',      // ?userId=
  CHESS_PUZZLES_STATS_GLOBAL: '/api/chess/puzzles/stats/global',
  // Multi-video concatenation (ffmpeg-concat lane)
  COMBINE:              '/api/combine',
  COMBINE_UPLOAD:       '/api/combine/upload',
  CINEMA_FIX_ACTION:    '/api/cinema',   // /:projectId/shots/:shotIndex/fix-action appended at call site
  COMBINE_STATUS:       '/api/combine/status',       // /:id appended at call site
  COMBINE_LIST:         '/api/combine/list',
  COMBINE_FILE:         '/api/combine/file',         // /:id appended at call site
  // YouTube downloader (yt-dlp wrapped on the BE)
  YTDL:                 '/api/yt-dl',
  YTDL_STATUS:          '/api/yt-dl/status',      // /:id appended at call site
  YTDL_LIST:            '/api/yt-dl/list',
  YTDL_FILE:            '/api/yt-dl/file',        // /:id appended at call site
  // Vault-gated admin dashboard
  ADMIN_CLOUDINARY_USAGE:     '/api/admin/cloudinary/usage',
  ADMIN_CLOUDINARY_RESOURCES: '/api/admin/cloudinary/resources',
  ADMIN_CLOUDINARY_DELETE:    '/api/admin/cloudinary/delete',
  ADMIN_SERVER_STATS:   '/api/admin/server-stats',
  ADMIN_DB_STATS:       '/api/admin/db-stats',
  ADMIN_DISK_STATS:     '/api/admin/disk-stats',
  ADMIN_DISK_MEASURE:   '/api/admin/disk-stats/measure',
  ADMIN_MESH_STATS:     '/api/admin/mesh-stats',
  ADMIN_QUEUES:         '/api/admin/queues',
  ADMIN_WORKERS:        '/api/admin/workers',
  ADMIN_PURGE_QUEUE:    '/api/admin/queues/purge',
  ADMIN_ACTIVITY:       '/api/admin/activity',
  ADMIN_SCOREBOARDS:    '/api/admin/scoreboards',         // the boards of the games; /lines and /lines/:id below it
  ADMIN_LAB_COPIES:     '/api/admin/lab-copies',   // ?weeks=12, copied Lab code by week
  LAB_COPIES:           '/api/lab/copies',         // POST { demo, kit }
  // Database Explorer — Settings → Database tab
  ADMIN_DB_TABLES:      '/api/admin/db/tables',
  ADMIN_DB_TABLE:       '/api/admin/db/tables',   // /:name appended at call site
  ADMIN_DB_QUERY:       '/api/admin/db/query',
  ADMIN_DB_ASK:         '/api/admin/db/ask',
  // APIs Explorer — Settings → APIs tab
  API_CATALOG:          '/api/api-catalog',        // public, unauthenticated
  ADMIN_PLAYERS:        '/api/admin/players',      // accounts; /summary and /:no below it
  ADMIN_PLAY_COUNTS:    '/api/admin/play-counts',  // likes, plays and time of the games; /:game below it
  ADMIN_ALGO:           '/api/admin/algo',         // use of the algorithms section; /questions, /runs and /tables below it
  ADMIN_ROOMS:          '/api/admin/rooms',        // games with other people: rooms, /matches, /days, /names
  ADMIN_ML:             '/api/admin/ml',           // machine learning: /live, the lists, /delete, /places/:where (mlOwner.js)
  ADMIN_API_GUIDE:      '/api/admin/api-guide',    // every endpoint, by section, and who may call it
  ADMIN_API_LIVE:       '/api/admin/api-live',     // the last 60 minutes
  ADMIN_API_USAGE:      '/api/admin/api-usage',    // the hours before
  // Keep-alive queue — Settings → Keep-alive tab
  ADMIN_KEEP_ALIVE_TRIGGER: '/api/admin/keep-alive/trigger',
  ADMIN_KEEP_ALIVE_STATUS:  '/api/admin/keep-alive/status',
  // Manual triggers for scheduled crons — Settings → Keep-alive tab
  ADMIN_CITY_GRAPHS_CRON_TRIGGER: '/api/admin/city-graphs/cron/trigger',
  JOB_LOGS:             '/api/job-logs',   // /:lane/:jobId?since=<ms>&limit=80

  // Vision
  FACE_ANALYZE: '/api/face-analyze',
  DETECT_OBJECTS: '/api/detect-objects',
  FACE_HEALTH: '/api/face-health',

  // NASA — direct proxied endpoints (api.nasa.gov/*)
  APOD: '/api/nasa/planetary/apod',
  NEOWS: '/api/nasa/neo/rest/v1/feed',
  DONKI_FLR: '/api/nasa/DONKI/FLR',
  DONKI_GST: '/api/nasa/DONKI/GST',
  DONKI_CME: '/api/nasa/DONKI/CME',
  EPIC: '/api/nasa/EPIC/api/natural',
  EPIC_ALL: '/api/nasa/EPIC/api/natural/all',
  EPIC_DATE: '/api/nasa/EPIC/api/natural/date', // append /{date}
  EARTH_IMAGERY: '/api/nasa/planetary/earth/imagery',

  // Third-party proxied endpoints
  FIREBALL: '/api/proxy/fireball',
  ISS: '/api/proxy/iss',
  ASTROS: '/api/proxy/astros',
  TLE: '/api/proxy/tle',
  EONET: '/api/proxy/eonet',
  IMAGES: '/api/proxy/images',
  TECHTRANSFER: '/api/proxy/techtransfer',
  POKEMON_LIST: '/api/proxy/pokemon',
  POKEMON_DETAIL: '/api/proxy/pokemon-detail',
  RICKMORTY: '/api/proxy/rickmorty',
  RANDOM_DOG: '/api/proxy/randomdog',
  DOG_BREEDS: '/api/proxy/dogbreeds',
  DOG_BREED: '/api/proxy/dogbreed',
  QUOTES: '/api/proxy/quotes',
  COUNTRIES: '/api/proxy/countries',
  MEMES: '/api/proxy/memes',
  LAUNCHES: '/api/proxy/launches',
  MTG: '/api/proxy/mtg',
  GITHUB_USER:          '/api/proxy/github-user',
  GITHUB_REPOS:         '/api/proxy/github-repos',
  GITHUB_CONTRIBUTIONS: '/api/proxy/github-contributions',

  // Physics Lab (heavy compute on the server)
  PHYSICS_PENDULUM_SIMULATE: '/api/physics/pendulum/simulate',
  PHYSICS_PENDULUM_PHASE:    '/api/physics/pendulum/phase',
  PHYSICS_PENDULUM_LYAPUNOV: '/api/physics/pendulum/lyapunov',

  // Pathfinding Lab — SQLite-cached city road graphs. GET list of cities,
  // GET /:slug for the {nodes, edges} payload (server fetches from Overpass
  // on cache miss, then serves gzipped on every subsequent hit).
  //
  // Split reads (preferred): /:slug/meta returns the small metadata JSON,
  // /:slug/graph.json.gz streams the raw gzipped SQLite BLOB with
  // Content-Encoding: gzip — browser inflates natively, saves the ~6 MB →
  // ~1.2 MB wire cost + skips a server-side gunzip + re-serialize round-trip.
  //
  // Legacy /:slug remains — returns the full {meta, graph} envelope. Old
  // callers keep working; new code should hit the two split endpoints in
  // parallel via Promise.all().
  //
  // /:slug/places drives the Trie/trigram-backed area/neighbourhood search.
  // /places (no slug) is the cross-city fallback used when no city is picked.
  CITY_GRAPHS:            '/api/city-graphs',
  CITY_GRAPHS_PLACES:     '/api/city-graphs',   // /:slug/places appended at call site
  CITY_GRAPHS_PLACES_ALL: '/api/city-graphs/places',
  // Viewport-bounded label bundle for the canvas overlay. Appended
  // /:slug/labels at the call site. Debounced pan/zoom fetches share the
  // same in-memory cache in the FE request layer.
  CITY_GRAPHS_LABELS:     '/api/city-graphs',   // /:slug/labels appended at call site

  // Pathfinding Lab — natural-language place recommender. FE sends the
  // user's plain-English query + the current city slug, BE calls Groq
  // and returns 3-5 real place hints. FE then fuzzy-matches each name
  // against city_places for real coordinates, or geocodes as a fallback.
  PATHFINDING_RECOMMEND: '/api/pathfinding/recommend',

  // Sentinel — live video decode + detection (see sentinel/CONTRACT.md).
  // Session sub-paths appended at call site: /:id, /:id/upload-chunk,
  // /:id/video, /:id/start, /:id/stop
  SENTINEL_SESSIONS:    '/api/sentinel/sessions',
  SENTINEL_RECORDINGS:  '/api/sentinel/recordings',   // /:id appended at call site
  SENTINEL_FACES:       '/api/sentinel/faces',        // /:id appended for DELETE
  SENTINEL_STATUS:      '/api/sentinel/status',
  // WS paths — join with ws(s) base derived from VITE_BE_URL; /:sessionId appended
  WS_LIVE_CLIENT:       '/ws/live-client',
  WS_LIVE_CAMERA:       '/ws/live-camera',

  // Sandboxed code execution — powers the "Run" button on /algorithms.
  // Body: { language, code, stdin? }. BE proxies to a hidden upstream
  // sandbox, enforces 5s run / 15s compile / 256MB / 20KB source /
  // 10-per-IP-per-minute limits, and caches identical runs for 15 min.
  CODE_RUN: '/api/code/run',
};
