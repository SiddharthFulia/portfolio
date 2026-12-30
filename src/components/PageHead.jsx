// The browser-tab title, the description and the canonical address, for every
// address (data/heads.js). The HTML of an address has them already when it is
// opened; this keeps them right while somebody moves around in the app.
// Detail pages (one match, one render, one chat) still write their own title:
// they load later than this and know the name of what they show.
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { headFor, itemHead } from "../data/heads";
import { putHead } from "../lib/pageHead";

export default function PageHead() {
  const { pathname, search } = useLocation();
  const { title, about, path, drawer, name } = headFor(pathname, search);
  // A game, topic or module has its own address, a lab demo is ?exp=.
  const demo = drawer && new URLSearchParams(search).get("exp");
  const inside = drawer && (demo ? `${pathname}?exp=${demo}` : pathname);

  // The structured data in the HTML is about the address that was opened.
  const opened = useRef(pathname);
  useEffect(() => { if (pathname !== opened.current) document.getElementById("facts")?.remove(); }, [pathname]);

  useEffect(() => {
    if (path || !inside) putHead({ title, about, path });
    else if (pathname !== opened.current) document.title = title;
    if (!inside) return undefined;
    let here = true;
    import("../data/collections").then((m) => (drawer === "tools" ? m.withWords() : m.COLLECTION_ITEMS)).then((all) => {
      const item = all.find((i) => i.path === inside);
      // What is under /algorithms and is no lesson is a problem or a section: those pages write their own.
      if (!here || (drawer === "algorithms" && item?.kind !== "Algorithm")) return;
      if (item) putHead(itemHead(item, { name }));
      else if (!path) putHead({ title: document.title, about, path });
    }, () => {});
    return () => { here = false; };
  }, [pathname, title, about, path, drawer, inside, name]);
  return null;
}
