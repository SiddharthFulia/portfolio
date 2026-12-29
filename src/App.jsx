import { lazy, Suspense, useEffect, useState } from "react";
import { Route, BrowserRouter as Router, Routes, useLocation, useParams, Navigate } from "react-router-dom";
import { ConfigProvider, theme } from "antd";
import { Navbar } from "./components";
import MegaFooter from './components/redesign/sections/MegaFooter';
import BackToTop from './components/BackToTop';
import EasterEgg from './components/EasterEgg';
import RouteErrorBoundary from './components/RouteErrorBoundary';
import NoticeStack from './components/NoticeStack';
import { VaultProvider } from './contexts/VaultContext';
import VaultModal from './components/VaultModal';
// Redesign kit (Dec 2026) — Lenis smooth scroll + gradient top progress bar.
// Both respect prefers-reduced-motion (SmoothScroll no-ops). Inner scroll
// areas (chat list, chess side panels, Monaco, Analyze stdout) are opted out
// via `data-lenis-prevent`. Route changes themselves use the plain CSS
// .page-fade-in (see <PageFade> below) — the old AnimatePresence gradient
// curtain was deleted 2026-12.
import SmoothScroll from './components/redesign/motion/SmoothScroll';
import ScrollProgress from './components/redesign/ui/ScrollProgress';
import CommandPalette from './components/redesign/nav/CommandPalette';
import ViewTransitionNav from './components/ViewTransitionNav';
import { installRoutePrefetch } from './lib/routePrefetch';
import { installPerfTier } from './lib/perfTier';
import { installScrollPerf } from './lib/scrollPerf';
import { installGlassGating } from './lib/glassObserver';
import { installMotion } from './components/redesign/motion';
import { AI_HOME, LEGACY_AI_PATHS, aiTitle, isAIPath, isChatPath, isEditorPath } from './data/aiStudios';
import AISection from './pages/ai/AISection';

// Lazy import wrapper that auto-recovers from Vite/Vercel chunk-hash
// mismatches. After a deploy, an open tab still has the OLD index.html
// referencing chunks with old hashes (e.g. ImageEnhancer-559d1b9a.js).
// New build replaced those chunks with new hashes (-72ac1f00.js), so the
// fetch 404s and `Failed to fetch dynamically imported module` throws, or
// `Unable to preload CSS` when the page's style file is the one that is gone.
// One hard-reload pulls the new index.html which references the right
// chunks. We key the throttle off the FAILING CHUNK URL so navigating
// through two stale routes back-to-back each gets its own reload chance
// — a single global throttle burns through with one route and surfaces
// the second as a crash, which is exactly what the user kept seeing.
export const CHUNK_RE = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i;
const URL_RE = /(?:https?:\/)?\/\S+?\.(?:m?js|css)\b/;
const RELOAD_KEY_PREFIX = 'sid-chunk-reload:';

export function tryChunkReload(err) {
  const msg = err?.message || (typeof err === 'string' ? err : '');
  if (!msg || !CHUNK_RE.test(msg)) return false;
  const m = URL_RE.exec(msg);
  const key = `${RELOAD_KEY_PREFIX}${m ? m[0] : 'unknown'}`;
  const last = Number(sessionStorage.getItem(key) || '0');
  // 5min per-URL cooldown — long enough that a genuine 404 doesn't loop,
  // short enough that we'll retry after the next deploy if it happens.
  if (Date.now() - last <= 5 * 60_000) return false;
  sessionStorage.setItem(key, String(Date.now()));
  window.location.reload();
  return true;
}

const lazyWithReload = (importFn) => lazy(() =>
  importFn().catch((err) => {
    if (tryChunkReload(err)) {
      // Never-resolving promise keeps the Suspense fallback up while the
      // browser tears down for reload — React never sees the throw.
      return new Promise(() => {});
    }
    throw err;
  })
);
// Route-change motion lives in <PageFade> below (plain CSS fade-in, no
// exit animation). VaultGate is used inline inside each page (only for
// the "Save to Vault" toggle), not as a page-level gate.

/* ── Lazy page imports ── */
const Home = lazyWithReload(() => import("./pages/Home"));
const About = lazyWithReload(() => import("./pages/About"));
const Projects = lazyWithReload(() => import("./pages/Projects"));
const Contact = lazyWithReload(() => import("./pages/Contact"));
const Lab = lazyWithReload(() => import("./pages/Lab"));
const Learn = lazyWithReload(() => import("./pages/Learn"));
const Algorithms = lazyWithReload(() => import("./pages/Algorithms"));
const AlgorithmsShell = lazyWithReload(() => import("./pages/AlgorithmsShell"));

/* ── Algorithms topic pages (30 total). Every route lives at
 *    /algorithms/:slug and mounts a page that composes shared
 *    primitives from src/components/algorithms. Kept as separate
 *    chunks so each visualiser is only fetched when its route is
 *    hit — the hub page stays lean. */
