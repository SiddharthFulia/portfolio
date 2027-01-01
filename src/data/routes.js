// Single registry for every page. The Workbench menu, the ⌘K command palette, the
// 404 search, the home-page index and the footer all read names and descriptions
// from this, so adding a page = one line here (and its plain words in WHAT).
// scripts/check-workbench.mjs fails when a route in App.jsx is missing.
//
// AI pages are not listed here: they come from ./aiStudios.js. How the menu
// arranges it all: ./workbench.js. The games, demos, topics and modules behind
// a `drawer` page: ./collections.js. Numbers in the texts: ./counts.js.
import { AI_HOME, AI_TOOLS } from "./aiStudios.js";
import { COUNTS } from "./counts.js";

export const CATEGORIES = [
  { id: "ai", label: "AI Studios", hue: "var(--cat-ai)" },
  { id: "eng", label: "Engineered", hue: "var(--cat-eng)" },
  { id: "sim", label: "Science & sims", hue: "var(--cat-sim)" },
  { id: "game", label: "Hand gestures", hue: "var(--cat-game)" },
  { id: "tool", label: "Toolbox", hue: "var(--cat-tool)" },
];

const PAGES = [
  // Primary (listed first in search; /tools and /lab are too, under Toolbox)
  { path: "/about", title: "About", blurb: "Experience, research, competitive programming", primary: true },
  { path: "/projects", title: "Projects", blurb: "Shipped work, research and OSS", primary: true },
  { path: "/contact", title: "Contact", blurb: "Email, socials, form", primary: true },

  // Engineered
  { path: "/chess", title: "Chess", blurb: `Play the engine or a friend in ${COUNTS.chess} modes, solve puzzles`, cat: "eng", featured: true, keywords: "stockfish engine analysis openings fen pgn 960 atomic crazyhouse" },
  { path: "/qr", title: "QR Compiler", blurb: "Reed–Solomon QR studio, artistic and scan-tested", cat: "eng" },
  { path: "/pathfinding", title: "City Pathfinding", blurb: "A* and Dijkstra on real OpenStreetMap cities", cat: "eng" },
  { path: "/machine", title: "The Machine", blurb: "The graphics card behind this site, taken apart in 3D", cat: "eng", added: "2026-12-30", keywords: "gpu rtx 5090 graphics card hardware worker 3d exploded view blueprint" },
  { path: "/lodge", title: "The Lodge", blurb: "A walk through a snowbound cabin where every room opens a part of the site", cat: "eng", added: "2026-12-30", keywords: "cabin house rooms walk cinematic webgl film snow" },

  // Science & simulations
  { path: "/science", title: "Cosmos", tab: "Cosmos · NASA hub", blurb: `Space, live from NASA: ${COUNTS.science} feeds`, cat: "sim", featured: true, drawer: "science" },
  { path: "/physics", title: "Double Pendulum", blurb: "Chaos, phase portraits, Lyapunov exponents", cat: "sim" },
  { path: "/chernobyl", title: "Chernobyl RBMK", blurb: "Reactor physics you can push too far", cat: "sim" },
  { path: "/atoms", title: "Atom Playground", blurb: "Periodic table and isotopes, WASM physics", cat: "sim" },
  { path: "/explore", title: "Web Playground", blurb: `${COUNTS.explore} public APIs to play with: Pokemon, rockets, memes, countries`, cat: "sim", drawer: "explore", keywords: "explore api" },

  // Hand-tracking
  { path: "/runner", title: "Hand Runner", blurb: "Endless runner you steer with your hand", cat: "game", featured: true },
  { path: "/hand", title: "Hand Tracking", blurb: "Draw in the air, move a cursor and wear filters with your bare hands", cat: "game", keywords: "air drawing filters laser" },
  { path: "/gesture-memes", title: "Gesture Memes", blurb: "Your gestures pick the meme", cat: "game" },
  { path: "/gesture-hammy", title: "Hammy Hamster", blurb: "A hamster that reacts to your face and hands", cat: "game", keywords: "gesture hammy" },

  // Toolbox
  { path: "/tools", title: "Tools", blurb: `${COUNTS.tools} tools for PDFs, pictures, video, text, numbers and code. Most run inside your browser`, cat: "tool", primary: true, featured: true, drawer: "tools", keywords: "utilities converter calculator pdf image compress" },
  { path: "/codex", title: "Codex", tab: `Codex · ${COUNTS.codex} games`, blurb: `${COUNTS.codex} hand-built browser games, ${COUNTS.together} of them with other people`, cat: "tool", featured: true, drawer: "codex", keywords: "games arcade play" },
  { path: "/osint", title: "OSINT Hub", blurb: `${COUNTS.osint} live lookup tools and a directory of 1,000+ more`, cat: "tool" },
  { path: "/lab", title: "Interactive Lab", blurb: `${COUNTS.lab} demos to play with, most with code to copy`, cat: "tool", primary: true, drawer: "lab", keywords: "experiments creative effects code snippets copy react next vue svelte angular tailwind" },
  { path: "/algorithms", title: "Algorithms", blurb: `${COUNTS.algorithms} lessons step by step, and problems to solve in your own code`, cat: "tool", drawer: "algorithms", keywords: "learn data structures" },
  { path: "/ml", title: "Machine Learning", blurb: `${COUNTS.ml} models and methods you train yourself and watch while they learn, with the maths behind each`, cat: "tool", featured: true, drawer: "ml", added: "2027-01-01", keywords: "ml ai math mathematics models regression classification clustering neural network deep learning statistics data science scikit-learn pytorch" },
  // The workshop of that section; the menu keeps it in that drawer
  { path: "/ml/studio", title: "ML Studio", what: "Train on your own table", blurb: "Bring a table, choose what to predict, train a model and see how good it is", cat: "tool", inside: "ml", added: "2027-01-01", keywords: "machine learning train model csv excel xlsx json parquet numpy dataset data predict automl rtx 5090 gpu" },
  // Belongs with the games; the menu keeps it in that drawer
  { path: "/play", title: "Play together", what: "Games with other people", blurb: "Take a seat at a table and play with other people: hockey, chess, falling floors and more", cat: "tool", inside: "codex", added: "2026-12-31", keywords: "multiplayer online rooms friends lobby together glass hockey thin floor ribbon arena connect four reversi checkers" },
  // Two older pages that belong with the algorithms; the menu keeps them in that drawer
  { path: "/chess-classic", title: "Chess engine, visualized", what: "How it picks a move", blurb: "Play a small engine and read how it picks a move: search, cut-offs and scores", cat: "tool", inside: "algorithms", keywords: "minimax alpha beta" },
  { path: "/simple-game", title: "Snake, line by line", what: "The game beside its code", blurb: "The game and its code side by side, one step at a time", cat: "tool", inside: "algorithms", keywords: "code python learn" },
  { path: "/yt-dl", title: "YouTube DL", blurb: "Paste a YouTube link, get the MP3 or MP4", cat: "tool", keywords: "youtube downloader download yt-dlp" },
];

