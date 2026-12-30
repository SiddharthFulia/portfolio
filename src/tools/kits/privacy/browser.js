// Loaded before every kit of this folder, in the browser only (see ../../load.js).
import { workWith } from "./slow.js";

workWith(() => new Worker(new URL("./worker.js", import.meta.url), { type: "module" }), {
  Pieces: () => import("./Pieces.jsx"),
  Sums: () => import("./Sums.jsx"),
  Way: () => import("./Way.jsx"),
});