const AlgArrays          = lazyWithReload(() => import("./pages/algorithms/Arrays"));
const AlgLinkedLists     = lazyWithReload(() => import("./pages/algorithms/LinkedLists"));
const AlgStacks          = lazyWithReload(() => import("./pages/algorithms/Stacks"));
const AlgQueues          = lazyWithReload(() => import("./pages/algorithms/Queues"));
const AlgHashTables      = lazyWithReload(() => import("./pages/algorithms/HashTables"));
const AlgGraphs          = lazyWithReload(() => import("./pages/algorithms/Graphs"));
const AlgTrees           = lazyWithReload(() => import("./pages/algorithms/Trees"));
const AlgBST             = lazyWithReload(() => import("./pages/algorithms/BST"));
const AlgBalancedTrees   = lazyWithReload(() => import("./pages/algorithms/BalancedTrees"));
const AlgHeaps           = lazyWithReload(() => import("./pages/algorithms/Heaps"));
const AlgTries           = lazyWithReload(() => import("./pages/algorithms/Tries"));
const AlgSegmentTrees    = lazyWithReload(() => import("./pages/algorithms/SegmentTrees"));
const AlgFenwickTrees    = lazyWithReload(() => import("./pages/algorithms/FenwickTrees"));
const AlgDSU             = lazyWithReload(() => import("./pages/algorithms/DSU"));
const AlgMST             = lazyWithReload(() => import("./pages/algorithms/MST"));
const AlgDivideConquer   = lazyWithReload(() => import("./pages/algorithms/DivideConquer"));
const AlgSorting         = lazyWithReload(() => import("./pages/algorithms/Sorting"));
const AlgSearching       = lazyWithReload(() => import("./pages/algorithms/Searching"));
const AlgSieve           = lazyWithReload(() => import("./pages/algorithms/Sieve"));
const AlgKMP             = lazyWithReload(() => import("./pages/algorithms/KMP"));
const AlgGreedyIntervals = lazyWithReload(() => import("./pages/algorithms/GreedyIntervals"));
const AlgGreedyKnapsack  = lazyWithReload(() => import("./pages/algorithms/GreedyKnapsack"));
const AlgDPKnapsack      = lazyWithReload(() => import("./pages/algorithms/DPKnapsack"));
const AlgDPLCS           = lazyWithReload(() => import("./pages/algorithms/DPLCS"));
const AlgDPLIS           = lazyWithReload(() => import("./pages/algorithms/DPLIS"));
const AlgConvexHull      = lazyWithReload(() => import("./pages/algorithms/ConvexHull"));
const AlgGraphTraversal  = lazyWithReload(() => import("./pages/algorithms/GraphTraversal"));
const AlgFloydWarshall   = lazyWithReload(() => import("./pages/algorithms/FloydWarshall"));
const AlgDijkstraBellman = lazyWithReload(() => import("./pages/algorithms/DijkstraBellman"));
const AlgTopologicalSort = lazyWithReload(() => import("./pages/algorithms/TopologicalSort"));
// /creative was merged into /lab (30 demos, one page). Old URLs now
// redirect via the route below — no more standalone Creative page.
const ChessViz = lazyWithReload(() => import("./pages/ChessViz"));
const ChessPage = lazyWithReload(() => import("./pages/Chess"));
const ChessLive = lazyWithReload(() => import("./pages/ChessLive"));
const Science = lazyWithReload(() => import("./pages/Science"));
const ScienceModule = lazyWithReload(() => import("./pages/ScienceModule"));
const FaceDetection = lazyWithReload(() => import("./pages/FaceDetection"));
const Explore = lazyWithReload(() => import("./pages/Explore"));
const ExploreModule = lazyWithReload(() => import("./pages/ExploreModule"));
/* ── AI section — every page under /ai shares the AISection layout ── */
const AIHub = lazyWithReload(() => import("./pages/ai/AIHub"));
const AgentChat = lazyWithReload(() => import("./pages/ai/AgentChat"));
const Sentinel = lazyWithReload(() => import("./pages/Sentinel"));
const SentinelReplay = lazyWithReload(() => import("./pages/SentinelReplay"));
const AIVideo = lazyWithReload(() => import("./pages/AIVideo"));
const ImageEnhancer = lazyWithReload(() => import("./pages/ImageEnhancer"));
const Dragon3D = lazyWithReload(() => import("./pages/Dragon3D"));
const Deepfake = lazyWithReload(() => import("./pages/Deepfake"));
const Settings = lazyWithReload(() => import("./pages/Settings"));
const Runner = lazyWithReload(() => import("./pages/Runner"));
const SummarizerPage = lazyWithReload(() => import("./pages/SummarizerPage"));
const YoutubeDl = lazyWithReload(() => import("./pages/YoutubeDl"));
const HandTracking = lazyWithReload(() => import("./pages/HandTracking"));
const LipSync = lazyWithReload(() => import("./pages/LipSync"));
const AudioStudio = lazyWithReload(() => import("./pages/AudioStudio"));
const AIVideoDetail = lazyWithReload(() => import("./pages/AIVideoDetail"));
const ImageEnhancerDetail = lazyWithReload(() => import("./pages/ImageEnhancerDetail"));
const LipsyncDetail = lazyWithReload(() => import("./pages/LipsyncDetail"));
const AudioDetail = lazyWithReload(() => import("./pages/AudioDetail"));
const CinemaDetail = lazyWithReload(() => import("./pages/CinemaDetail"));
const CinemaRenderPage = lazyWithReload(() => import("./pages/CinemaRenderPage"));
const SplatViewer = lazyWithReload(() => import("./pages/SplatViewer"));
const Showreel = lazyWithReload(() => import("./pages/Showreel"));
const RoomDesign = lazyWithReload(() => import("./pages/RoomDesign"));
const VideoEditor         = lazyWithReload(() => import("./pages/VideoEditor"));
const VideoEditorProject  = lazyWithReload(() => import("./pages/VideoEditorProject"));
const VideoEditorAdvanced = lazyWithReload(() => import("./pages/VideoEditorAdvanced"));
const VideoLibrary        = lazyWithReload(() => import("./pages/VideoLibrary"));
const Realism             = lazyWithReload(() => import("./pages/Realism"));
const RealismLibrary      = lazyWithReload(() => import("./pages/RealismLibrary"));
const RealismJob          = lazyWithReload(() => import("./pages/RealismJob"));
const SimpleGame          = lazyWithReload(() => import("./pages/SimpleGame"));
const PhysicsLab          = lazyWithReload(() => import("./pages/PhysicsLab"));
const Pathfinding         = lazyWithReload(() => import("./pages/Pathfinding"));
const Chernobyl           = lazyWithReload(() => import("./pages/Chernobyl"));
const Atoms               = lazyWithReload(() => import("./pages/Atoms"));
const GestureMemes        = lazyWithReload(() => import("./pages/GestureMemes"));
const GestureHammy        = lazyWithReload(() => import("./pages/GestureHammy"));
const Osint               = lazyWithReload(() => import("./pages/OsintHub"));
const QRCompiler          = lazyWithReload(() => import("./pages/QRCompiler"));
const QRShare             = lazyWithReload(() => import("./pages/QRShare"));
const NotFound            = lazyWithReload(() => import("./pages/NotFound"));

/* ── Codex hub + games ──
 * (Formerly "/arcade" — renamed 2026-09 to reflect a curated, expert-
 * crafted collection rather than a generic arcade site. The hub lives
 * at /codex; each game gets its own /codex/<slug> route. Old /arcade
 * URLs redirect to /codex so shared links keep working. Files on disk
 * still live under src/pages/arcade/ + src/components/arcade/ — we
 * only renamed the hub file (Codex.jsx) to avoid churning 60+ others.) */
const Codex = lazyWithReload(() => import("./pages/Codex"));