// Behind the vault password. In the menu and in ⌘K, marked with a lock.
export const VAULT_PAGES = [
  { path: "/deepfake", title: "Persona Studio", what: "Face swap, voice clone", blurb: "Face swap and voice clone. Needs the vault password.", vault: true, keywords: "deepfake vault" },
  { path: "/settings", title: "Settings", what: "Server and queues", blurb: "Server, database and queues. Needs the vault password.", vault: true, keywords: "admin monitoring vault queues messages jobs rabbitmq" },
];

// What it is, in two to four plain words: the line under the name in the menu.
const WHAT = {
  "/about": "Work and research", "/projects": "Things I shipped", "/contact": "Say hello",
  "/chess": "Play, solve, analyze", "/qr": "QR codes that scan", "/pathfinding": "Routes on real maps", "/machine": "The card, taken apart", "/lodge": "Walk through a cabin",
  "/science": "Live from NASA", "/explore": "Memes, dogs, cards",
  "/physics": "Chaos you can drag", "/chernobyl": "Run the reactor", "/atoms": "Nuclear physics",
  "/runner": "Steer with your hand", "/hand": "Draw in the air", "/gesture-memes": "Faces into memes", "/gesture-hammy": "He copies you",
  "/tools": "PDFs, photos, text, code", "/codex": "Browser games", "/lab": "Demos to play with", "/algorithms": "Watch them run", "/ml": "Models that learn",
  "/osint": `${COUNTS.osint} lookup tools`, "/yt-dl": "Save as MP3 or MP4",
};
for (const p of PAGES) p.what ??= WHAT[p.path] ?? "";

