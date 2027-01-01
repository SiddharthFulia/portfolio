// How many there are of everything, counted from the lists themselves. Texts use
// these, so a number is never typed by hand.
//
// The lists are long and this is in the first download, so the build (and the
// dev server) replaces this file with the bare numbers: scripts/site-plugin.mjs.
// Export plain values only.
import { TOPICS } from "../components/algorithms/topics.js";
import { PLAYABLE_GAMES } from "../components/arcade/gameRegistry.js";
import { CHESS_MODES } from "./chessModes.js";
import { MODELS } from "../ml/list.js";
import { LAB_DEMOS } from "./labDemos.js";
import { EXPLORE_MODULES, SCIENCE_MODULES } from "./modules.js";
import { OSINT_TOOLS } from "./osintTools.js";
import { TOGETHER } from "./together.js";
import { OWN_TOOLS } from "../tools/registry.js";

export const COUNTS = {
  // all games of the Codex: those for one, and those with other people
  codex: PLAYABLE_GAMES.length + TOGETHER.length,
  alone: PLAYABLE_GAMES.length,
  together: TOGETHER.length,
  lab: LAB_DEMOS.length,
  algorithms: TOPICS.length,
  ml: MODELS.length,
  science: SCIENCE_MODULES.length,
  explore: EXPLORE_MODULES.length,
  osint: OSINT_TOOLS.length,
  chess: CHESS_MODES.length,
  tools: OWN_TOOLS.length,
};
