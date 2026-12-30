// [slug, name, shelf] of every tool: what the menu shows before anybody searches.
// The registry itself is 45 KB and the menu is fetched on every page, so the
// build (and the dev server) replaces this file with the bare list:
// scripts/site-plugin.mjs. Export plain values only.
import { OWN_TOOLS } from "./registry.js";

export const TOOL_NAMES = OWN_TOOLS.map((t) => [t.slug, t.name, t.cat]);
