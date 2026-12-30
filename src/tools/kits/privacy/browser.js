// Loaded before every kit of this folder, in the browser only (see ../../load.js).
import { workWith } from "./slow.js";

workWith(() => new Worker(new URL("./worker.js", import.meta.url), { type: "module" }), {
  Cut: () => import("./Cut.jsx"),
  Pieces: () => import("./Pieces.jsx"),
  Scale: () => import("./Scale.jsx"),
  Signs: () => import("./Signs.jsx"),
  Stripes: () => import("./Stripes.jsx"),
  Sums: () => import("./Sums.jsx"),
  Times: () => import("./Times.jsx"),
  Way: () => import("./Way.jsx"),
});
