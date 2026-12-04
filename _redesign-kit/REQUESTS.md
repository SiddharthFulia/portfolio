
## B2
- **File:** `src/constants/index.js` — add an optional `route` + `routeLabel` field to flagship entries in `projects` (e.g. `"Chess Platform": route: "/chess"`). **Why:** Projects.jsx currently carries a local `FLAGSHIP_META` route map; a data-level field would keep page + home teaser in sync.
- **File:** `src/constants/index.js` — add an optional `stack: string[]` per OSS repo in `projects`. **Why:** Projects.jsx derives a local `OSS_STACK` keyword map (22 entries) that should live with the data.
- **File:** `scripts/capture-media.mjs` / media manifest — capture or hand-place media for slug `passionfruit` (external site, not a local route) and ensure slug `chess` gets a poster + ~5s loop. **Why:** Projects page flagship tiles use `MediaPoster slug="chess"` (hover-play) and `slug="passionfruit"`; both currently render the typographic fallback until captured.

## B3
- **File:** `src/components/ui/Button.jsx` — tokenize the variant className palettes: `secondary` uses `!text-gray-200` / `!border-gray-700`, `primary` uses `!bg-amber-500 !text-black`, and `success`/`danger`/`accent` use raw `*-200` palette text classes. Replace with semantic tokens (`!text-ink-1`, `!border-line-strong`, `!bg-accent !text-accent-ink`, …). **Why:** on `html[data-theme="light"]` these render light-gray text on white (unreadable). Contact uses the wrapper for its submit / reset / copy controls per CLAUDE.md; I worked around light-theme contrast with inline `style={{ color: 'var(--text-1)', borderColor: 'var(--line-strong)' }}` on my `secondary` usages, but the real fix belongs in the shared wrapper.

## B1
No cross-file changes needed. All work landed in owned files (Home.jsx below-hero, About.jsx, FeaturedGrid.jsx, GitHubHeatmap.jsx chrome, TypingTerminal.jsx chrome) + new src/components/redesign/sections/RatingArc.jsx. Note for coordinator: About.jsx expertise accordion was flattened (rule 3 — no hidden max-h panels).

## B4
- **File:** `src/components/arcade/gameRegistry.js` — add an `estMinutes` number per game entry. **Why:** the Codex hub shows estimated session length on every card/hero; a local `CAT_EST` + `EST_OVERRIDES` map lives in `src/pages/Codex.jsx` meanwhile — delete it and read `game.estMinutes` once the field lands.
- **File:** `scripts/capture-media.mjs` — capture `codex-<slug>` poster + ~5s loop for every slug in `gameRegistry.GAMES` (~50 surfaces at route `/codex/<slug>`; dark capture only is fine — GameShell is a dark island and the hub falls back to the dark poster). **Why:** Codex.jsx (grid/hero/continue row) and GameShell.jsx (game-over "Up next" thumbs) now request these; the typographic fallback tile ships safely until captured.
- **Note (needs game-owner pass, not shell chrome):** truly devicePixelRatio-crisp canvases require each game to scale its own backing store (`canvas.width = W * dpr` + `ctx.setTransform(dpr,0,0,dpr,0,0)`). The shell cannot mutate `canvas.width` safely — games read it in draw/input logic. Display scaling is already aspect-correct and input-safe (`w-full h-auto` + `getBoundingClientRect` mapping). Recommend a shared `useDprCanvas(ref, W, H)` helper adopted per game by the arcade page owners.
- **FYI:** GameShell now writes `codex.recent` (`[{slug, t}]`, newest first, cap 12) on game mount; the hub's "Continue playing" row reads it with a best-score fallback. Include this key in any future `codex.*` wipe utility.

## B6
- No blocking requests — /physics was rebuilt entirely within `src/pages/PhysicsLab.jsx`.
- **File:** `src/components/ui/Slider.jsx` — the wrapper's rail colour is hardcoded `rgba(255,255,255,0.10)`, which nearly disappears on `html[data-theme="light"]`. Suggest `rgb(var(--line-c) / 0.15)`. Worked around on /physics by keeping all sliders inside `.glass-surface` panels where the rail stays legible.
- Seconding B3's `src/components/ui/Button.jsx` tokenisation request (`secondary`/`ghost` gray-700 borders + gray-200 text on light theme). /physics uses `primary` + `ghost` in floating transport/preset panels; no workaround applied — glass surface keeps it acceptable until the shared fix lands.

