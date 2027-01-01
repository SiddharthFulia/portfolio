// How the Workbench menu lays the site out. Names, descriptions and pictures come
// from routes.js and aiStudios.js; this file only says what sits next to what.
//
// Plain data (no JSX), and light: it is in the first download. The long lists
// behind the drawers are in collections.js, which loads with the menu.
import { AI_STUDIOS } from "./aiStudios.js";
import { CATEGORIES, ROUTES, routeAt, toolRoutes } from "./routes.js";

const hueOf = (cat) => CATEGORIES.find((c) => c.id === cat)?.hue ?? "var(--accent)";
export const hueFor = (r) => AI_STUDIOS.find((s) => s.id === r.studio)?.hue ?? (r.vault ? "var(--fuchsia)" : hueOf(r.cat));

// A tool sits under its studio's shelf unless it names another one (`shelf` in aiStudios.js).
const ai = (label, studio, home = true) => ({
  id: label.toLowerCase().replace(/\W+/g, "-"),
  label,
  hue: AI_STUDIOS.find((s) => s.id === studio).hue,
  items: toolRoutes.filter((r) => r.studio === studio && (r.shelf ? r.shelf === label : home)),
});
const cat = (id, label) => ({
  id, label, hue: hueOf(id),
  items: toolRoutes.filter((r) => r.cat === id && !r.drawer),
});

/**
 * The shelves, in reading order. On a wide screen a row holds five tools, and
 * the order below fills every row: 2+2+1, 5, 3+2, 1+4, 5, 3+2. A seventh row
 * would push the drawers off the screen of most laptops: 30 places are the limit.
 */
export const SHELVES = [
  ai("Chat", "chat"),
  ai("Edit video", "video", false),
  ai("Image", "image"),
  ai("Make video", "video"),
  ai("3D", "3d"),
  ai("Vision", "vision"),
  ai("Audio", "audio"),
  cat("game", "Hand gestures"),
  cat("eng", "Engineered"),
  cat("sim", "Simulations"),
  cat("tool", "Toolbox"),
];

/**
 * The drawers: pages that hold many things. `fan` is the three pictures on
 * the front, ids of cardPictures.js or slugs of public/media.
 */
export const DRAWERS = [
  { id: "tools", noun: "tools", fan: [{ icon: "merge-pdf" }, { icon: "sort-lines" }, { icon: "compress-image" }] },
  { id: "codex", noun: "games", fan: [{ media: "codex-peg-solitaire" }, { media: "codex-rush-hour" }, { media: "codex-checkers" }] },
  { id: "lab", noun: "demos", fan: [{ card: "lab/solar" }, { card: "lab/holographic" }, { card: "lab/morphing" }] },
  { id: "algorithms", noun: "lessons", fan: [{ card: "lab/graph" }, { card: "lab/sorting" }, { card: "lab/bst" }] },
  { id: "ml", noun: "models", fan: [{ media: "ml-linear-regression" }, { media: "ml-hierarchical-clustering" }, { media: "ml-linear-discriminant-analysis" }] },
  { id: "science", noun: "feeds", fan: [{ card: "science/mars" }, { card: "science/apod" }, { card: "science/asteroids" }] },
  { id: "explore", noun: "toys", fan: [{ card: "explore/pokedex" }, { card: "explore/dogs" }, { card: "explore/memes" }] },
].map((d) => {
  const page = ROUTES.find((r) => r.drawer === d.id);
  return { ...d, page, hue: hueFor(page) };
});

/** Good places to start, chosen by hand: they show something without asking for a file or a camera. */
export const PICKS = ["/play", "/chess", "/science", "/chernobyl"].map(routeAt);

/** Not a page but a switch, on the page you are on: flashlight mode (components/effects/flashlight). */
export const LIGHTS_OUT = {
  title: "Lights out", what: "Explore by flashlight", blurb: "Turns this page dark and your pointer into a flashlight",
  kind: "Switch", media: "lights-out", hue: "var(--accent)", keywords: "flashlight torch dark black night lamp light mode",
};

/**
 * Where the interesting part of a poster is, for small crops: x and y in percent, then zoom.
 * Posters not listed are cropped from the middle.
 */
export const FOCUS = {
  ai: [53, 53, 2.4],
  summarizer: [39, 20, 2.6],
  "ai-hub": [23, 75, 1.9],
  "ai-video-tab-cinema": [35, 79, 2.2],
  realism: [18, 60, 2.1],
  "realism-library": [16, 44, 2],
  lipsync: [21, 66, 2.4],
  edit: [42, 40, 1.7],
  montage: [34, 64, 1.7],
  archive: [22, 100, 2.2],
  showreel: [31, 50, 1.7],
  "image-enhancer": [29, 26, 2.2],
  audio: [35, 26, 2.2],
  room: [22, 30, 2],
  vision: [28, 28, 2],
  "ai-vision-sentinel": [28, 26, 2.2],
  qr: [24, 16, 2],
  machine: [68, 58, 1.6],
  pathfinding: [18, 16, 2],
  runner: [74, 50, 1.7],
  hand: [52, 78, 2.6],
  osint: [28, 16, 2],
  "yt-dl": [36, 23, 2],
  "chess-classic": [33, 100, 2.2],
  "simple-game": [35, 48, 2],
  chess: [35, 92, 2.1],
  science: [77, 36, 2.5],
  chernobyl: [28, 66, 2.3],
  physics: [42, 34, 2.4],
  codex: [51, 62, 2],
  explore: [50, 74, 2.2],
  "gesture-memes": [79, 58, 2.6],
  "gesture-hammy": [79, 58, 2.6],
  lab: [82, 22, 2.8],
  algorithms: [82, 22, 2.6],
  atoms: [97, 100, 2.6],
  "ai-video": [86, 67, 2.4],
  "3d": [34, 70, 2.1],
  splat: [50, 80, 1.7],
  contact: [82, 82, 2.4],
  about: [84, 40, 2.4],
  lodge: [50, 52, 1.5],
};