const ArcadeBreakout        = lazyWithReload(() => import("./pages/arcade/Breakout"));
const ArcadeSpaceInvaders   = lazyWithReload(() => import("./pages/arcade/SpaceInvaders"));
const ArcadeAsteroids       = lazyWithReload(() => import("./pages/arcade/Asteroids"));
const ArcadeMissileCommand  = lazyWithReload(() => import("./pages/arcade/MissileCommand"));
const ArcadeFrogger         = lazyWithReload(() => import("./pages/arcade/Frogger"));
const ArcadeTetris          = lazyWithReload(() => import("./pages/arcade/Tetris"));
const ArcadeTwenty48        = lazyWithReload(() => import("./pages/arcade/Twenty48"));
const ArcadeSudoku          = lazyWithReload(() => import("./pages/arcade/Sudoku"));
const ArcadeMinesweeper     = lazyWithReload(() => import("./pages/arcade/Minesweeper"));
const ArcadeWordle          = lazyWithReload(() => import("./pages/arcade/Wordle"));
// Logic puzzle pack — Nikoli-style deduction games that replaced the
// retired Card / gambling pack (Solitaire, Blackjack, Poker, Baccarat,
// Rummy pulled 2026-09 as they didn't fit a professional portfolio).
const ArcadeSlitherlink     = lazyWithReload(() => import("./pages/arcade/Slitherlink"));
const ArcadeNurikabe        = lazyWithReload(() => import("./pages/arcade/Nurikabe"));
const ArcadeNonogram        = lazyWithReload(() => import("./pages/arcade/Nonogram"));
const ArcadeHitori          = lazyWithReload(() => import("./pages/arcade/Hitori"));
const ArcadeMasyu           = lazyWithReload(() => import("./pages/arcade/Masyu"));
const ArcadeKakuro          = lazyWithReload(() => import("./pages/arcade/Kakuro"));
const ArcadeLightsOut       = lazyWithReload(() => import("./pages/arcade/LightsOut"));
const ArcadeBridgesHashi    = lazyWithReload(() => import("./pages/arcade/BridgesHashi"));
const ArcadePegSolitaire    = lazyWithReload(() => import("./pages/arcade/PegSolitaire"));
const ArcadeRushHour        = lazyWithReload(() => import("./pages/arcade/RushHour"));
const ArcadeConnectFour     = lazyWithReload(() => import("./pages/arcade/ConnectFour"));
const ArcadeReversi         = lazyWithReload(() => import("./pages/arcade/Reversi"));
const ArcadeCheckers        = lazyWithReload(() => import("./pages/arcade/Checkers"));
const ArcadeNineMensMorris  = lazyWithReload(() => import("./pages/arcade/NineMensMorris"));
const ArcadeChineseCheckers = lazyWithReload(() => import("./pages/arcade/ChineseCheckers"));
const ArcadePinball         = lazyWithReload(() => import("./pages/arcade/Pinball"));
const ArcadeGolf            = lazyWithReload(() => import("./pages/arcade/Golf"));
const ArcadeAngrySlings     = lazyWithReload(() => import("./pages/arcade/AngrySlings"));
const ArcadeRopeCutter      = lazyWithReload(() => import("./pages/arcade/RopeCutter"));
const ArcadeLineRider       = lazyWithReload(() => import("./pages/arcade/LineRider"));
const ArcadeFlappy          = lazyWithReload(() => import("./pages/arcade/Flappy"));
const ArcadeDoodleJump      = lazyWithReload(() => import("./pages/arcade/DoodleJump"));
const ArcadeIcyTower        = lazyWithReload(() => import("./pages/arcade/IcyTower"));
const ArcadeSubwayRunner    = lazyWithReload(() => import("./pages/arcade/SubwayRunner"));
const ArcadeTempleRunner    = lazyWithReload(() => import("./pages/arcade/TempleRunner"));
const ArcadePacman          = lazyWithReload(() => import("./pages/arcade/Pacman"));
const ArcadeCentipede       = lazyWithReload(() => import("./pages/arcade/Centipede"));
const ArcadeTempest         = lazyWithReload(() => import("./pages/arcade/Tempest"));
const ArcadeGalaga          = lazyWithReload(() => import("./pages/arcade/Galaga"));
const ArcadeDefender        = lazyWithReload(() => import("./pages/arcade/Defender"));
const ArcadeTowerDefense    = lazyWithReload(() => import("./pages/arcade/TowerDefense"));
const ArcadeMiniRts         = lazyWithReload(() => import("./pages/arcade/MiniRts"));
const ArcadeCityBuilder     = lazyWithReload(() => import("./pages/arcade/CityBuilder"));
const ArcadeSnakeAi         = lazyWithReload(() => import("./pages/arcade/SnakeAi"));
const ArcadeSokoban         = lazyWithReload(() => import("./pages/arcade/Sokoban"));
const ArcadeWhack           = lazyWithReload(() => import("./pages/arcade/Whack"));
const ArcadeSimon           = lazyWithReload(() => import("./pages/arcade/Simon"));
const ArcadeReaction        = lazyWithReload(() => import("./pages/arcade/Reaction"));
const ArcadeRhythmTap       = lazyWithReload(() => import("./pages/arcade/RhythmTap"));
const ArcadeBulletHell      = lazyWithReload(() => import("./pages/arcade/BulletHell"));
const ArcadeGameOfLife      = lazyWithReload(() => import("./pages/arcade/GameOfLife"));
const ArcadePowder          = lazyWithReload(() => import("./pages/arcade/Powder"));
const ArcadeIdleMiner       = lazyWithReload(() => import("./pages/arcade/IdleMiner"));
const ArcadeFarmingSim      = lazyWithReload(() => import("./pages/arcade/FarmingSim"));
const ArcadeFishingSim      = lazyWithReload(() => import("./pages/arcade/FishingSim"));

import GlassFilter from './components/GlassFilter';

/* ── Skeleton building blocks ──
 * Every Suspense fallback now uses the branded <PageBoot /> — a full
 * screen LuxeLoader (cosmos variant) with a rotating quip. Old hand-
 * rolled pulse blocks + antd PageLoader are kept dormant below only
 * so anything still referencing them in a stale chunk doesn't crash;
 * they're unreferenced in the live route table.
 */
import { PageBoot } from './components/loaders';
const B = "animate-pulse bg-slate-200 rounded";
const BD = "animate-pulse bg-surface-2 rounded";

// About / Projects / Contact were rewritten with a dark theme (#0a0a0e
// matches their <section> bg). The old skeleton was bg-slate-200, which
// caused a white flash before the page rendered — visibly jarring.
// Now matches the page bg so the transition is invisible.
const LightPageSkeleton = () => (
  <div className="min-h-screen bg-bg pt-28 px-6 pb-16">
    <div className="max-w-5xl mx-auto space-y-8">
      <div className={`${BD} h-10 w-64`} />
      <div className={`${BD} h-5 w-96 max-w-full`} />
      <div className="space-y-4 mt-8">
        {[1,2,3].map(i => <div key={i} className={`${BD} h-28`} style={{borderRadius:12}} />)}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6">
        {[1,2,3,4,5,6].map(i => <div key={i} className={`${BD} h-20`} style={{borderRadius:10}} />)}
      </div>
    </div>
  </div>
);

const HomeSkeleton = () => (
  <div className="w-full h-screen flex items-center justify-center bg-gradient-to-b from-sky-100 to-sky-200">
    <div className="w-14 h-14 border-3 border-blue-400 border-t-transparent rounded-full animate-spin" />
  </div>
);

const DarkPageSkeleton = () => (
  <div className="min-h-screen bg-bg pt-28 px-6">
    <div className="max-w-6xl mx-auto space-y-6">
      <div className={`${BD} h-12 w-72`} />
      <div className={`${BD} h-5 w-96 max-w-full`} />
      <div className="flex gap-6 mt-4">
        {[1,2,3].map(i => <div key={i} className={`${BD} h-8 w-20`} />)}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mt-6">
        {[...Array(8)].map((_, i) => <div key={i} className={`${BD} h-32`} style={{borderRadius:12}} />)}
      </div>
    </div>
  </div>
);

const ScienceSkeleton = () => (
  <div className="min-h-screen bg-bg pt-28 px-6">
    <div className="max-w-6xl mx-auto space-y-6">
      <div className={`${BD} h-6 w-32`} style={{borderRadius:20}} />
      <div className={`${BD} h-16 w-80`} />
      <div className={`${BD} h-5 w-[28rem] max-w-full`} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
        {[...Array(10)].map((_, i) => <div key={i} className={`${BD} h-24`} style={{borderRadius:16}} />)}
      </div>
    </div>
  </div>
);

const ScienceModuleSkeleton = () => (
  <div className="min-h-screen bg-bg pt-28 px-6">
    <div className="max-w-6xl mx-auto space-y-5">
      <div className={`${BD} h-4 w-28`} />
      <div className="flex items-center gap-3">
        <div className={`${BD} h-1 w-12`} />
        <div className={`${BD} h-10 w-64`} />
      </div>
      <div className={`${BD} h-px w-full`} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
        {[1,2,3,4].map(i => <div key={i} className={`${BD} h-24`} style={{borderRadius:12}} />)}
      </div>
      <div className={`${BD} h-64 w-full`} style={{borderRadius:12}} />
    </div>
  </div>
);