## B5
- No blocking cross-file requests — all chess work landed in owned files (`src/pages/Chess.jsx`, `ChessLive.jsx`, `ChessViz.jsx`, `src/components/chess/*` incl. new `chess-theme.css`).
- **File:** `src/styles/luxe.css` — `gradient-text-amber` (flattened to plain `--luxe-fg`) is now unused by all chess surfaces; safe to drop once other pages stop referencing it.
- **Seconding B3** on `src/components/ui/Button.jsx` tokenisation — chess pages use raw styled `<button>`s that predate the wrapper (kept to avoid touching play logic handlers); once the wrapper is tokenised a follow-up pass could migrate the StatusBar/ModeBar buttons.
- **FYI:** board skin is pure CSS (`src/components/chess/chess-theme.css`, imported after chessground base/brown css) — board squares/highlights/coords re-theme via `color-mix` on token channels with zero JS. Piece SVGs are static files and stay as-is (brief's allowed fallback).

## B8
- No blocking cross-file requests — /atoms and /pathfinding landed entirely in `src/pages/Atoms.jsx` and `src/pages/Pathfinding.jsx` (reading, not editing, `src/components/redesign/theme.js` + kit).
- **Seconding B3/B6** on `src/components/ui/Button.jsx` + `Slider.jsx` tokenisation — the new floating map control deck on /pathfinding uses both wrappers over `.glass-surface`, which keeps light-theme contrast acceptable until the shared fix lands.
- **File:** `src/lib/atomsData.js` — `CAT_COLORS` (tailwind `*-500/10` class map) is now unused by Atoms.jsx (replaced by a theme-aware programmatic hue table local to the page); safe to drop if no other consumer.
- **FYI (coordinator):** the impeccable design hook repeatedly flags `gradient-text` in Atoms.jsx/Pathfinding.jsx — remaining hits are the sanctioned brand `gradient-text-amber`/`.text-grad` house style per CLAUDE.md, treated as sanctioned exceptions, not fixed.
- **FYI:** /pathfinding fullscreen bg + canvas, map palette, POI label halo/ink all re-resolve from tokens on `themechange`; if a future `data-route-kind="app"` flag is applied to /pathfinding (grain removal), nothing else needs to change.

## B7
- No blocking cross-file requests — /chernobyl landed entirely in `src/pages/Chernobyl.jsx` + new `src/components/chernobyl/` (CoreChannelMap, InstrumentCluster, ScramButton, AccidentReplay, DangerEffects). API layer untouched.
- **Seconding B3** on `src/components/ui/Button.jsx` tokenisation — the AZ-5 ScramButton uses `variant="danger"` (raw rose-200/400/500 palette classes). Worked around by painting the solid rose cap on a wrapper disc and placing the whole desk inside a `data-theme="dark"` island so contrast holds in light theme; can be simplified once the wrapper is tokenised.
- **FYI (coordinator, no action needed):** Chernobyl's backend callers are bespoke in-page fetches (`/api/chernobyl/simulate`, `/scenario/az5`, `/scenarios`) predating this pass; they were left byte-identical per the API hard rule. A later pass could hoist the URLs into `src/api/endpoints.js`.

## B10
- No blocking cross-file requests — all AI-studio work landed in owned files (21 pages/components + new `src/components/redesign/studio/{StudioHeader,StatusChip,EmptyState}.jsx`).
- **Seconding B3** on `src/components/ui/Button.jsx` + `Slider.jsx` tokenisation — studio pages use `primary`/`secondary` heavily; worked around by keeping raw action buttons on `bg-accent text-accent-ink` and chrome on `border-line-strong bg-surface-1/60`.
- **File:** `src/styles/luxe.css` — studio pages still consume `luxe-card`/`luxe-btn`/`luxe-textarea`/`--luxe-surface-hi`; all resolve to token channels already (verified), so no change needed — FYI only so nobody deletes them during cleanup.
- **FYI (coordinator):** antd `Modal`/`Tabs`/`Upload.Dragger` internals on AIVideo/ImageEnhancer/AIChat still carry antd default chrome in light theme; themed per-instance via `styles.content` vars where owned, but a global antd token bridge (A1 scope) would be cleaner.
- **FYI:** lane hues were mapped per-family to config tokens — amber→`accent`, rose→`accent-rose`, cyan→`accent-cyan`, emerald→`accent-emerald`, fuchsia/violet/purple→`accent-fuchsia` — so each lane keeps its identity tint while staying token-only.

## B9
- **File:** `scripts/capture-media.mjs` / media manifest — add capture slugs for science sub-modules (`/science/apod`, `/science/asteroids`, …) and explore sub-modules (`/explore/pokedex`, …). **Why:** Science/Explore hub cards now render a typographic header tile (mono `./{id}` + hue radial + ghost text); real MediaPoster screenshots would be a drop-in upgrade — the tile is the designed fallback either way. Science keeps its live telemetry previews (APOD/EPIC/ISS) where available.
- **Seconding B3/B6** on `src/components/ui/Button.jsx` + `Slider.jsx` tokenisation — StepControls (algorithm transport bar) and every science/explore module panel use both wrappers; `StepControls` keeps `accent="amber"` on the speed Slider, so once the wrapper maps `amber`→`var(--accent)` nothing on my side needs touching.
- **FYI:** `src/components/science/ModuleShell.jsx` `accentFor(tone)` API is unchanged — the 11 tone keys now alias onto 6 token hue sets (`accent`/`--cat-ai`/`--cat-game`/`--cat-eng`/`--cat-sim`/`--cat-tool`/`--rose`), so the 11 science module pages that call it re-theme with zero edits.
- **FYI:** per-page footer CTA removed from Science.jsx ("Try the rest of the lab") per the MegaFooter rule; no other owned page had one.

## B11
- **File:** `src/components/qr/QRScenes3D.jsx`, `TattooStudio.jsx`, `VisionStudio.jsx` — not in my ownership list, so untouched. They render inside the retokenised QRCompiler page; whoever owns them should sweep for raw hex/amber/emerald classes so the 3D/Tattoo/Vision tabs match the 2D editor chrome.
- **File:** `src/components/loaders/LuxeLoader` — QRShare uses `variant='qr'`; if the loader still carries hardcoded amber/purple hex, it needs the token pass (not mine to edit).
- **Seconding** the `fg-muted` / `fg-primary` legacy aliases question: QRCompiler/QRShare use `text-fg-muted`/`text-fg-primary` heavily. I left them (they're config tokens, not raw colors), but if the kit wants them collapsed into `ink-2`/`ink-1`, that's a safe codemod across both files.
- **FYI:** QR quiet-zone colors (`#ffffff` bg, `#0a0a0e` fg defaults, `#fff`/`#000` damage-sim fills) are functional QR data, deliberately NOT tokenized — a theme-reactive QR background would break scanning and the saved PNG pipeline.

## B12
- **File:** `src/index.css` — the impeccable design hook flags one unresolved finding at `gradient-text:52` (persisted across my whole session). Not in my ownership list, so untouched; whoever owns the global stylesheet should resolve or sanction it.
- **Seconding B3/B6/B7/B8/B9/B10** on `src/components/ui/Button.jsx` tokenisation — the new RouteErrorBoundary fallback and /404 page use `primary`/`secondary` over `.glass-surface`, which keeps light-theme contrast acceptable until the shared fix lands.
- **FYI (coordinator):** `src/components/redesign/nav/Navbar.jsx` (kit navbar) appears unmounted — the live navbar is `src/components/Navbar.jsx` (now fully retokenised, glass pill, both themes). Candidate for deletion during cleanup to avoid a second drifting navbar.
- **FYI:** App.jsx's old catch-all (`<Navigate to='/' replace />`) was replaced with the new lazy `/404` page per the brief — any deep link that used to silently bounce home now lands on the searchable NotFound surface.
- **File:** `scripts/capture-media.mjs` / media manifest — CommandPalette rows now request `MediaPoster` slugs derived from route paths (`/` → `home`, `/ai-video?tab=cinema` → `ai-video-cinema`); any route without a captured poster renders the typographic fallback (safe, but captures would upgrade the palette).