// media: poster slug in public/media/manifest.json (paths moved, captures didn't).
const aiHub = {
  path: AI_HOME, title: "AI Studios", what: "All on one page", cat: "ai", media: "ai-hub", featured: true,
  blurb: "Chat, video, image, audio, 3D and vision, all in one place", keywords: "ai home artificial intelligence",
};

const aiTools = AI_TOOLS.map((t) => ({
  path: t.path, title: t.name, what: t.what, blurb: t.blurb, cat: "ai", media: t.media, featured: t.featured, added: t.added,
  studio: t.studio.id, shelf: t.shelf, unlisted: t.unlisted, keywords: `${t.studio.name} ${t.keywords ?? ""}`,
}));

/** Everything a search should find: every page and every single AI tool. */
export const ROUTES = [...PAGES.filter((r) => r.primary), aiHub, ...aiTools, ...PAGES.filter((r) => !r.primary)];

/** What the site lists: every tool by its own name, without the pages inside another tool. */
export const toolRoutes = [...aiTools.filter((t) => !t.unlisted || t.shelf), ...PAGES.filter((r) => r.cat && !r.inside)];

/** Second addresses: the same page under another name. Kept working, listed nowhere. */
export const ALIASES = {
  "/game": "/runner", "/engineering": "/physics", "/routes": "/pathfinding", "/youtube": "/yt-dl",
  "/hands": "/hand", "/draw": "/hand", "/learn": "/algorithms", "/creative": "/lab", "/arcade": "/codex",
};

export const routeAt = (path) => ROUTES.find((r) => r.path === path) ?? VAULT_PAGES.find((r) => r.path === path);
/** Only the owner comes here: nothing on these pages asks for support or shows a visitor around. */
export const isPrivate = (pathname) => VAULT_PAGES.some(({ path }) => pathname === path || pathname.startsWith(`${path}/`));

/** Poster slug: named on the route when the capture predates its URL, otherwise the path itself. */
export const mediaSlug = (r) => r.media ?? (r.path.replace(/^\//, "").replace(/\//g, "-") || "home");

/** Newly added tools carry a "New" tag for their first weeks. */
export const isNew = (r) => !!r.added && Date.now() - Date.parse(r.added) < 45 * 864e5;

/** Does a route match a free-text query? Shared by the 404 page and the Workbench filter. */
export const searchText = (r) => `${r.title} ${r.what ?? ""} ${r.blurb ?? ""} ${r.path ?? ""} ${r.keywords ?? ""}`.toLowerCase();

/**
 * How well a route answers a query: 0 is no match. Shared by the menu's search and ⌘K.
 * One plain word ("image", "video") means the page of that name before the many
 * tools that also have the word in theirs.
 */
export function matchScore(query, r) {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const title = r.title.toLowerCase();
  if (title === q) return 7;
  if (title.startsWith(q)) return 6;
  const small = r.kind === "Tool" && !q.includes(" ");
  if (r.kind !== "Tool" && r.path?.split(/[/?#]/).includes(q)) return 6;
  if (r.what?.toLowerCase().startsWith(q)) return 5;
  if (title.includes(q)) return small ? 2.9 : 4;
  const text = searchText(r);
  if (text.includes(q)) return small ? 2.5 : 3;
  return q.split(/\s+/).every((word) => text.includes(word)) ? 2 : 0;
}

/** The best answers first; equal ones keep the order of the list. */
export const search = (query, list) =>
  list.map((r) => [matchScore(query, r), r]).filter(([s]) => s).sort((a, b) => b[0] - a[0]).map(([, r]) => r);

export const primaryRoutes = ROUTES.filter((r) => r.primary);
export const featuredRoutes = ROUTES.filter((r) => r.featured);
export const byCategory = CATEGORIES.map((c) => ({ ...c, items: toolRoutes.filter((r) => r.cat === c.id) }));