const AIVideoSkeleton = () => (
  <div className="min-h-screen bg-bg pt-28 px-5 sm:px-6">
    <div className="max-w-6xl mx-auto space-y-5">
      <div className={`${BD} h-6 w-44`} style={{borderRadius:20}} />
      <div className={`${BD} h-12 w-72`} />
      <div className={`${BD} h-4 w-96 max-w-full`} />
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mt-4">
        <div className="lg:col-span-3 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {[1,2].map(i => <div key={i} className={`${BD} h-20`} style={{borderRadius:12}} />)}
          </div>
          <div className={`${BD} h-24`} style={{borderRadius:12}} />
          <div className="grid grid-cols-4 gap-3">
            {[1,2,3,4].map(i => <div key={i} className={`${BD} h-14`} style={{borderRadius:8}} />)}
          </div>
          <div className={`${BD} h-12`} style={{borderRadius:8}} />
        </div>
        <div className="lg:col-span-2">
          <div className={`${BD}`} style={{aspectRatio:'9/16',borderRadius:16}} />
        </div>
      </div>
    </div>
  </div>
);

const ContactSkeleton = () => (
  <div className="min-h-screen bg-bg pt-28 px-6 pb-16">
    <div className="max-w-5xl mx-auto">
      <div className={`${BD} h-10 w-48 mb-6`} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className={`${BD} h-14`} style={{borderRadius:8}} />)}
          <div className={`${BD} h-32`} style={{borderRadius:8}} />
          <div className={`${BD} h-12 w-40`} style={{borderRadius:8}} />
        </div>
        <div className={`${BD} h-80`} style={{borderRadius:16}} />
      </div>
    </div>
  </div>
);

/* ── Legacy /arcade/<slug> → /codex/<slug> redirect helper ──
 * The site's game hub was renamed from /arcade to /codex in 2026-09.
 * Preserving the slug through the redirect (rather than dumping every
 * legacy URL onto /codex) means old bookmarks and shared game links
 * still land on the specific game they used to point at. */
const ArcadeSlugRedirect = () => {
  const { slug } = useParams();
  return <Navigate to={`/codex/${slug || ''}`} replace />;
};

/* ── Legacy AI URLs → their home under /ai ──
 * Before 2026-12 every AI tool had its own top-level URL (/ai-video,
 * /cinema, /lipsync…). LEGACY_AI_PATHS maps old prefix → new prefix;
 * swapping only the prefix on the raw pathname keeps ids, sub-pages and
 * their encoding intact, and query, hash and location.state ride along. */
const MovedPrefix = ({ from, to }) => {
  const { pathname, search, hash, state } = useLocation();
  return <Navigate to={{ pathname: to + pathname.slice(from.length), search, hash }} state={state} replace />;
};

/* /ai/video/cinema has no page of its own — Cinema is a tab of the video page. */
const CinemaTabRedirect = () => {
  const { search, hash, state } = useLocation();
  const params = new URLSearchParams(search);
  if (!params.has('tab')) params.set('tab', 'cinema');
  return <Navigate to={{ pathname: '/ai/video', search: `?${params}`, hash }} state={state} replace />;
};

/* /ai/:id used to be a chat. Chat ids start with cv_; anything else is a 404. */
const LegacyChatRedirect = () => {
  const { pathname, search, hash, state } = useLocation();
  const id = pathname.slice(AI_HOME.length + 1);
  if (!id.startsWith('cv_')) return <NotFound />;
  return <Navigate to={{ pathname: `/ai/chat/${id}`, search, hash }} state={state} replace />;
};

/* ── Conditional footer ── */
const ConditionalFooter = () => {
  const { pathname } = useLocation();
  // Codex individual game routes own the entire viewport (GameShell owns
  // its own top + bottom bars). Rendering the site footer under them
  // stacks another sticky/absolute strip against the shell's sticky
  // footer — spacing gets awkward and the "immersive" feel breaks.
  if (/^\/codex\/[^/]+/.test(pathname) || /^\/arcade\/[^/]+/.test(pathname)) return null;
  // The chat is an app surface: it fills the viewport, nothing scrolls under it.
  if (isChatPath(pathname) || isEditorPath(pathname)) return null;
  return <MegaFooter />;
};

/* ── Conditional navbar ──
 * The site's main <Navbar /> is `absolute top-0 z-50`. Every arcade
 * (Codex) game mounts its own <GameShell> with a sticky top bar at
 * z-30 — so without a route-gate here, the site Navbar bleeds THROUGH
 * the shell header and its icons overlap the "Resume" button. Fix:
 * hide the site Navbar on individual game routes only (`/codex/<slug>`
 * and the legacy `/arcade/<slug>` redirect surface). The hub pages at
 * `/codex` and `/arcade` still show the Navbar because they need it
 * for wayfinding. */
const ConditionalNavbar = () => {
  const { pathname } = useLocation();
  if (/^\/codex\/[^/]+/.test(pathname) || /^\/arcade\/[^/]+/.test(pathname) || isEditorPath(pathname)) return null;
  return <Navbar />;
};

/* ── Document title manager ──
 * Sets the browser-tab title based on the active route. Previously
 * only a subset of pages (Chess, Settings, AIChat, etc.) called
 * document.title in their own useEffect, so navigating to one of
 * those and then to About / Home left the *previous* page's title
 * stuck. This component runs once on every navigation and writes a
 * route-specific title. Pages that still set document.title locally
 * will fire AFTER this effect and take precedence on their own
 * route — both behaviors are intentional. */
const ROUTE_TITLES = {
  '/'              : 'Siddharth Fulia · AI Engineer',
  '/about'         : 'About · Sid',
  '/projects'      : 'Projects · Sid',
  '/contact'       : 'Contact · Sid',
  '/lab'           : 'Interactive Lab · Sid',
  '/learn'         : 'Algorithms · Sid',
  '/algorithms'    : 'Algorithms · Sid',
  '/chess'         : 'Chess · Sid',
  '/chess-classic' : 'Chess (classic) · Sid',
  '/chess-viz'     : 'Chess Viz · Sid',
  '/hand'          : 'Hand Tracking · Sid',
  '/runner'        : 'Hand Runner · Sid',
  '/game'          : 'Hand Runner · Sid',
  '/simple-game'   : 'Simple Games · Sid',
  '/physics'       : 'Physics Lab · Sid',
  '/engineering'   : 'Physics Lab · Sid',
  '/pathfinding'   : 'Pathfinding Lab · Sid',
  '/routes'        : 'Pathfinding Lab · Sid',
  '/chernobyl'     : 'Chernobyl RBMK · Sid',
  '/atoms'         : 'Atom · Nuclear Playground · Sid',
  '/gesture-memes' : 'Gesture Memes · Sid',
  '/gesture-hammy' : 'Hammy Hamster · Sid',
  '/yt-dl'         : 'YouTube DL · Sid',
  '/science'       : 'Cosmos · NASA hub · Sid',
  '/explore'       : 'Web Playground · Sid',
  '/deepfake'      : 'Persona Studio · Sid',
  '/persona'       : 'Persona Studio · Sid',
  '/settings'      : 'Settings · Sid',
  '/osint'           : 'OSINT Hub · Sid',
  '/tools'           : 'OSINT Hub · Sid',
  '/qr'              : 'QR Compiler · Sid',
  '/qr/s'            : 'Scan · Sid',
  '/codex'           : 'Codex · 55 games · Sid',
  '/arcade'          : 'Codex · 55 games · Sid',
};
const DEFAULT_TITLE = 'Siddharth Fulia · AI Engineer';
const TitleManager = () => {
  const { pathname, search } = useLocation();
  // AI titles come from the AI config; ?tab= matters there (Cinema is a tab).
  const ai = isAIPath(pathname) ? aiTitle(pathname, search) : null;
  useEffect(() => {
    if (ai) { document.title = ai; return; }
    // Exact match first; then prefix match for nested routes
    // like /science/:module, /explore/:module, /render/:id, etc.
    let title = ROUTE_TITLES[pathname];
    if (!title) {
      const prefix = Object.keys(ROUTE_TITLES).find(
        (p) => p !== '/' && pathname.startsWith(p + '/')
      );
      title = prefix ? ROUTE_TITLES[prefix] : DEFAULT_TITLE;
    }
    document.title = title;
  }, [pathname, ai]);
  return null;
};

