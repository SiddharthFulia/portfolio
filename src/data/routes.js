// Single registry for every page. The ⌘K command palette, the 404 search and the
// home-page Workbench index all read from this, so adding a page = one line here.
// Vault-gated (/deepfake, /settings) and legacy routes (/chess-classic,
// /creative, /learn) are left out on purpose.
//
// AI pages are not listed here: they come from ./aiStudios.js. The site shows
// them as six studios; search still finds every tool by its own name.
import { AI_HOME, AI_STUDIOS, AI_TOOLS, listedTools } from "./aiStudios.js";

export const CATEGORIES = [
  { id: "ai", label: "AI Studios", hue: "var(--cat-ai)" },
  { id: "eng", label: "Engineered", hue: "var(--cat-eng)" },
  { id: "sim", label: "Science & sims", hue: "var(--cat-sim)" },
  { id: "game", label: "Hand-tracking", hue: "var(--cat-game)" },
  { id: "tool", label: "Toolbox", hue: "var(--cat-tool)" },
];

const PAGES = [
  // Primary (shown in navbar)
  { path: "/about", title: "About", blurb: "Experience, research, competitive programming", primary: true },
  { path: "/projects", title: "Projects", blurb: "Shipped work, research and OSS", primary: true },
  { path: "/lab", title: "Lab", blurb: "30 browser-native demos", primary: true },
  { path: "/contact", title: "Contact", blurb: "Email, socials, form", primary: true },

  // Engineered
  { path: "/chess", title: "Stockfish", blurb: "Full chess engine — 10 variants, puzzles, online play", cat: "eng", featured: true },
  { path: "/qr", title: "QR Compiler", blurb: "Reed–Solomon QR studio, artistic and scan-tested", cat: "eng" },
  { path: "/pathfinding", title: "City Pathfinding", blurb: "A* and Dijkstra on real OpenStreetMap cities", cat: "eng" },

  // Science & simulations
  { path: "/science", title: "Cosmos", blurb: "11 live NASA feeds", cat: "sim", featured: true },
  { path: "/physics", title: "Double Pendulum", blurb: "Chaos, phase portraits, Lyapunov exponents", cat: "sim" },
  { path: "/chernobyl", title: "Chernobyl RBMK", blurb: "Reactor physics you can push too far", cat: "sim" },
  { path: "/atoms", title: "Atom Playground", blurb: "Periodic table and isotopes, WASM physics", cat: "sim" },
  { path: "/explore", title: "Explore", blurb: "9 public-API playgrounds", cat: "sim" },

  // Hand-tracking
  { path: "/runner", title: "Hand Runner", blurb: "Endless runner you steer with your hand", cat: "game", featured: true },
  { path: "/hand", title: "Air Drawing", blurb: "Draw in the air with hand landmarks", cat: "game" },
  { path: "/gesture-memes", title: "Gesture Memes", blurb: "Your gestures pick the meme", cat: "game" },
  { path: "/gesture-hammy", title: "Gesture Hammy", blurb: "A hamster that reacts to your hands", cat: "game" },

  // Toolbox
  { path: "/codex", title: "Codex", blurb: "45 hand-built browser games", cat: "tool", featured: true },
  { path: "/osint", title: "OSINT Hub", blurb: "150+ intel APIs behind one interface", cat: "tool" },
  { path: "/lab", title: "Interactive Lab", blurb: "30 browser-native demos", cat: "tool" },
  { path: "/algorithms", title: "Algorithms", blurb: "30 step-through DSA topics with a code runner", cat: "tool" },
  { path: "/yt-dl", title: "YouTube DL", blurb: "yt-dlp behind a clean front end", cat: "tool" },
];

// media: poster slug in public/media/manifest.json (paths moved, captures didn't).
const aiHub = {
  path: AI_HOME, title: "AI Studios", cat: "ai", media: "ai-hub", featured: true,
  blurb: "Chat, video, image, audio, 3D and vision, all in one place", keywords: "ai home artificial intelligence",
};

const aiTools = AI_TOOLS.map((t) => ({
  path: t.path, title: t.name, blurb: t.blurb, cat: "ai", media: t.media, featured: t.featured,
  keywords: `${t.studio.name} ${t.keywords ?? ""}`,
}));

const aiStudios = AI_STUDIOS.map((s) => ({
  path: s.path, title: s.name, blurb: s.blurb, cat: "ai", media: s.tools[0].media,
  keywords: listedTools(s).map((t) => `${t.name} ${t.keywords ?? ""}`).join(" "),
}));

/** Everything a search should find: every page and every single AI tool. */
export const ROUTES = [...PAGES.filter((r) => !r.cat), aiHub, ...aiTools, ...PAGES.filter((r) => r.cat)];

/** What the site lists: the same pages, with AI as its six studios. */
export const toolRoutes = [...aiStudios, ...PAGES.filter((r) => r.cat)];

/** Does a route match a free-text query? Shared by the 404 page and the Workbench filter. */
export const searchText = (r) => `${r.title} ${r.blurb} ${r.path} ${r.keywords ?? ""}`.toLowerCase();

export const primaryRoutes = ROUTES.filter((r) => r.primary);
export const featuredRoutes = ROUTES.filter((r) => r.featured);
export const byCategory = CATEGORIES.map((c) => ({ ...c, items: toolRoutes.filter((r) => r.cat === c.id) }));
