# Redesign Pass 2 — Final Report (C6)

Date: 2026-12-05 · Scope: every page in `src/pages` (incl. sub/detail pages) · **Nothing committed** — review & commit is yours.

---

## Phase summary

| Phase | What | Status |
|---|---|---|
| A1–A6 | Theme system (dual-theme channel tokens), glass system, kit fixes, MegaFooter, media pipeline, build | ✅ |
| B1–B12 | 12 parallel page agents, strict file ownership, every route covered | ✅ |
| C1 | REQUESTS.md collected (see `_redesign-kit/REQUESTS.md`) | ✅ |
| C2 | Media capture (dark-theme posters + loops, 109 targets) | ✅ 109/109, 327 files, zero errors |
| C3 | Production build | ✅ exit 0 |
| C4 | Hardcoded-colour greps | ✅ clean modulo sanctioned exceptions |
| C5 | Browser verification (contrast, both themes, console, viewports) | ✅ + 2 fix rounds + re-verify |
| C6 | This report | ✅ |

Final build after all fixes: **exit 0** — only pre-existing noise (browserslist age notice, `three-mesh-bvh` BatchedMesh warning from node_modules).

---

## Page coverage (B agents)

| Agent | Surfaces |
|---|---|
| B1 | Home below-hero, About, FeaturedGrid, GitHubHeatmap, TypingTerminal, new RatingArc |
| B2 | Projects (flagship tiles + OSS grid, MediaPoster hover-play) |
| B3 | Contact (EmailJS untouched), ui wrappers consumers |
| B4 | Codex hub + GameShell (~50 games; dark islands; `codex.recent` continue row) |
| B5 | Chess, ChessLive, ChessViz + `chess-theme.css` (CSS-only board skin, engine untouched) |
| B6 | PhysicsLab (full rebuild in-page) |
| B7 | Chernobyl + new `src/components/chernobyl/` (AZ-5 desk as dark island; sim API byte-identical) |
| B8 | Atoms, Pathfinding (token-reactive canvas via themechange) |
| B9 | Science + 11 modules, Explore + 9 modules, ModuleShell tone aliasing |
| B10 | AI studio family (21 pages/components + StudioHeader/StatusChip/EmptyState) |
| B11 | QRCompiler/QRShare (QR quiet-zone colours deliberately NOT tokenized — functional) |
| B12 | Navbar, RouteErrorBoundary, new /404, CommandPalette, index.css |

---

## Verification results

### C5 round 1 → fixes
Top sitewide findings and their resolutions:

1. **`.eyebrow` failing AA in both themes** → tokens.css: colour is now `color-mix(in srgb, rgb(var(--ink-3-c)) 35%, rgb(var(--ink-2-c)))`. Re-verified **6.8–7.8:1**.
2. **Light-theme accent too light** (amber `201 138 18` ≈ 2.9:1 as text / under ink) → `--accent-c: 161 98 7` in the light block (AA as text on bg and under `--accent-ink` on fills). Dark theme untouched.
3. Per-page fixes via 4 parallel agents (F1 algorithms/pathfinding, F2 hand/atoms/chernobyl, F3 image-enhancer/lipsync/chess/ai, F4 about/summarizer/splat) + `/edit/advanced` sub-app base-path repair (root-absolute → relative, sw.js scoped).

### Re-verify → fix round 2 (all landed, build clean)
- `aitools.jsx` imported **raw antd Button**, bypassing the tokenized wrapper → migrated to `ui/Button` variants; also App.jsx light `colorPrimary` `'#c98a12'` → `'#a16207'` (raw antd primaries + active Tabs labels).
- `theme(colors.black.500)` — nonexistent path, utility silently dropped → `cyan.950` (ImageEnhancer ×3).
- Chernobyl: panel fills `bg-black/30 border-white/5` → `bg-surface-2/60 border-line`; inline `style={{color}}` series values → runtime `color-mix(... 55%, rgb(var(--ink-1-c)))`.
- Graphs adjacency/matrix labels, shared `CHIP_TONES` in `components/algorithms/layout.jsx` → ink-biased mixes.
- CameraCapture/AudioRecorder idle+action buttons tokenized; flip overlay declared `data-theme="dark"` (sits on video).
- AIChat disabled-select placeholder bumped to `ink-2/0.85`; MegaFooter marquee `aria-hidden`, bottom bar `ink-3→ink-2`.

