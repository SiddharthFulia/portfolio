// Everything behind the Workbench drawers, one entry per game, demo, topic and
// module: { path, title, blurb, kind, card | media }. Built from the lists
// the pages themselves use. Import it lazily: nothing here is needed at first load.
import { CATEGORIES as GAME_CATEGORIES, PLAYABLE_GAMES } from "../components/arcade/gameRegistry.js";
import { PROBLEM_PLACES, morePlaces } from "../algorithms/places.js";
import { CATEGORIES as TOPIC_CATEGORIES, TOPICS } from "../components/algorithms/topics.js";
import { CHESS_MODES, CHESS_PARTS } from "./chessModes.js";
import { LAB_CATEGORIES, LAB_DEMOS } from "./labDemos.js";
import { kitNames } from "./labKits.js";
import { EXPLORE_MODULES, SCIENCE_MODULES } from "./modules.js";
import { OSINT_CATEGORIES, OSINT_TOOLS } from "./osintTools.js";
import { TOOL_CATEGORIES } from "../tools/categories.js";
import { TOOL_NAMES } from "../tools/names.js";
import { ROUTES } from "./routes.js";
import { TOGETHER } from "./together.js";
import { hueFor } from "./workbench.js";
import { FAMILIES } from "../ml/families.js";
import { MODELS } from "../ml/list.js";

const group = (label, items) => ({ label, items });

const TOPIC_HUE = hueFor(ROUTES.find((r) => r.drawer === "algorithms"));
const topic = (t) => ({ path: `/algorithms/${t.slug}`, title: t.title, what: t.complexity, blurb: t.summary, head: t.head, about: t.about, kind: "Algorithm", hue: TOPIC_HUE, media: `algorithms-${t.slug}`, keywords: t.tags.join(" ") });
const inside = (id) => ROUTES.filter((r) => r.inside === id).map((r) => ({ ...r, kind: "Page" }));

const SCIENCE_LABELS = { imagery: "Pictures", weather: "Weather", objects: "Passing by", missions: "Missions" };

/** Drawer id → labelled groups of entries. */
export const COLLECTIONS = {
  tools: TOOL_CATEGORIES.map((c) => ({ id: c.id, hue: c.hue, ...group(c.label, TOOL_NAMES.filter(([, , cat]) => cat === c.id).map(([slug, title]) => ({
    path: `/tools/${slug}`, title, blurb: `One of the tools for ${c.label.toLowerCase()}`, kind: "Tool", icon: slug, hue: c.hue, keywords: `tool ${c.label}`,
  }))) })).filter((g) => g.items.length),
  codex: [group("With other people", [...inside("codex"), ...TOGETHER.map((g) => ({
    path: `/play?game=${g.id}`, title: g.name, blurb: g.goal, kind: "Together", media: `play-${g.id}`, keywords: "game multiplayer online friends together",
  }))]), ...GAME_CATEGORIES.map((c) => group(c, PLAYABLE_GAMES.filter((g) => g.category === c).map((g) => ({
    path: `/codex/${g.slug}`, title: g.title, blurb: g.desc, kind: "Game", media: `codex-${g.slug}`, keywords: `game ${c}`,
  }))))],
  lab: LAB_CATEGORIES.map((c) => group(c.label, LAB_DEMOS.filter((d) => d.cat === c.id).map((d) => ({
    path: `/lab?exp=${d.id}`, title: d.title, blurb: d.desc, kind: "Lab demo", kits: kitNames(d.id), card: `lab/${d.id}`, keywords: `demo ${d.tags.join(" ")}`,
  })))),
  algorithms: [
    ...TOPIC_CATEGORIES.map((c) => group(c, TOPICS.filter((t) => t.category === c).map(topic))),
    group("See the code run", inside("algorithms")),
  ],
  ml: [
    group("On your own data", inside("ml")),
    ...FAMILIES.map((f) => group(f.name, MODELS.filter((m) => m.family === f.id).map((m) => ({
      path: `/ml/${m.slug}`, title: m.title, what: f.name, blurb: m.about, kind: "Model", media: `ml-${m.slug}`, keywords: `machine learning model ${m.task} ${m.also.join(" ")}`,
    })))),
  ].filter((g) => g.items.length),
  science: Object.entries(SCIENCE_LABELS).map(([id, label]) => group(label, SCIENCE_MODULES.filter((m) => m.cat === id).map((m) => ({
    path: `/science/${m.id}`, title: m.label, blurb: m.desc, kind: "NASA", card: `science/${m.id}`, keywords: `nasa space ${m.api}`,
  })))),
  explore: [group("All of them", EXPLORE_MODULES.map((m) => ({
    path: `/explore/${m.id}`, title: m.label, blurb: m.desc, kind: "Web toy", card: `explore/${m.id}`, keywords: "api",
  })))],
};

/** Parts of a page that has no drawer, by the path of that page. Only the search lists them. */
export const EXTRAS = {
  "/osint": OSINT_TOOLS.map((t) => ({
    path: `/osint?tool=${t.id}`, title: t.title, blurb: t.desc, kind: "Lookup", media: "osint",
    keywords: `osint lookup ${t.id} ${OSINT_CATEGORIES.find((c) => c.slug === t.cat).label}`,
  })),
  "/chess": [
    ...CHESS_MODES.filter((m) => m.id !== "standard").map((m) => ({
      path: `/chess?variant=${m.id}`, title: m.name, blurb: m.rules, kind: "Chess", media: "chess", keywords: "chess variant mode",
    })),
    ...CHESS_PARTS.map((p) => ({ path: `/chess?tab=${p.id}`, title: p.title, blurb: p.desc, kind: "Chess", media: "chess", keywords: p.keywords })),
  ],
  "/algorithms": PROBLEM_PLACES,
};

const behind = Object.values(COLLECTIONS).flatMap((groups) => groups.flatMap((g) => g.items)).filter((i) => i.kind !== "Page");
const together = (i) => i.kind === "Together";

/**
 * Everything behind the drawers and the extras in one flat list, for searching. Some
 * board games are there twice: the one for one player starts at once, so it comes first.
 */
export const COLLECTION_ITEMS = [
  ...behind.filter((i) => !together(i)),
  ...behind.filter(together),
  ...Object.values(EXTRAS).flat(),
];

export const countOf = (id) => COLLECTIONS[id].reduce((n, g) => n + g.items.filter((i) => i.kind !== "Page").length, 0);

let words = null;
/** The sentence and the search words of each tool, written into the entries above, and the algorithm problems. For whoever opens a search. */
export const withWords = () => (words ??= Promise.all([import("../tools/registry.js"), morePlaces()]).then(([{ toolAt, whereOf }, problems]) => {
  for (const item of COLLECTIONS.tools.flatMap((g) => g.items)) {
    const tool = toolAt(item.icon);
    item.blurb = tool.about;
    item.where = whereOf(tool);
    item.keywords += ` ${tool.words ?? ""}`;
  }
  COLLECTION_ITEMS.push(...problems);
  return COLLECTION_ITEMS;
}).catch((err) => { words = null; throw err; }));
