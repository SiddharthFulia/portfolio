// The AI section, in one place. The hub (/ai), the section sub-nav, the navbar
// menu, page titles, the legacy redirects and the AI rows in routes.js are all
// derived from this file — add or rename a tool here and nowhere else.
//
// Plain data on purpose (no JSX, no icons): scripts/*.mjs import it from Node.
//
// studio: { id, name, path, hue, blurb, tools }
// tool:   { id, name, what, added?, path, blurb, match, tabs?, shelf?, unlisted?, media?, keywords? }
//   what      two to four plain words under the name in the Workbench menu
//   added     the day it went live: it carries a "New" tag for its first weeks
//   shelf     the Workbench heading it sits under, when not its studio's own
//   path      canonical URL (may carry a query string)
//   match     path prefixes that belong to the tool; the longest match wins, so
//             detail pages (/ai/video/<id>) resolve to their tool on their own
//   tabs      ?tab= values that select the tool on its pathname (Cinema is a tab)
//   unlisted  reachable from inside another tool (its `parent`), searchable in
//             ⌘K and on the 404 page, but without a sub-nav entry
//   media     slug of the captured poster in public/media/manifest.json
//   pc        makes nothing new while my own PC is off or its program for this isn't running; /ai says so on
//             its row then. The kind of work as in lib/pcWork.js, or "zsky": only while ZSky takes nothing
//   keywords  extra search terms, including the names people used before

export const AI_HOME = "/ai";

