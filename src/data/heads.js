// The title, the description and the one right address of every page, from the
// same lists as the menu. components/PageHead.jsx puts them on the page, and the
// build writes them into the HTML of each address (scripts/page-heads.mjs), which
// is what search engines and link previews read.
import { aiTitle, isAIPath, matchAI } from "./aiStudios.js";
import { COUNTS } from "./counts.js";
import { ALIASES, ROUTES, routeAt } from "./routes.js";

export const SITE = "https://www.siddharthfulia.com";

export const HOME_HEAD = {
  title: "Siddharth Fulia · AI Engineer",
  about: "AI engineer in Mumbai. AI tools, a chess platform, browser games, simulations and experiments, all built by hand and free to use.",
};

// Pages whose name says too little without its page around it.
const TITLES = { "/about": "About Siddharth Fulia", "/projects": "Projects by Siddharth Fulia", "/contact": "Contact Siddharth Fulia", "/yt-dl": "YouTube Downloader · Sid" };

// What a search result says about a page whose sentence in the menu is too short
// for that. 50 to 160 characters, and only what the page really has.
const ABOUT = {
  "/about": "Founding engineer at Passionfruit, working from Mumbai. Work experience, published research, and 186th in the world in Meta Hacker Cup 2025.",
  "/projects": "Shipped work by Siddharth Fulia: published research, a full chess platform and open-source tools for AI, video and the web.",
  "/contact": "Write to Siddharth Fulia, AI engineer in Mumbai: a contact form, email, GitHub and LinkedIn. Answers come within 24 hours.",
  "/ai": "Free AI tools in the browser: chat with a team of agents, make video, pictures, sound and 3D, and find out what is in a photo.",
  "/ai/summarize": "Paste an article, a chat or your notes and get the point of it in two to five sentences. Free to use.",
  "/ai/video": "Write a sentence or bring a photo and get a short video clip, rendered in the cloud or on an RTX 5090. Free to use.",
  "/ai/video/realism": "Say what happens, then choose the lens, the light and the film. The prompt is rewritten so that the clip looks filmed.",
  "/ai/video/lipsync": "Give it a portrait and an audio clip, and the mouth follows every word. Lip sync for photos, free to use.",
  "/ai/video/edit/advanced": "A timeline editor with keyframes, colour and effects. It works only in your browser and saves an MP4 to your downloads.",
  "/ai/video/edit/library": "The videos you finished in the Splice video editor, ready to watch or download.",
  "/ai/video/showreel": "Clips that all began as a written sentence, and the steps from the first frame to the finished video.",
  "/ai/image": "Upscale, repair or edit a photo, or describe a picture that does not exist yet. Free to use in the browser.",
  "/ai/3d": "Describe something in a few words, get a 3D model made of simple shapes, and walk around it in the browser.",
  "/ai/3d/splat": "Walk through places rebuilt from photos as Gaussian splats, or open and crop your own PLY, SPLAT, KSPLAT and SPZ files.",
  "/ai/3d/room": "Film your room for 10 to 30 seconds and see it redesigned with new furniture.",
  "/chess": `Play chess against an engine or a friend in ${COUNTS.chess} modes, solve puzzles that fit your level and analyse your games. Free, in the browser.`,
  "/qr": "Design a QR code with your own shapes, colours and pictures. A real reader checks it after every change, so it still scans.",
  "/pathfinding": "A*, Dijkstra and ten more search algorithms on the real streets of 150 cities, from OpenStreetMap.",
  "/science": `${COUNTS.science} live views of space from NASA and others: the picture of the day, passing asteroids, solar flares, Mars photos and the space station.`,
  "/physics": "Drag a double pendulum and watch chaos at work: phase portraits, Lyapunov exponents and sixty pendulums that stop agreeing.",
  "/chernobyl": "Run the control room of Reactor 4 by hand, or let the night of 26 April 1986 happen again. A simulation of an RBMK reactor.",
  "/atoms": "Pick an element or an isotope, watch its electrons, then make it decay or split it with a neutron.",
  "/runner": "An endless runner in three lanes. Steer with your hand in front of the camera, with the keyboard or by touch.",
  "/gesture-memes": "Make one of ten gestures at the camera and get the cat picture that fits. Your own picture stays on your device.",
  "/gesture-hammy": "A hamster with fifteen moods that reacts to your face, hands and arms. The camera picture stays on your device.",
  "/codex": `${COUNTS.codex} free browser games built from scratch: Tetris, Sudoku, Pac-Man, Connect Four and more, with rules, difficulty levels and saved scores.`,
  "/osint": `${COUNTS.osint} free lookups for domains, addresses, phone numbers and names, and a directory of over 1,000 other OSINT tools.`,
  "/lab": `${COUNTS.lab} small demos to play with, from northern lights to a SQL prompt. Everything runs in your browser.`,
  "/algorithms": `${COUNTS.algorithms} algorithms and data structures, step by step. Change the input while it runs, and run the code in C, C++, Python, Java and Rust.`,
  "/yt-dl": "Paste a YouTube link and save the video as an MP4, up to 4K, or only its sound as an MP3.",
};

/** With a full stop at the end, as the menu leaves it out. */
const sentence = (s) => s.replace(/([^.!?])$/, "$1.");

const address = (path) => path.split("?")[0].replace(/(.)\/+$/, "$1");
const LISTED = new Set(["/", ...ROUTES.map((r) => address(r.path))]);

/** The page that owns an address: the one at it, or at its first part. /science/mars → /science. */
const owner = (path) => {
  const first = `/${path.split("/")[1]}`;
  return routeAt(path) ?? routeAt(ALIASES[first] ?? first);
};

/**
 * `path` is the address a search engine should keep for this page, null when it
 * should keep none: one match, one render, a locked page, a wrong address.
 * `drawer` is set on pages that hold many small things: what is inside one of
 * them (a game, a demo, a module) has a head of its own, see `itemHead`.
 */
export function headFor(pathname, search = "") {
  const at = address(pathname);
  const here = ALIASES[at] ?? at;
  const path = LISTED.has(here) ? here : null;
  if (isAIPath(here)) {
    const { page } = matchAI(here, search);
    return { title: aiTitle(here, search), about: (!page?.tabs && ABOUT[path]) || (page?.blurb ?? routeAt("/ai").blurb), path };
  }
  const page = here === "/" ? null : owner(here);
  if (!page) return { ...HOME_HEAD, path };
  return { title: TITLES[here] ?? `${page.tab ?? page.title} · Sid`, about: ABOUT[here] ?? sentence(page.blurb), path, drawer: page.drawer, name: page.title };
}

// What is true of everything of a kind. It fills up a sentence that is short.
const MORE = {
  Tool: (i) => `${i.where}.`,
  Game: () => "A free game in the browser, no account needed.",
  Problem: () => "Solved step by step, with code.",
  NASA: () => "Free to browse, with public data about space.",
  "Web toy": () => "Free to play with in the browser.",
};
const SHELF = { Game: "Browser game", Problem: "Algorithm problem", NASA: "Live space data" };

/** One thing inside a drawer: an entry of collections.js. `head` and `about` of an entry win. */
export function itemHead(item, page) {
  const more = MORE[item.kind]?.(item);
  const short = sentence(item.blurb);
  const full = more ? `${short} ${more}` : short;
  const shelf = `${item.title} · ${SHELF[item.kind] ?? page.name}`;
  return {
    title: item.head ?? [`${shelf} · Sid`, shelf].find((t) => t.length <= 60) ?? item.title,
    about: item.about ?? (full.length > 160 ? short : full),
    path: address(item.path),
  };
}
