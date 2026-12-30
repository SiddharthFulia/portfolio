// A pattern of the visitor can take for ever on the wrong text, so it runs here
// and is stopped from outside (pattern.js).
import { work } from "./patternWork.js";

self.onmessage = (e) => { try { self.postMessage({ ok: work(e.data) }); } catch (error) { self.postMessage({ no: error.message }); } };
