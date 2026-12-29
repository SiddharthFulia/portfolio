// The browser-tab title and the description of every address, from the same
// lists as the menu. components/PageHead.jsx puts them on the page.
import { aiTitle, isAIPath, matchAI } from "./aiStudios.js";
import { ALIASES, routeAt } from "./routes.js";

export const HOME_HEAD = {
  title: "Siddharth Fulia · AI Engineer",
  about: "AI engineer in Mumbai. AI tools, a chess platform, browser games, simulations and experiments, all built by hand and free to use.",
};

/** The page that owns an address: the one at it, or at its first part. /science/mars → /science. */
const owner = (pathname) => {
  const path = pathname.replace(/(.)\/+$/, "$1");
  const first = `/${path.split("/")[1]}`;
  return routeAt(ALIASES[path] ?? path) ?? routeAt(ALIASES[first] ?? first);
};

/**
 * `drawer` is set on pages that hold many small things: what is inside one of
 * them (a game, a demo, a module) has its own title, see `itemHead`.
 */
export function headFor(pathname, search = "") {
  if (isAIPath(pathname)) {
    const about = matchAI(pathname, search).page?.blurb ?? routeAt("/ai").blurb;
    return { title: aiTitle(pathname, search), about };
  }
  const page = owner(pathname);
  if (!page) return HOME_HEAD;
  return { title: `${page.tab ?? page.title} · Sid`, about: page.blurb, drawer: page.drawer, name: page.title };
}

export const itemHead = (item, page) => ({ title: `${item.title} · ${page.name} · Sid`, about: item.blurb });
