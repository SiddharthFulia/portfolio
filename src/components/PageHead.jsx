// The browser-tab title and the description, for every address (data/heads.js).
// Detail pages (one match, one render, one chat) still write their own title:
// they load later than this and know the name of what they show.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { headFor, itemHead } from "../data/heads";

const put = ({ title, about }) => {
  document.title = title;
  document.querySelector('meta[name="description"]')?.setAttribute("content", about);
};

export default function PageHead() {
  const { pathname, search } = useLocation();
  const page = headFor(pathname, search);
  const { title, about, drawer, name } = page;
  // A game, topic or module has its own address, a lab demo is ?exp=.
  const demo = drawer && new URLSearchParams(search).get("exp");
  const inside = drawer && (demo ? `${pathname}?exp=${demo}` : pathname);

  useEffect(() => {
    put({ title, about });
    if (!inside) return undefined;
    let here = true;
    import("../data/collections").then((m) => (drawer === "tools" ? m.withWords() : m.COLLECTION_ITEMS)).then((all) => {
      const item = all.find((i) => i.path === inside);
      if (here && item) put(itemHead(item, { name }));
    }, () => {});
    return () => { here = false; };
  }, [pathname, title, about, drawer, inside, name]);
  return null;
}
