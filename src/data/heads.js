// The title, the description and the one right address of every page, from the
// same lists as the menu. components/PageHead.jsx puts them on the page, and the
// build writes them into the HTML of each address (scripts/page-heads.mjs), which
// is what search engines and link previews read.
import { aiTitle, isAIPath, matchAI } from "./aiStudios.js";
import { COUNTS } from "./counts.js";
import { ALIASES, ROUTES, routeAt } from "./routes.js";

export const SITE = "https://www.siddharthfulia.com";

/** What the owner of the site is. Every page that says it takes it from here; in a sentence it is "full-stack AI engineer". */
export const ROLE = "Full-Stack AI Engineer";

export const HOME_HEAD = {
  title: `Siddharth Fulia · ${ROLE}`,
  about: `Full-stack AI engineer in Mumbai. ${COUNTS.tools} tools, ${COUNTS.codex} browser games, a chess platform and AI studios, all built by hand, free and without an account.`,
};

// The browser tab and the blue line of a search result: what one can do on the
// page, in the words people search for. The name of the page is its heading.
// Up to 42 characters, so that the name of the site still fits behind it.
const TITLES = {
  "/player": "Your card, your progress in the games and your machine learning",
  "/about": `About Siddharth Fulia, ${ROLE} in Mumbai`,
  "/projects": "Projects by Siddharth Fulia: AI, chess, open source",
  "/contact": `Contact Siddharth Fulia, ${ROLE} in Mumbai`,
  "/tools": `${COUNTS.tools} free online tools: PDF, images, text`,
  "/ai": "Free AI tools: chat, video, images, audio",
  "/ai/chat": "AI chat with a team of agents, free",
  "/ai/summarize": "Free AI text summarizer",
  "/ai/video": "AI video generator: text or photo to video",
  "/ai/video/realism": "Realistic AI video generator",
  "/ai/video/realism/library": "Realistic AI video clips to download",
  "/ai/video/lipsync": "AI lip sync: make a photo talk",
  "/ai/video/edit": "Free online video editor, no watermark",
  "/ai/video/edit/advanced": "Video editor with keyframes, in the browser",
  "/ai/video/edit/library": "Finished videos from the online editor",
  "/ai/video/showreel": "AI video examples, from sentence to film",
  "/ai/image": "AI image generator and photo upscaler",
  "/ai/audio": "AI music, text to speech, transcription",
  "/ai/3d": "Text to 3D model generator",
  "/ai/3d/splat": "Gaussian splat viewer: PLY, SPLAT, SPZ",
  "/ai/3d/room": "AI room redesign from a video",
  "/ai/vision": "Face detection, object detection and OCR",
  "/ai/vision/sentinel": "Live video detection with AI: crowds, fire",
  "/chess": "Play chess online free, engine or friend",
  "/chess-classic": "How a chess engine thinks, visualized",
  "/qr": "QR code generator with your own picture",
  "/pathfinding": "Pathfinding visualizer on real city maps",
  "/machine": "Inside a graphics card, in 3D",
  "/lodge": "Walk through a snowbound cabin",
  "/physics": "Double pendulum simulator: chaos theory",
  "/chernobyl": "Chernobyl reactor 4 simulator (RBMK)",
  "/atoms": "Atom simulator: electrons, decay, fission",
  "/runner": "Endless runner game with hand tracking",
  "/hand": "Hand tracking demo: draw in the air",
  "/gesture-memes": "Cat memes from your hand gestures",
  "/gesture-hammy": "Webcam hamster that reacts to your face",
  "/codex": `${COUNTS.codex} free browser games, no download`,
  "/play": "Online games with friends, no account",
  "/simple-game": "Snake game code, explained line by line",
  "/osint": "Free OSINT tools: domain, IP, phone",
  "/lab": `${COUNTS.lab} web demos to play with, and their code`,
  "/algorithms": "Algorithm visualizer with code",
  "/ml": "Machine learning models, live, with maths",
  "/ml/studio": "Train a model on your own data, free",
  "/yt-dl": "YouTube downloader: MP4 up to 4K or MP3",
  "/science": "NASA photos, asteroids and the ISS live",
  "/science/apod": "NASA Picture of the Day",
  "/science/epic": "Photos of the whole Earth, NASA EPIC",
  "/science/imagery": "Satellite photo of any place, Landsat",
  "/science/media": "NASA image and video library search",
  "/science/weather": "Space weather now: solar flares, storms",
  "/science/earth": "Map of wildfires, volcanoes and storms",
  "/science/asteroids": "Asteroids near Earth this week",
  "/science/fireballs": "Fireball map: meteors since 1988",
  "/science/satellites": "ISS live tracker and satellite orbits",
  "/science/tech": "NASA inventions open to companies",
  "/science/mars": "Newest Mars photos from the rovers",
  "/explore": "Pokedex, meme generator, rocket launches",
  "/explore/pokedex": "Pokedex with stats, types and abilities",
  "/explore/rickmorty": "Rick and Morty characters, all of them",
  "/explore/launches": "Next rocket launches with countdown",
  "/explore/mtg": "Magic: The Gathering card search",
  "/explore/memes": "Meme generator: add text, download PNG",
  "/explore/food": "Recipes with ingredients and videos",
  "/explore/dogs": "Dog breeds with photos",
  "/explore/countries": "Countries: flags, population, languages",
  "/explore/quotes": "Quotes to read, copy and keep",
};