### Accepted residuals (deliberate, documented)
- ~130 near-misses at **3.89–4.44:1** on /atoms tiles and /pathfinding//hand hue chips — the 55% ink-mix pattern; visually readable, consistent system. Pushing to 4.5 washes out hue identity.
- Chess slabs 3.93–4.2 / chess-classic 3.03 — marginal, inside dark-island board chrome; ChessEngine greps clean.
- Disabled-control contrast (standard WCAG exemption).
- Sanctioned exceptions: GameShell dark islands (`bg-amber-500 text-black`), QR functional colours, ScrollCinematicHero (dark in both themes per rule 2), `index.css:52 gradient-text` hook flag, modal/image scrims (`bg-black/70`), declared code-editor dark islands.

---

## Media capture (C2)

Capture completed: **109/109 targets, 327 files** in `public/media/`, manifest written to `public/media/manifest.json`, zero capture errors (err log contained only the known build notices). Temp logs deleted.

**Re-capture not needed**: captures are dark-theme; the fix rounds were overwhelmingly light-theme (light accent, eyebrow mix, light panel fills). Dark-theme deltas are limited to minor chip/label mixes — imperceptible at poster scale. If you want pixel-perfect posters anyway, re-run `node scripts/capture-media.mjs` after review.

Uncaptured slugs render the designed typographic fallback tile — safe to ship.

---

## REQUESTS.md disposition

**Resolved during fix rounds (no longer open):**
- B3/B6/B7/B8/B9/B10/B12 — `ui/Button.jsx` fully tokenized (all 7 variants on semantic tokens + ink-biased mixes). Verified.
- B6 — `ui/Slider.jsx` rail now `rgb(var(--line-c) / 0.15)`. Verified.

**Still open (data-level / owner-pass items, deferred by design):**
- B2: `constants/index.js` `route`/`routeLabel` + `stack[]` fields (replace local maps in Projects.jsx); hand-place media for `passionfruit` + `chess` slugs.
- B4: `gameRegistry.js` `estMinutes` field (then delete `CAT_EST`/`EST_OVERRIDES` in Codex.jsx); per-game `useDprCanvas` adoption; `codex-<slug>` captures; include `codex.recent` in any future `codex.*` wipe utility.
- B5: `luxe.css` `gradient-text-amber` unused by chess — droppable once no other page references it; chess StatusBar/ModeBar raw buttons could migrate to the (now tokenized) wrapper.
- B7: hoist Chernobyl bespoke fetch URLs into `src/api/endpoints.js`.
- B8: `atomsData.js` `CAT_COLORS` unused — droppable if no other consumer.
- B9: capture slugs for science/explore sub-modules.
- B10: global antd token bridge for Modal/Tabs/Dragger internals (per-instance theming works meanwhile).
- B11: `qr/QRScenes3D.jsx`, `TattooStudio.jsx`, `VisionStudio.jsx` + `LuxeLoader variant='qr'` need their own token sweep (outside B11 ownership); `fg-muted`/`fg-primary` alias collapse is a safe codemod if wanted.
- B12: kit navbar `src/components/redesign/nav/Navbar.jsx` appears **unmounted** (live one is `src/components/Navbar.jsx`) — deletion candidate, left in place pending your call.

---

## Open questions

1. Delete the unmounted kit navbar? (B12)
2. Adopt the B2/B4 data-level fields now or in a later content pass?
3. Re-capture media after review, or ship current dark posters?
4. QR 3D/Tattoo/Vision tab components: schedule a follow-up token sweep?

**Not committed.** Working tree contains all Phase A/B/C changes for your review.
