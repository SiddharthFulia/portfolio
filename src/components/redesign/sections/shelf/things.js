// Everything behind the Workbench in one long row, and where on it a page stands.
// The same things its search field counts: every tool, game, demo, lesson, feed and lookup.
import { matchAI } from "../../../../data/aiStudios";
import { COLLECTIONS, EXTRAS } from "../../../../data/collections";
import { ROUTES, routeAt, toolRoutes } from "../../../../data/routes";
import { DRAWERS, hueFor } from "../../../../data/workbench";

const row = (items, hue) => items.filter((i) => i.kind !== "Page").map((entry) => ({ entry, hue: entry.hue ?? hue ?? hueFor(entry) }));
const drawer = (id) => row(COLLECTIONS[id].flatMap((g) => g.items), DRAWERS.find((d) => d.id === id).hue);
const extras = (path) => row(EXTRAS[path], hueFor(routeAt(path)));

export const THINGS = [
  ...row(toolRoutes), ...extras("/chess"), ...drawer("codex"), ...drawer("lab"), ...drawer("algorithms"),
  ...drawer("science"), ...drawer("explore"), ...extras("/osint"), ...drawer("tools"),
];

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