/** The first that fits into a search result: with the name, without it, only the thing itself. */
const fit = (...titles) => titles.find((t) => t.length <= 60) ?? titles.at(-1);
const named = (title) => (title.includes("Siddharth") ? title : fit(`${title} · Siddharth Fulia`, title));

// What a search result says about a page whose sentence in the menu is too short
// for that. 50 to 160 characters, and only what the page really has.
const ABOUT = {
  "/about": "Full-stack AI engineer in Mumbai, founding engineer at Passionfruit. Work experience, published research, and 186th in the world in Meta Hacker Cup 2025.",
  "/projects": "Shipped work by Siddharth Fulia: published research, a full chess platform and open-source tools for AI, video and the web.",
  "/contact": "Write to Siddharth Fulia, full-stack AI engineer in Mumbai: a contact form, email, GitHub and LinkedIn. Answers come within 24 hours.",
  "/ai": "Free AI tools, without an account: chat with a team of agents, make pictures, sound, 3D and video, and find out what is in a photo.",
  "/ai/chat": "Ask a team of AI agents. One answers, and for a big job it brings in specialists who work at the same time. Free, without an account.",
  "/ai/summarize": "Paste an article, a chat or your notes and get the point of it in two to five sentences. Free, without an account.",
  "/ai/video": "Short video clips from a sentence or a photo. The studio models run on an RTX 5090 at home. You can also trim and join clips of your own.",
  "/ai/video/realism": "Say what happens, then choose the lens, the light and the film. The prompt is rewritten so that the clip looks filmed.",
  "/ai/video/lipsync": "Give it a portrait and an audio clip, and the mouth follows every word. Lip sync for photos, free to use.",
  "/ai/video/edit/advanced": "A timeline editor with keyframes, colour and effects. It works only in your browser and saves an MP4 to your downloads.",
  "/ai/video/edit/library": "The videos you finished in the Splice video editor, ready to watch or download.",
  "/ai/video/showreel": "Clips that all began as a written sentence, and the steps from the first frame to the finished video.",
  "/ai/image": "Upscale, repair or edit a photo, or describe a picture that does not exist yet. Free, without an account.",
  "/ai/audio": "Music, sound effects and spoken words from a line of text. Or bring a recording and get its words or its tracks. Free, without an account.",
  "/ai/3d": "Describe something in a few words, get a 3D model made of simple shapes, and walk around it. Free, without an account.",
  "/ai/3d/splat": "Walk through places rebuilt from photos as Gaussian splats, or open and crop your own PLY, SPLAT, KSPLAT and SPZ files.",
  "/ai/vision": "Find faces, objects and text in a photo, or change the photo with words. Free, without an account.",
  "/ai/3d/room": "Film your room for 10 to 30 seconds. Its furniture is found, and you read what the room is missing, and why.",
  "/chess": `Play chess against an engine or a friend in ${COUNTS.chess} modes, solve puzzles that fit your level and analyse your games. Free, without an account.`,
  "/qr": "Design a QR code with your own shapes, colours and pictures. A real reader checks it after every change, so it still scans. Free, without an account.",
  "/pathfinding": "A*, Dijkstra and ten more search algorithms on the real streets of 150 cities, from OpenStreetMap.",
  "/science": `${COUNTS.science} live views of space from NASA and others: the picture of the day, asteroids, solar flares, Mars photos and the space station. Free, without an account.`,
  "/explore": `${COUNTS.explore} things to play with, live from public sources: Pokemon, rocket launches, recipes, memes, countries and more. Free, without an account.`,
  "/tools": `${COUNTS.tools} free tools for PDFs, pictures, video, text and code, without an account. Nearly all work in your browser, so your files stay on your device.`,
  "/physics": "Drag a double pendulum and watch chaos at work: phase portraits, Lyapunov exponents and sixty pendulums that stop agreeing.",
  "/chernobyl": "Run the control room of Reactor 4 by hand, or let the night of 26 April 1986 happen again. A simulation of an RBMK reactor.",
  "/atoms": "Pick an element or an isotope, watch its electrons, then make it decay or split it with a neutron.",
  "/runner": "An endless runner in three lanes. Steer with your hand in front of the camera, with the keyboard or by touch.",
  "/gesture-memes": "Make one of ten gestures at the camera and get the cat picture that fits. Your own picture stays on your device.",
  "/gesture-hammy": "A hamster with fifteen moods that reacts to your face, hands and arms. The camera picture stays on your device.",
  "/codex": `${COUNTS.codex} free browser games built from scratch: Tetris, Sudoku, Pac-Man and more on your own, and ${COUNTS.together} with other people. No account needed.`,
  "/play": "Open a table, send the link and play together in the browser: air hockey, a floor that falls away, chess, Connect Four and more. No account needed.",
  "/osint": `${COUNTS.osint} free lookups for domains, addresses, phone numbers and names, without an account, and a directory of over 1,000 other OSINT tools.`,
  "/lab": `${COUNTS.lab} free web demos to play with, no account needed. Most give you their code to copy: HTML, React, Next.js, Vue, Svelte, Angular, or Python, Java and C++.`,
  "/algorithms": `${COUNTS.algorithms} algorithm lessons step by step, and practice problems with hints, tests and solutions in Python, JavaScript, Java and C++. Free, without an account.`,
  "/ml": `${COUNTS.ml} machine learning models and methods to train live in the browser. Watch every step, read the maths and the code behind it. Free, without an account.`,
  "/ml/studio": "Train a model on a table of any size: CSV, Excel, JSON, Parquet or NumPy. In your browser, on the server or on a graphics card. Free, without an account.",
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
 * `drawer` is set on pages that hold many things: what is inside one of
 * them (a game, a demo, a module) has a head of its own, see `itemHead`.
 */
export function headFor(pathname, search = "") {
  const at = address(pathname);
  const here = ALIASES[at] ?? at;
  const path = LISTED.has(here) ? here : null;
  if (isAIPath(here)) {
    const { page } = matchAI(here, search);
    return { title: named((!page?.tabs && TITLES[path]) || aiTitle(here, search)), about: (!page?.tabs && ABOUT[path]) || (page?.blurb ?? routeAt("/ai").blurb), path };
  }
  // One person's own page: a title for the tab, but no address for search engines.
  if (here === "/player") return { title: named(TITLES[here]), about: "Your card, what you have done in the games so far, and what you have trained in machine learning.", path: null };
  const page = here === "/" ? null : owner(here);
  if (!page) return { ...HOME_HEAD, path };
  return { title: named(TITLES[here] ?? page.title), about: ABOUT[here] ?? sentence(page.blurb), path, drawer: page.drawer, name: page.title };
}

// What is true of everything of a kind. It fills up a sentence that is short.
const MORE = {
  Tool: (i) => `${i.where}.`,
  "Lab demo": (i) => i.kits && `With its code to copy: ${i.kits}.`,
  Game: () => "A free game in the browser, no account needed.",
  Problem: () => "Solved step by step, with code.",
  Model: () => "Train it live, step by step, with the maths and the code.",
  Problems: () => "Problems to solve, with tests to run and solutions shown step by step.",
  NASA: () => "Free to browse, with public data about space.",
  "Web toy": () => "Free to play with in the browser.",
};
// What people add to the name when they search for one.
const SEARCHED = {
  Tool: (i) => `${i.title} · Free${i.where.startsWith("Our server") ? " online" : ", in your browser"}`,
  Game: (i) => `Play ${i.title} free in your browser`,
  Problem: (i) => fit(`${i.title} · Algorithm problem`, `${i.title}, with code`, i.title),
  Problems: (i) => `${i.what}: practice problems`,
  Model: (i) => fit(`${i.title}, explained live with maths and code`, `${i.title}: live, with maths and code`, `${i.title}, live and explained`, i.title),
};

/** One thing inside a drawer: an entry of collections.js. `head` and `about` of an entry win. */
export function itemHead(item, page) {
  const more = MORE[item.kind]?.(item);
  const short = sentence(item.blurb);
  const full = more ? `${short} ${more}` : short;
  const path = address(item.path);
  // A lab demo is /lab?exp=…: its address without the question is that of the whole page.
  const title = (item.path === path ? TITLES[path] : null) ?? SEARCHED[item.kind]?.(item) ?? `${item.title} · ${page.name}`;
  return {
    title: item.head ?? fit(named(title), item.title),
    about: item.about ?? (full.length > 160 ? short : full),
    path,
  };
}