/* ── Site-wide route error boundary ──
 * Wraps every <Routes> render. Keying it on pathname means each
 * navigation mounts a FRESH boundary instance, so an error on one page
 * doesn't stick around when you move to another. Without this, a render
 * exception in a lazy page bubbles up to the root and unmounts the whole
 * tree → "page just goes blank" feeling the user reported.
 *
 * EXCEPTION: `/algorithms/*` uses a shared layout route (see
 * AlgorithmsShell) that keeps the sidebar mounted across topic
 * navigation. Rekeying the boundary on every pathname change would
 * unmount that shared layout on each sidebar click — the exact flash
 * we're trying to fix. Collapse all algorithm topic paths to one key
 * so the boundary stays stable while the user browses topics.
 *
 * Same for `/ai/*`: AISection keeps its sub-nav mounted and puts its own
 * per-page boundary around the outlet. */
const boundaryKeyFor = (pathname) => {
  if (isAIPath(pathname)) return AI_HOME;
  if (pathname === '/algorithms' || pathname.startsWith('/algorithms/')) {
    return '/algorithms';
  }
  return pathname;
};
const RoutesWithBoundary = ({ children }) => {
  const { pathname } = useLocation();
  return <RouteErrorBoundary key={boundaryKeyFor(pathname)}>{children}</RouteErrorBoundary>;
};

/* ── Page fade ──
 * Replaces the old AnimatePresence + gradient-curtain PageTransition
 * (deleted 2026-12). The new page gets a single 180ms opacity fade-in
 * on mount via the .page-fade-in CSS keyframe (tokens.css) — there is
 * NO exit animation, so the outgoing page never lingers on screen.
 * prefers-reduced-motion kills the keyframe in CSS, so reduced-motion
 * users get an instant swap.
 *
 * Keyed on the TOP-LEVEL path segment (same rule the curtain used):
 * moving within a section (/algorithms/arrays → /algorithms/graphs
 * shared shell, /codex → /codex/tetris) keeps the subtree mounted and
 * doesn't replay the fade. */
const PageFade = ({ children }) => {
  const { pathname } = useLocation();
  return (
    <div key={'/' + (pathname.split('/')[1] || '')} className="page-fade-in vt-page">
      {children}
    </div>
  );
};

/* ── antd theme bridge ──
 * ONE token object serves both themes: every bridged antd token is a CSS
 * var string that resolves from src/styles/tokens.css, so flipping
 * html[data-theme] recolours antd live. This includes popups — Modal /
 * Select / Dropdown / Tooltip render in portals on <body>, outside any
 * data-theme island, but CSS custom properties cascade from <html>, so
 * portaled surfaces resolve the active theme correctly.
 *
 * colorPrimary = rgb(var(--accent-c)) → amber 246 178 60 in dark,
 * darkened amber 161 98 7 in light — visually identical to the old
 * two-object setup. antd can't math hover/active tints out of a var()
 * string (its palette generator needs a parseable colour), so the
 * derived colorPrimary* shades are pinned explicitly with alpha forms.
 * The dark/default `algorithm` still switches per theme so every token
 * we DON'T bridge (errors, fills, shadows) stays theme-correct. */
const ANTD_TOKENS = {
  colorPrimary:            'rgb(var(--accent-c))',
  colorPrimaryHover:       'rgb(var(--accent-c) / 0.85)',
  colorPrimaryActive:      'rgb(var(--accent-c) / 0.72)',
  colorPrimaryBg:          'rgb(var(--accent-c) / 0.12)',
  colorPrimaryBgHover:     'rgb(var(--accent-c) / 0.18)',
  colorPrimaryBorder:      'rgb(var(--accent-c) / 0.4)',
  colorPrimaryBorderHover: 'rgb(var(--accent-c) / 0.6)',
  colorPrimaryText:        'rgb(var(--accent-c))',
  colorPrimaryTextHover:   'rgb(var(--accent-c) / 0.85)',
  colorPrimaryTextActive:  'rgb(var(--accent-c) / 0.72)',
  controlOutline:          'rgb(var(--accent-c) / 0.2)',
  colorBgContainer:        'rgb(var(--surface-1-c))',
  colorBgElevated:         'rgb(var(--surface-2-c))',
  colorBorder:             'var(--line-strong)',
  colorBorderSecondary:    'var(--line)',
  colorText:               'rgb(var(--ink-1-c))',
  colorTextSecondary:      'rgb(var(--ink-2-c))',
  colorTextTertiary:       'rgb(var(--ink-3-c))',
  colorTextQuaternary:     'rgb(var(--ink-3-c) / 0.65)',
  colorTextPlaceholder:    'rgb(var(--ink-3-c))',
  borderRadius: 10,
};

/* Popup-heavy components get their surfaces pinned to the elevated /
 * surface tokens so light-theme popovers read correctly (the old
 * hardcoded per-theme hexes left several popups near-black on paper). */
const ANTD_COMPONENTS = {
  // antd derives these from an unparseable base and lands on black.
  Table: {
    headerBg:                'rgb(var(--surface-2-c))',
    headerColor:             'rgb(var(--ink-1-c))',
    headerSortActiveBg:      'rgb(var(--surface-2-c))',
    headerSortHoverBg:       'rgb(var(--surface-2-c))',
    fixedHeaderSortActiveBg: 'rgb(var(--surface-2-c))',
    bodySortBg:              'rgb(var(--surface-2-c))',
    rowHoverBg:              'rgb(var(--surface-2-c))',
    footerBg:                'rgb(var(--surface-2-c))',
  },
  Tag: {
    defaultBg:    'rgb(var(--surface-2-c))',
    defaultColor: 'rgb(var(--ink-1-c))',
  },
  Modal: {
    contentBg:  'rgb(var(--surface-1-c))',
    headerBg:   'rgb(var(--surface-1-c))',
    footerBg:   'transparent',
    titleColor: 'rgb(var(--ink-1-c))',
  },
  Tabs: {
    itemColor:         'rgb(var(--ink-2-c))',
    itemHoverColor:    'rgb(var(--ink-1-c))',
    itemSelectedColor: 'rgb(var(--accent-c))',
    inkBarColor:       'rgb(var(--accent-c))',
    cardBg:            'rgb(var(--surface-2-c))',
  },
  Upload: {
    // Dragger idle fill — otherwise derived from an unparseable base.
    colorFillAlter: 'rgb(var(--surface-2-c))',
  },
  Select: {
    selectorBg:          'rgb(var(--surface-1-c))',
    optionActiveBg:      'rgb(var(--surface-2-c))',
    optionSelectedBg:    'rgb(var(--accent-c) / 0.15)',
    optionSelectedColor: 'rgb(var(--ink-1-c))',
  },
  Dropdown: {
    controlItemBgHover:       'rgb(var(--surface-2-c))',
    controlItemBgActive:      'rgb(var(--accent-c) / 0.15)',
    controlItemBgActiveHover: 'rgb(var(--accent-c) / 0.22)',
  },
  Tooltip: {
    // Lift the bubble toward ink so it separates from the page in BOTH
    // themes (plain surface-2 vanishes against the dark bg).
    colorBgSpotlight:    'color-mix(in srgb, rgb(var(--surface-2-c)) 85%, rgb(var(--ink-1-c)))',
    colorTextLightSolid: 'rgb(var(--ink-1-c))',
  },
};

