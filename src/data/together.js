// The games with other people that stand on the shelf of /play, as plain data for
// the menu, the search and the counts. A game counts as soon as it has a view:
// components/play/games/index.js asks Vite which have one, and this asks the folder.
// A browser cannot do that, so the build and the dev server put the bare list in
// the place of this file: scripts/site-plugin.mjs. Scripts run in the folder of the
// project, and several bundle this file, which an import of node:fs would not survive.
import { GAMES } from "../components/play/shared/games/list.js";

const files = globalThis.process?.getBuiltinModule?.("node:fs");
const hasView = (id) => files?.existsSync(`src/components/play/games/${id}/View.jsx`);

export const TOGETHER = Object.entries(GAMES).filter(([id]) => hasView(id)).map(([id, { name, goal }]) => ({ id, name, goal }));
