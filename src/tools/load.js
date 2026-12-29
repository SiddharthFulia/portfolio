// The code of a tool, loaded when somebody opens it.
import { exportName } from "./registry";

const KITS = import.meta.glob("./kits/*/*.{js,jsx}");

export async function loadTool(tool) {
  const base = `./kits/${tool.kit.split("#")[0]}`;
  const get = KITS[`${base}.js`] ?? KITS[`${base}.jsx`];
  if (!get) throw new Error(`No code for ${tool.slug}`);
  const def = (await get())[exportName(tool)];
  if (!def) throw new Error(`${tool.kit} has no export ${exportName(tool)}`);
  return def;
}
