// Loaded before every kit of this folder, in the browser only (see ../../load.js).
import { workWith } from "./slow.js";

workWith(() => new Worker(new URL("./worker.js", import.meta.url), { type: "module" }), {
  Way: () => import("./Way.jsx"),
});