export const AI_STUDIOS = [
  {
    id: "chat",
    name: "Chat",
    path: "/ai/chat",
    hue: "var(--cat-ai)",
    blurb: "A team of agents that researches, writes, codes and remembers.",
    tools: [
      {
        id: "oracle",
        name: "Oracle",
        what: "A team of AI agents",
        added: "2026-12-29",
        path: "/ai/chat",
        match: ["/ai/chat"],
        blurb: "Ask for anything. The agents split the work and answer together.",
        media: "ai",
        keywords: "ai chat agents agent team assistant research write code memory",
      },
      {
        id: "summarizer",
        name: "Summarizer",
        what: "Long text, made short",
        path: "/ai/summarize",
        match: ["/ai/summarize"],
        blurb: "Paste a long text, get the short version.",
        media: "summarizer",
        keywords: "summary summarize tldr text",
      },
    ],
  },
  {
    id: "video",
    name: "Video",
    path: "/ai/video",
    hue: "var(--rose)",
    blurb: "Turn words and photos into video, then cut it together.",
    tools: [
      {
        id: "reel",
        name: "Reel",
        what: "Text to video",
        path: "/ai/video",
        match: ["/ai/video"],
        blurb: "Make a clip from a prompt or a photo.",
        pc: "zsky", // needs it only while ZSky takes nothing
        media: "ai-video",
        keywords: "ai video text to video image to video generate clip ltx wan hunyuan zsky 5090",
      },
      {
        id: "cinema",
        name: "Cinema",
        what: "A film, shot by shot",
        path: "/ai/video?tab=cinema",
        match: ["/ai/video/cinema"],
        tabs: ["cinema", "cinema-library"],
        blurb: "Plan and render a film, shot by shot.",
        media: "ai-video-tab-cinema",
        keywords: "multi-shot director planner film movie",
        featured: true,
      },
      {
        id: "realism",
        name: "Realism",
        pc: "video",
        what: "Clips that look filmed",
        path: "/ai/video/realism",
        match: ["/ai/video/realism"],
        blurb: "Rewrites your prompt so the clip looks filmed.",
        media: "realism",
        keywords: "cinematic prompt enrichment image to video seedance",
      },
      {
        id: "realism-library",
        name: "Realism library",
        what: "Saved Realism clips",
        path: "/ai/video/realism/library",
        match: ["/ai/video/realism/library"],
        parent: "realism",
        unlisted: true,
        blurb: "Every clip made with Realism, ready to watch or download.",
        media: "realism-library",
        keywords: "saved clips renders",
      },
      {
        id: "mimic",
        name: "Mimic",
        pc: "lipsync",
        what: "Lip sync",
        path: "/ai/video/lipsync",
        match: ["/ai/video/lipsync"],
        blurb: "Make a portrait speak from an audio clip.",
        media: "lipsync",
        keywords: "lip sync lipsync talking head latentsync musetalk liveportrait",
      },
      {
        id: "splice",
        name: "Splice",
        what: "Video editor",
        added: "2026-12-29",
        shelf: "Edit video",
        path: "/ai/video/edit",
        match: ["/ai/video/edit"],
        blurb: "Cut clips, add titles, captions and music, then export. Free, no watermark.",
        media: "edit",
        keywords: "video editor edit cut trim split join timeline projects saved titles text captions subtitles srt transitions looks filters stickers green screen sound music voice over export download mp4 webm gif mp3 free no watermark",
      },
      {
        id: "montage",
        name: "Montage",
        what: "Timeline editor",
        shelf: "Edit video",
        path: "/ai/video/edit/advanced",
        match: ["/ai/video/edit/advanced"],
        parent: "splice",
        unlisted: true,
        blurb: "A second editor that works only in the browser.",
        media: "montage",
        keywords: "advanced video editor timeline openreel",
      },
      {
        id: "archive",
        name: "Archive",
        what: "Your exported videos",
        path: "/ai/video/edit/library",
        match: ["/ai/video/edit/library"],
        parent: "splice",
        unlisted: true,
        blurb: "Every video you finished in the editor.",
        media: "archive",
        keywords: "video editor edited finished videos library exports saved download mp4 webm gif mp3",
      },
      {
        id: "showreel",
        name: "Showreel",
        what: "Samples to watch",
        path: "/ai/video/showreel",
        match: ["/ai/video/showreel"],
        blurb: "Scroll through what the video tools can do.",
        media: "showreel",
        keywords: "cinematic chapters demo",
      },
    ],
  },
  {
    id: "image",
    name: "Image",
    path: "/ai/image",
    hue: "var(--cat-tool)",
    blurb: "Make a picture, clean up an old one, or upscale it.",
    tools: [
      {
        id: "chroma",
        name: "Chroma",
        what: "Make and fix pictures",
        path: "/ai/image",
        match: ["/ai/image"],
        blurb: "Make a picture, clean up an old one, or upscale it.",
        media: "image-enhancer",
        keywords: "image studio enhancer enhance generate upscale photo restore",
      },
    ],
  },
  {
    id: "audio",
    name: "Audio",
    path: "/ai/audio",
    hue: "var(--cat-sim)",
    blurb: "Music, voices and sound effects from text, and text from speech.",
    tools: [
      {
        id: "tempo",
        name: "Tempo",
        what: "Music, voices, sounds",
        path: "/ai/audio",
        match: ["/ai/audio"],
        blurb: "Music, voices and sound effects from text, and text from speech.",
        media: "audio",
        keywords: "audio studio tts stt text to speech transcribe music voice clone stem split sfx",
      },
    ],
  },
  {
    id: "3d",
    name: "3D",
    path: "/ai/3d",
    hue: "var(--cat-eng)",
    blurb: "Build models, walk through scans, rethink a room.",
    tools: [
      {
        id: "volume",
        name: "Volume",
        what: "Text to 3D model",
        path: "/ai/3d",
        match: ["/ai/3d"],
        blurb: "Turn a sentence into a 3D model.",
        media: "3d",
        keywords: "text to 3d mesh model dragon shap-e",
      },
      {
        id: "splat",
        name: "Splat",
        what: "Walk in 3D scans",
        path: "/ai/3d/splat",
        match: ["/ai/3d/splat"],
        blurb: "Walk through a real place captured in 3D.",
        media: "splat",
        keywords: "gaussian splats viewer supersplat ply",
      },
      {
        id: "chamber",
        name: "Chamber",
        pc: "room",
        what: "Room designer",
        path: "/ai/3d/room",
        match: ["/ai/3d/room"],
        blurb: "Film your room, get it redesigned.",
        media: "room",
        keywords: "room designer design interior furniture",
      },
    ],
  },
  {
    id: "vision",
    name: "Vision",
    path: "/ai/vision",
    hue: "var(--cat-game)",
    blurb: "Point it at a photo or a live feed and it tells you what is there.",
    tools: [
      {
        id: "vision",
        name: "Vision",
        what: "Faces, objects, text",
        path: "/ai/vision",
        match: ["/ai/vision"],
        blurb: "Find faces, objects and text in a photo, or change it with words.",
        media: "vision",
        keywords: "face detection mesh yolo objects ocr mediapipe image edit face lab filters camera",
      },
      {
        id: "sentinel",
        name: "Sentinel",
        pc: "live",
        what: "Watches live video",
        added: "2026-12-05",
        path: "/ai/vision/sentinel",
        match: ["/ai/vision/sentinel"],
        blurb: "Watch live video for crowds, fire or anything you name.",
        keywords: "live detection camera stream crowd fire yoloe 5090",
      },
    ],
  },
];

