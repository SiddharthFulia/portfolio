// Everything behind the Workbench drawers, one entry per game, demo, topic and
// module: { path, title, blurb, kind, card | media | glyph }. Built from the lists
// the pages themselves use. Import it lazily: nothing here is needed at first load.
import { CATEGORIES as GAME_CATEGORIES, PLAYABLE_GAMES } from "../components/arcade/gameRegistry.js";
import { CATEGORIES as TOPIC_CATEGORIES, TOPICS } from "../components/algorithms/topics.js";
import { LAB_CATEGORIES, LAB_DEMOS } from "./labDemos.js";
import { EXPLORE_MODULES, SCIENCE_MODULES } from "./modules.js";
import { ROUTES } from "./routes.js";

const group = (label, items) => ({ label, items });

const topic = (t) => ({ path: `/algorithms/${t.slug}`, title: t.title, what: t.complexity, blurb: t.summary, kind: "Algorithm", glyph: t.complexity, keywords: t.tags.join(" ") });
const inside = (id) => ROUTES.filter((r) => r.inside === id).map((r) => ({ ...r, kind: "Page" }));

const SCIENCE_LABELS = { imagery: "Pictures", weather: "Weather", objects: "Passing by", missions: "Missions" };

/** Drawer id → labelled groups of entries. */
export const COLLECTIONS = {
  codex: GAME_CATEGORIES.map((c) => group(c, PLAYABLE_GAMES.filter((g) => g.category === c).map((g) => ({
    path: `/codex/${g.slug}`, title: g.title, blurb: g.desc, kind: "Game", media: `codex-${g.slug}`, keywords: `game ${c}`,
  })))),
  lab: LAB_CATEGORIES.map((c) => group(c.label, LAB_DEMOS.filter((d) => d.cat === c.id).map((d) => ({
    path: `/lab?exp=${d.id}`, title: d.title, blurb: d.desc, kind: "Lab demo", card: `lab/${d.id}`, keywords: `demo ${d.tags.join(" ")}`,
  })))),
  algorithms: [
    ...TOPIC_CATEGORIES.map((c) => group(c, TOPICS.filter((t) => t.category === c).map(topic))),
    group("See the code run", inside("algorithms")),
  ],
  science: Object.entries(SCIENCE_LABELS).map(([id, label]) => group(label, SCIENCE_MODULES.filter((m) => m.cat === id).map((m) => ({
    path: `/science/${m.id}`, title: m.label, blurb: m.desc, kind: "NASA", card: `science/${m.id}`, keywords: `nasa space ${m.api}`,
  })))),
  explore: [group("All nine", EXPLORE_MODULES.map((m) => ({
    path: `/explore/${m.id}`, title: m.label, blurb: m.desc, kind: "Web toy", card: `explore/${m.id}`, keywords: "api",
  })))],
};

/** The same entries in one flat list, for searching. */
export const COLLECTION_ITEMS = Object.values(COLLECTIONS).flatMap((groups) => groups.flatMap((g) => g.items)).filter((i) => i.kind !== "Page");

export const countOf = (id) => COLLECTIONS[id].reduce((n, g) => n + g.items.filter((i) => i.kind !== "Page").length, 0);
