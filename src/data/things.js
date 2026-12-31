// Everything behind the Workbench in one row: every tool, game, demo, lesson, feed and lookup.
// The number that the button in the header, the shelf at the end of a page and the search
// field of the menu say is the length of this list, so it is the same everywhere.
// Import it lazily, like collections.js: nothing in the first download needs it.
import { matchAI } from "./aiStudios.js";
import { COLLECTIONS, EXTRAS } from "./collections.js";
import { ROUTES, routeAt, toolRoutes } from "./routes.js";
import { DRAWERS, hueFor } from "./workbench.js";

const row = (items, hue) => items.filter((i) => i.kind !== "Page").map((entry) => ({ entry, hue: entry.hue ?? hue ?? hueFor(entry) }));

// The problems are left out: a search finds them, but they are part of one page, and they arrive later.
const extras = Object.keys(EXTRAS).filter((path) => path !== "/algorithms").flatMap((path) => row(EXTRAS[path], hueFor(routeAt(path))));
const drawer = (id) => row(COLLECTIONS[id].flatMap((g) => g.items), DRAWERS.find((d) => d.id === id)?.hue);
const others = Object.keys(COLLECTIONS).filter((id) => id !== "tools");

/** { entry, hue }, in the order of the shelf. By far the most are tools, so they are last. */
export const THINGS = [...row(toolRoutes), ...extras, ...others.flatMap(drawer), ...drawer("tools")];

const at = (path) => THINGS.findIndex((t) => t.entry.path === path);

/** Which of them is this page, or the page it belongs to? -1: none, like the contact page. */
export function placeOf(pathname, search) {
  const here = at(pathname + search);
  if (here >= 0) return here;
  const ai = matchAI(pathname, search).page;
  if (ai) return at(ai.parent ? matchAI(pathname, search).tool.path : ai.path);
  const inside = ROUTES.find((r) => r.path === pathname)?.inside;
  if (inside) return at(ROUTES.find((r) => r.drawer === inside).path);
  for (let p = pathname; p.length > 1; p = p.slice(0, p.lastIndexOf("/"))) if (at(p) >= 0) return at(p);
  return -1;
}