/** Every tool, flat, each carrying its studio. */
export const AI_TOOLS = AI_STUDIOS.flatMap((studio) => studio.tools.map((tool) => ({ ...tool, studio })));

/** The tools a studio shows in navigation. */
export const listedTools = (studio) => studio.tools.filter((t) => !t.unlisted);

const under = (pathname, prefix) => pathname === prefix || pathname.startsWith(prefix + "/");
const splitPath = (path) => { const [pathname, query = ""] = path.split("?"); return { pathname, query }; };
const trimSlash = (p) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

/**
 * Which studio / tool owns a URL.
 * `page` is the exact tool (Montage), `tool` is the one the nav highlights
 * (Splice), `exact` says the URL is that nav entry itself rather than
 * something below it.
 */
export function matchAI(rawPath, search = "") {
  const pathname = trimSlash(rawPath);
  const tab = new URLSearchParams(search).get("tab");
  let page = null;
  let best = -1;
  for (const t of AI_TOOLS) {
    for (const prefix of t.match) {
      if (prefix.length > best && under(pathname, prefix)) { page = t; best = prefix.length; }
    }
  }
  if (page && tab) {
    const byTab = AI_TOOLS.find((t) => t.tabs?.includes(tab) && splitPath(t.path).pathname === pathname);
    if (byTab) page = byTab;
  }
  if (!page) return { studio: null, tool: null, page: null, exact: false };
  const tool = page.parent ? AI_TOOLS.find((t) => t.id === page.parent) : page;
  return { studio: page.studio, tool, page, exact: splitPath(page.path).pathname === pathname && tool === page };
}

export const isAIPath = (pathname) => under(pathname, AI_HOME);
export const isChatPath = (pathname) => under(pathname, "/ai/chat");
/** An open project of the video editor: it takes the whole window. */
export const isEditorPath = (pathname) => under(pathname, "/ai/video/edit/p");

/** Browser-tab title for any /ai URL. */
export function aiTitle(pathname, search) {
  const { page, studio } = matchAI(pathname, search);
  if (!page) return "AI";
  if (page.name === studio.name) return `${page.name} AI`;
  return `${page.name} · AI ${studio.name}`;
}

/**
 * Old URL prefix → new one. Everything after the prefix (ids, sub-pages),
 * the query string, the hash and location.state survive the move.
 */
export const LEGACY_AI_PATHS = [
  ["/ai-video", "/ai/video"],
  ["/video", "/ai/video"],
  ["/cinema", "/ai/video/cinema"],
  ["/realism", "/ai/video/realism"],
  ["/lipsync", "/ai/video/lipsync"],
  ["/edit", "/ai/video/edit"],
  ["/showreel", "/ai/video/showreel"],
  ["/image-enhancer", "/ai/image"],
  ["/enhance", "/ai/image"],
  ["/audio", "/ai/audio"],
  ["/audio-studio", "/ai/audio"],
  ["/3d", "/ai/3d"],
  ["/dragon", "/ai/3d"],
  ["/splat", "/ai/3d/splat"],
  ["/splats", "/ai/3d/splat"],
  ["/room", "/ai/3d/room"],
  ["/vision", "/ai/vision"],
  ["/face", "/ai/vision"],
  ["/sentinel", "/ai/vision/sentinel"],
  ["/summarizer", "/ai/summarize"],
  ["/ai-studio", "/ai"],
];
