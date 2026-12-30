// The code of a tool, loaded when somebody opens it.
import { exportName } from "./registry";

const KITS = import.meta.glob("./kits/*/*.{js,jsx}");

export async function loadTool(tool) {
  const base = `./kits/${tool.kit.split("#")[0]}`;
  const get = KITS[`${base}.js`] ?? KITS[`${base}.jsx`];
  if (!get) throw new Error(`No code for ${tool.slug}`);
  // what a folder of kits needs in the browser only, such as its worker: kits/<folder>/browser.js
  await KITS[`./kits/${tool.kit.split("/")[0]}/browser.js`]?.();
  const def = (await get())[exportName(tool)];
  if (!def) throw new Error(`${tool.kit} has no export ${exportName(tool)}`);
  return def;
}

/** What stands below the tool (scripts/tool-notes.mjs). Without an answer there is simply nothing. */
export const loadNotes = (tool) => fetch(`/tool-notes/${tool.slug}.json`, { priority: "low", signal: AbortSignal.timeout?.(6000) }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
