// The side room of this folder: finds the job by its name and does it here.
import * as files from "./files.js";
import * as rename from "./rename.js";
import * as texts from "./texts.js";

const JOBS = { ...files, ...rename, ...texts };

self.onmessage = async ({ data: { id, args } }) => {
  let told = 0;
  const progress = (n) => { const now = performance.now(); if (now - told > 60) { told = now; self.postMessage({ progress: n }); } };
  try { self.postMessage({ answer: await JOBS[id].run.work(...args, progress) }); }
  catch (e) { self.postMessage({ error: e.message || String(e), shown: e.name === "Problem", at: e.at }); }
};