/* antd follows <html data-theme> — re-renders on the "themechange"
 * event dispatched by useTheme so every antd surface flips algorithms
 * without a reload. */
const useSiteTheme = () => {
  const [mode, setMode] = useState(() => document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
  useEffect(() => {
    const onChange = (e) => setMode(e.detail?.theme === 'light' ? 'light' : 'dark');
    window.addEventListener('themechange', onChange);
    return () => window.removeEventListener('themechange', onChange);
  }, []);
  return mode;
};

const App = () => {
  const mode = useSiteTheme();
  useEffect(() => { installPerfTier(); installScrollPerf(); installGlassGating(); installRoutePrefetch(); }, []);
  useEffect(installMotion, []);
  return (
    <ConfigProvider theme={{
      algorithm: mode === 'light' ? theme.defaultAlgorithm : theme.darkAlgorithm,
      token: ANTD_TOKENS,
      components: ANTD_COMPONENTS,
    }}>
    <VaultProvider>
    <VaultModal />
    <GlassFilter />
    <main>
      <Router>
        <TitleManager />
        <ViewTransitionNav />
        <ConditionalNavbar />
        <CommandPalette />
        <ScrollProgress />
        <SmoothScroll>
        <PageFade>
          <RoutesWithBoundary>
          <Routes>
          <Route path='/' element={<Suspense fallback={<PageBoot variant="cosmos" />}><Home /></Suspense>} />
          <Route path='/about' element={<Suspense fallback={<PageBoot />}><About /></Suspense>} />
          <Route path='/projects' element={<Suspense fallback={<PageBoot />}><Projects /></Suspense>} />
          <Route path='/contact' element={<Suspense fallback={<PageBoot />}><Contact /></Suspense>} />
          <Route path='/lab' element={<Suspense fallback={<PageBoot />}><Lab /></Suspense>} />
          {/* /learn was renamed to /algorithms — DSA hub rebuilt from
              markdown tutorials into 30 interactive visualisers with
              scrubbable animation, KaTeX proofs, and a real-world use
              case per topic. Old URL kept as a permanent redirect. */}
          <Route path='/learn'      element={<Navigate to='/algorithms' replace />} />
          {/* /algorithms hub is a leaf (index) route rendering the hub.
              Nested `/algorithms/:slug` routes share a layout route that
              renders <TopicShell> ONCE and swaps the topic body via
              <Outlet />. Prevents the whole-page-reload flash the user
              saw when every topic route mounted its own TopicShell. */}
          <Route path='/algorithms'>
            <Route index element={<Suspense fallback={<PageBoot />}><Algorithms /></Suspense>} />
            <Route element={<Suspense fallback={<PageBoot />}><AlgorithmsShell /></Suspense>}>
              <Route path='arrays'           element={<AlgArrays          />} />
              <Route path='linked-lists'     element={<AlgLinkedLists     />} />
              <Route path='stacks'           element={<AlgStacks          />} />
              <Route path='queues'           element={<AlgQueues          />} />
              <Route path='hash-tables'      element={<AlgHashTables      />} />
              <Route path='graphs'           element={<AlgGraphs          />} />
              <Route path='trees'            element={<AlgTrees           />} />
              <Route path='bst'              element={<AlgBST             />} />
              <Route path='balanced-trees'   element={<AlgBalancedTrees   />} />
              <Route path='heaps'            element={<AlgHeaps           />} />
              <Route path='tries'            element={<AlgTries           />} />
              <Route path='segment-trees'    element={<AlgSegmentTrees    />} />
              <Route path='fenwick-trees'    element={<AlgFenwickTrees    />} />
              <Route path='dsu'              element={<AlgDSU             />} />
              <Route path='mst'              element={<AlgMST             />} />
              <Route path='divide-conquer'   element={<AlgDivideConquer   />} />
              <Route path='sorting'          element={<AlgSorting         />} />
              <Route path='searching'        element={<AlgSearching       />} />
              <Route path='sieve'            element={<AlgSieve           />} />
              <Route path='kmp'              element={<AlgKMP             />} />
              <Route path='greedy-intervals' element={<AlgGreedyIntervals />} />
              <Route path='greedy-knapsack'  element={<AlgGreedyKnapsack  />} />
              <Route path='dp-knapsack'      element={<AlgDPKnapsack      />} />
              <Route path='dp-lcs'           element={<AlgDPLCS           />} />
              <Route path='dp-lis'           element={<AlgDPLIS           />} />
              <Route path='convex-hull'      element={<AlgConvexHull      />} />
              <Route path='graph-traversal'  element={<AlgGraphTraversal  />} />
              <Route path='floyd-warshall'   element={<AlgFloydWarshall   />} />
              <Route path='dijkstra-bellman' element={<AlgDijkstraBellman />} />
              <Route path='topological-sort' element={<AlgTopologicalSort />} />
            </Route>
          </Route>
          {/* /creative merged into /lab. Old links redirect to the unified Lab. */}
          <Route path='/creative' element={<Navigate to='/lab' replace />} />
          {/* /chess — new engine-backed page. Old custom-engine version
              still reachable at /chess-classic in case the new one needs
              triage during deploy. */}
          <Route path='/chess'         element={<Suspense fallback={<PageBoot />}><ChessPage /></Suspense>} />
          <Route path='/chess-classic' element={<Suspense fallback={<PageBoot />}><ChessViz /></Suspense>} />
          <Route path='/chess/m/:matchId' element={<Suspense fallback={<PageBoot />}><ChessLive /></Suspense>} />
          <Route path='/science' element={<Suspense fallback={<PageBoot />}><Science /></Suspense>} />
          <Route path='/science/:module' element={<Suspense fallback={<PageBoot />}><ScienceModule /></Suspense>} />
          <Route path='/explore' element={<Suspense fallback={<PageBoot />}><Explore /></Suspense>} />
          <Route path='/explore/:module' element={<Suspense fallback={<PageBoot />}><ExploreModule /></Suspense>} />
          {/* ── AI section ──
              One layout route (AISection) renders the section sub-nav and
              stays mounted while moving between tools; Suspense and the
              per-page error boundary live inside it, around the outlet.
              Studios, tools, titles and the old URLs: src/data/aiStudios.js. */}
          <Route path='/ai' element={<AISection />}>
            <Route index                           element={<AIHub />} />
            <Route path='chat/:chatId?'            element={<AgentChat />} />
            <Route path='summarize'                element={<SummarizerPage />} />
            {/* Generate / browse / delete are open; only the "Save to Vault"
                toggle prompts for the password, inline in each page. */}
            <Route path='video'                    element={<AIVideo />} />
            <Route path='video/:id'                element={<AIVideoDetail />} />
            <Route path='video/cinema'             element={<CinemaTabRedirect />} />
            <Route path='video/cinema/:id'         element={<CinemaDetail />} />
            {/* Resumable live-logs view of a single render attempt. */}
            <Route path='video/cinema/render/:renderId' element={<CinemaRenderPage />} />
            <Route path='video/realism'            element={<Realism />} />
            <Route path='video/realism/library'    element={<RealismLibrary />} />
            <Route path='video/realism/job/:jobId' element={<RealismJob />} />
            <Route path='video/lipsync'            element={<LipSync />} />
            <Route path='video/lipsync/:id'        element={<LipsyncDetail />} />
            <Route path='video/edit'               element={<VideoEditor />} />
            <Route path='video/edit/p/:id'         element={<VideoEditorProject />} />
            <Route path='video/edit/advanced'      element={<VideoEditorAdvanced />} />
            <Route path='video/edit/library'       element={<VideoLibrary />} />
            <Route path='video/showreel'           element={<Showreel />} />
            <Route path='image'                    element={<ImageEnhancer />} />
            <Route path='image/:id'                element={<ImageEnhancerDetail />} />
            <Route path='audio'                    element={<AudioStudio />} />
            <Route path='audio/:id'                element={<AudioDetail />} />
            <Route path='3d'                       element={<Dragon3D />} />
            <Route path='3d/splat'                 element={<SplatViewer />} />
            <Route path='3d/room'                  element={<RoomDesign />} />
            <Route path='vision'                   element={<FaceDetection />} />
            <Route path='vision/sentinel'          element={<Sentinel />} />
            <Route path='vision/sentinel/r/:id'    element={<SentinelReplay />} />
            <Route path=':legacyId'                element={<LegacyChatRedirect />} />
            <Route path='*'                        element={<NotFound />} />
          </Route>
          {LEGACY_AI_PATHS.map(([from, to]) => (
            <Route key={from} path={`${from}/*`} element={<MovedPrefix from={from} to={to} />} />
          ))}
          {/* Vault-gated lane — VaultGate inside the page handles the auth bounce. */}
          <Route path='/deepfake'        element={<Suspense fallback={<PageBoot />}><Deepfake /></Suspense>} />
          {/* Vault-gated admin dashboard — intentionally unlisted in the nav */}
          <Route path='/settings'        element={<Suspense fallback={<PageBoot />}><Settings /></Suspense>} />
          {/* Hand-gesture endless runner — MediaPipe + Three.js */}
          <Route path='/runner'          element={<Suspense fallback={<PageBoot />}><Runner /></Suspense>} />
          <Route path='/game'            element={<Suspense fallback={<PageBoot />}><Runner /></Suspense>} />
          <Route path='/simple-game'     element={<Suspense fallback={<PageBoot />}><SimpleGame /></Suspense>} />
          <Route path='/simple-game/:id' element={<Suspense fallback={<PageBoot />}><SimpleGame /></Suspense>} />
          <Route path='/physics'         element={<Suspense fallback={<PageBoot />}><PhysicsLab /></Suspense>} />
          <Route path='/engineering'     element={<Suspense fallback={<PageBoot />}><PhysicsLab /></Suspense>} />
          <Route path='/pathfinding'     element={<Suspense fallback={<PageBoot />}><Pathfinding /></Suspense>} />
          <Route path='/routes'          element={<Suspense fallback={<PageBoot />}><Pathfinding /></Suspense>} />
          <Route path='/chernobyl'       element={<Suspense fallback={<PageBoot />}><Chernobyl /></Suspense>} />
          <Route path='/atoms'           element={<Suspense fallback={<PageBoot />}><Atoms /></Suspense>} />
          <Route path='/gesture-memes'   element={<Suspense fallback={<PageBoot />}><GestureMemes /></Suspense>} />
          <Route path='/gesture-hammy'   element={<Suspense fallback={<PageBoot />}><GestureHammy /></Suspense>} />
          {/* OSINT Powerhouse — 31 lookup tools (live telemetry + full catalog).
              `/tools` is an alias so both URLs resolve to the same page. */}
          <Route path='/osint'           element={<Suspense fallback={<PageBoot />}><Osint /></Suspense>} />
          <Route path='/tools'           element={<Suspense fallback={<PageBoot />}><Osint /></Suspense>} />
          {/* QR Compiler — pure FE Reed-Solomon studio, artistic + scan-tested.
              /qr/s/:id is the BE-backed public share page for a saved QR. */}
          <Route path='/qr'              element={<Suspense fallback={<PageBoot />}><QRCompiler /></Suspense>} />
          <Route path='/qr/s/:id'        element={<Suspense fallback={<PageBoot />}><QRShare /></Suspense>} />
          <Route path='/yt-dl'           element={<Suspense fallback={<PageBoot />}><YoutubeDl /></Suspense>} />
          <Route path='/youtube'         element={<Suspense fallback={<PageBoot />}><YoutubeDl /></Suspense>} />
          <Route path='/hand'            element={<Suspense fallback={<PageBoot />}><HandTracking /></Suspense>} />
          <Route path='/hands'           element={<Suspense fallback={<PageBoot />}><HandTracking /></Suspense>} />
          <Route path='/draw'            element={<Suspense fallback={<PageBoot />}><HandTracking /></Suspense>} />
          {/* Codex — hub grid + 50 individual game routes. Every game
              is a lazy chunk so /codex itself stays lean; only the
              clicked game's code loads. Was formerly "/arcade" — the
              catch-all `/arcade/*` route below now redirects into
              `/codex/*` so bookmarks and shared links still resolve. */}
          <Route path='/codex'                    element={<Suspense fallback={<PageBoot />}><Codex                 /></Suspense>} />
          <Route path='/codex/breakout'           element={<Suspense fallback={<PageBoot />}><ArcadeBreakout        /></Suspense>} />
          <Route path='/codex/space-invaders'     element={<Suspense fallback={<PageBoot />}><ArcadeSpaceInvaders   /></Suspense>} />
          <Route path='/codex/asteroids'          element={<Suspense fallback={<PageBoot />}><ArcadeAsteroids       /></Suspense>} />
          <Route path='/codex/missile-command'    element={<Suspense fallback={<PageBoot />}><ArcadeMissileCommand  /></Suspense>} />
          <Route path='/codex/frogger'            element={<Suspense fallback={<PageBoot />}><ArcadeFrogger         /></Suspense>} />
          <Route path='/codex/tetris'             element={<Suspense fallback={<PageBoot />}><ArcadeTetris          /></Suspense>} />
          <Route path='/codex/twenty48'           element={<Suspense fallback={<PageBoot />}><ArcadeTwenty48        /></Suspense>} />
          <Route path='/codex/sudoku'             element={<Suspense fallback={<PageBoot />}><ArcadeSudoku          /></Suspense>} />
          <Route path='/codex/minesweeper'        element={<Suspense fallback={<PageBoot />}><ArcadeMinesweeper     /></Suspense>} />
          <Route path='/codex/wordle'             element={<Suspense fallback={<PageBoot />}><ArcadeWordle          /></Suspense>} />
          {/* Logic-puzzle pack — Nikoli deduction games. Replaces the
              retired Card / gambling pack (Solitaire, Blackjack, Poker,
              Baccarat, Rummy — removed 2026-09). */}
          <Route path='/codex/slitherlink'        element={<Suspense fallback={<PageBoot />}><ArcadeSlitherlink     /></Suspense>} />
          <Route path='/codex/nurikabe'           element={<Suspense fallback={<PageBoot />}><ArcadeNurikabe        /></Suspense>} />
          <Route path='/codex/nonogram'           element={<Suspense fallback={<PageBoot />}><ArcadeNonogram        /></Suspense>} />
          <Route path='/codex/hitori'             element={<Suspense fallback={<PageBoot />}><ArcadeHitori          /></Suspense>} />
          <Route path='/codex/masyu'              element={<Suspense fallback={<PageBoot />}><ArcadeMasyu           /></Suspense>} />
          <Route path='/codex/kakuro'             element={<Suspense fallback={<PageBoot />}><ArcadeKakuro          /></Suspense>} />
          <Route path='/codex/lights-out'         element={<Suspense fallback={<PageBoot />}><ArcadeLightsOut       /></Suspense>} />
          <Route path='/codex/bridges-hashi'      element={<Suspense fallback={<PageBoot />}><ArcadeBridgesHashi    /></Suspense>} />
          <Route path='/codex/peg-solitaire'      element={<Suspense fallback={<PageBoot />}><ArcadePegSolitaire    /></Suspense>} />
          <Route path='/codex/rush-hour'          element={<Suspense fallback={<PageBoot />}><ArcadeRushHour        /></Suspense>} />
          <Route path='/codex/connect-four'       element={<Suspense fallback={<PageBoot />}><ArcadeConnectFour     /></Suspense>} />
          <Route path='/codex/reversi'            element={<Suspense fallback={<PageBoot />}><ArcadeReversi         /></Suspense>} />
          <Route path='/codex/checkers'           element={<Suspense fallback={<PageBoot />}><ArcadeCheckers        /></Suspense>} />
          <Route path='/codex/nine-mens-morris'   element={<Suspense fallback={<PageBoot />}><ArcadeNineMensMorris  /></Suspense>} />
          <Route path='/codex/chinese-checkers'   element={<Suspense fallback={<PageBoot />}><ArcadeChineseCheckers /></Suspense>} />
          <Route path='/codex/pinball'            element={<Suspense fallback={<PageBoot />}><ArcadePinball         /></Suspense>} />
          <Route path='/codex/golf'               element={<Suspense fallback={<PageBoot />}><ArcadeGolf            /></Suspense>} />
          <Route path='/codex/angry-slings'       element={<Suspense fallback={<PageBoot />}><ArcadeAngrySlings     /></Suspense>} />
          <Route path='/codex/rope-cutter'        element={<Suspense fallback={<PageBoot />}><ArcadeRopeCutter      /></Suspense>} />
          <Route path='/codex/line-rider'         element={<Suspense fallback={<PageBoot />}><ArcadeLineRider       /></Suspense>} />
          <Route path='/codex/flappy'             element={<Suspense fallback={<PageBoot />}><ArcadeFlappy          /></Suspense>} />
          <Route path='/codex/doodle-jump'        element={<Suspense fallback={<PageBoot />}><ArcadeDoodleJump      /></Suspense>} />
          <Route path='/codex/icy-tower'          element={<Suspense fallback={<PageBoot />}><ArcadeIcyTower        /></Suspense>} />
          <Route path='/codex/subway-runner'      element={<Suspense fallback={<PageBoot />}><ArcadeSubwayRunner    /></Suspense>} />
          <Route path='/codex/temple-runner'      element={<Suspense fallback={<PageBoot />}><ArcadeTempleRunner    /></Suspense>} />
          <Route path='/codex/pacman'             element={<Suspense fallback={<PageBoot />}><ArcadePacman          /></Suspense>} />
          <Route path='/codex/centipede'          element={<Suspense fallback={<PageBoot />}><ArcadeCentipede       /></Suspense>} />
          <Route path='/codex/tempest'            element={<Suspense fallback={<PageBoot />}><ArcadeTempest         /></Suspense>} />
          <Route path='/codex/galaga'             element={<Suspense fallback={<PageBoot />}><ArcadeGalaga          /></Suspense>} />
          <Route path='/codex/defender'           element={<Suspense fallback={<PageBoot />}><ArcadeDefender        /></Suspense>} />
          <Route path='/codex/tower-defense'      element={<Suspense fallback={<PageBoot />}><ArcadeTowerDefense    /></Suspense>} />
          <Route path='/codex/mini-rts'           element={<Suspense fallback={<PageBoot />}><ArcadeMiniRts         /></Suspense>} />
          <Route path='/codex/city-builder'       element={<Suspense fallback={<PageBoot />}><ArcadeCityBuilder     /></Suspense>} />
          <Route path='/codex/snake-ai'           element={<Suspense fallback={<PageBoot />}><ArcadeSnakeAi         /></Suspense>} />
          <Route path='/codex/sokoban'            element={<Suspense fallback={<PageBoot />}><ArcadeSokoban         /></Suspense>} />
          <Route path='/codex/whack'              element={<Suspense fallback={<PageBoot />}><ArcadeWhack           /></Suspense>} />
          <Route path='/codex/simon'              element={<Suspense fallback={<PageBoot />}><ArcadeSimon           /></Suspense>} />
          <Route path='/codex/reaction'           element={<Suspense fallback={<PageBoot />}><ArcadeReaction        /></Suspense>} />
          <Route path='/codex/rhythm-tap'         element={<Suspense fallback={<PageBoot />}><ArcadeRhythmTap       /></Suspense>} />
          <Route path='/codex/bullet-hell'        element={<Suspense fallback={<PageBoot />}><ArcadeBulletHell      /></Suspense>} />
          <Route path='/codex/game-of-life'       element={<Suspense fallback={<PageBoot />}><ArcadeGameOfLife      /></Suspense>} />
          <Route path='/codex/powder'             element={<Suspense fallback={<PageBoot />}><ArcadePowder          /></Suspense>} />
          <Route path='/codex/idle-miner'         element={<Suspense fallback={<PageBoot />}><ArcadeIdleMiner       /></Suspense>} />
          <Route path='/codex/farming-sim'        element={<Suspense fallback={<PageBoot />}><ArcadeFarmingSim      /></Suspense>} />
          <Route path='/codex/fishing-sim'        element={<Suspense fallback={<PageBoot />}><ArcadeFishingSim      /></Suspense>} />

          {/* Legacy /arcade redirects — bookmarks and shared links pre-
              2026-09 rename still resolve. `/arcade` → `/codex`, and
              any `/arcade/<slug>` walks the same slug into `/codex`. */}
          <Route path='/arcade'        element={<Navigate to='/codex' replace />} />
          <Route path='/arcade/:slug'  element={<ArcadeSlugRedirect />} />

          {/* Catch-all — unknown URLs land on the designed 404 (route
              search + surprise-me) instead of silently bouncing home. */}
          <Route path='*' element={<Suspense fallback={<PageBoot />}><NotFound /></Suspense>} />
          </Routes>
          </RoutesWithBoundary>
        </PageFade>
        <ConditionalFooter />
        </SmoothScroll>
      </Router>
      <BackToTop />
      <EasterEgg />
      <NoticeStack />
    </main>
    </VaultProvider>
    </ConfigProvider>
  );
};

export default App;
