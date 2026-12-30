// Writes the title, the description and the canonical address of a page into its
// head. components/PageHead.jsx does it for every address it knows; the problems of
// the algorithm library do it themselves, because their sentences are in their files.
import { SITE } from "../data/heads";

/** Finds the tag, or makes it; without a value there is none. */
const tag = (name, key, id, attr, value) => {
  const found = document.head.querySelector(`${name}[${key}="${id}"]`);
  if (!value) return found?.remove();
  const el = found ?? document.head.appendChild(document.createElement(name));
  el.setAttribute(key, id);
  return el.setAttribute(attr, value);
};

/** Without `path` the page is one that search engines should not keep. */
export const putHead = ({ title, about, path }) => {
  document.title = title;
  tag("meta", "name", "description", "content", about);
  tag("link", "rel", "canonical", "href", path && SITE + path);
  tag("meta", "name", "robots", "content", path ? null : "noindex");
};
