// Single registry for every page. The navbar, the ⌘K command palette and the
// home-page Workbench index all read from this, so adding a page = one line here.
// Paths match 02-PORTFOLIO-PAGES.md. Vault-gated (/deepfake, /settings) and
// legacy routes (/chess-classic, /creative, /learn) are left out on purpose.

export const CATEGORIES = [
  { id: "ai", label: "AI Studios", hue: "var(--cat-ai)" },
  { id: "eng", label: "Engineered", hue: "var(--cat-eng)" },
  { id: "sim", label: "Science & sims", hue: "var(--cat-sim)" },
  { id: "game", label: "Hand-tracking", hue: "var(--cat-game)" },
  { id: "tool", label: "Toolbox", hue: "var(--cat-tool)" },
];

export const ROUTES = [
  // Primary (shown in navbar)
  { path: "/about", title: "About", blurb: "Experience, research, competitive programming", primary: true },
  { path: "/projects", title: "Projects", blurb: "Shipped work, research and OSS", primary: true },
  { path: "/lab", title: "Lab", blurb: "30 browser-native demos", primary: true },
  { path: "/contact", title: "Contact", blurb: "Email, socials, form", primary: true },

  // AI Studios
  { path: "/ai", title: "AI Chat", blurb: "Groq cloud + local Ollama models, multi-conversation", cat: "ai" },
  { path: "/ai-studio", title: "AI Studio", blurb: "Prompt-first text, image and video studio", cat: "ai" },
  { path: "/ai-video", title: "AI Video Studio", blurb: "Text and image to video on a local RTX 5090", cat: "ai", featured: true },
  { path: "/ai-video?tab=cinema", title: "Cinema", blurb: "Multi-shot AI director: prompt → shots → stitched film", cat: "ai", featured: true },
  { path: "/image-enhancer", title: "Image Studio", blurb: "Upscale and enhance, cloud or local GPU", cat: "ai" },
  { path: "/audio", title: "Audio Studio", blurb: "TTS, speech-to-text and music generation", cat: "ai" },
  { path: "/lipsync", title: "Lip Sync", blurb: "Audio + video → lip-synced talking heads", cat: "ai" },
  { path: "/3d", title: "3D Studio", blurb: "Text to 3D mesh with Shap-E and Point-E", cat: "ai" },
  { path: "/room", title: "Room Designer", blurb: "Room video → analysis → redesigned render", cat: "ai" },
  { path: "/realism", title: "Realism", blurb: "Prompt enrichment + image-to-video pipeline", cat: "ai" },
  { path: "/edit", title: "Video Editor", blurb: "Timeline editor with a library of edits", cat: "ai" },
  { path: "/showreel", title: "Showreel", blurb: "Cinematic chapter reel of the AI stack", cat: "ai" },
  { path: "/splat", title: "Splat Viewer", blurb: "Walk through Gaussian splats in the browser", cat: "ai" },
  { path: "/vision", title: "Vision", blurb: "Face mesh, YOLOv8 objects and OCR", cat: "ai" },
  { path: "/sentinel", title: "Sentinel", blurb: "Live video decode + detection on a local RTX 5090", cat: "ai" },

  // Engineered
  { path: "/chess", title: "Chess", blurb: "Stockfish 17, 10 variants, puzzles, online play", cat: "eng", featured: true },
  { path: "/codex", title: "Codex", blurb: "50 hand-built browser games", cat: "eng", featured: true },
  { path: "/qr", title: "QR Compiler", blurb: "Reed–Solomon QR studio, artistic and scan-tested", cat: "eng" },
  { path: "/osint", title: "OSINT Hub", blurb: "150+ intel APIs behind one interface", cat: "eng" },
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
  { path: "/lab", title: "Interactive Lab", blurb: "30 browser-native demos", cat: "tool" },
  { path: "/algorithms", title: "Algorithms", blurb: "30 step-through DSA topics with a code runner", cat: "tool" },
  { path: "/summarizer", title: "Summarizer", blurb: "Paste text, get the short version", cat: "tool" },
  { path: "/yt-dl", title: "YouTube DL", blurb: "yt-dlp behind a clean front end", cat: "tool" },
];

export const primaryRoutes = ROUTES.filter((r) => r.primary);
export const featuredRoutes = ROUTES.filter((r) => r.featured);
export const toolRoutes = ROUTES.filter((r) => r.cat);
export const byCategory = CATEGORIES.map((c) => ({ ...c, items: ROUTES.filter((r) => r.cat === c.id) }));
