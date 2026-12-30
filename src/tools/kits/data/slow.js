// Big input is worked on in a worker, so that the page stays awake.
//
//   run: slow("csvClean", (text, values) => ({ table: … }), async (answer) => ({ ...answer, node: … }))
//
// The first name is the export of the kit (worker.js looks it up there), the
// work gets and gives plain data only, and `draw` adds a drawing on the page.
// `always` uses the worker for small input too, with `limit` milliseconds: for
// patterns of the visitor, which can run for ever.
import { createElement } from "react";
import { problem } from "../../problem.js";

const BIG = 150_000;
// Firefox stops a pattern that runs for ever by itself, and every browser a text nested too deep
const GAVE_UP = /too much recursion|regular expression|call stack/i;
const size = (args) => args.reduce((n, a) => n + (typeof a === "string" ? a.length : 0), 0);

/** One for each folder of kits, because each has a worker of its own. */
export function sideRoom() {
  // browser.js says how the worker is started. It can't be said here: the worker
  // loads this file too, and no worker can be packed into itself.
  let start = null, drawings = null;
  const workWith = (worker, pictures) => { start = worker; drawings = pictures; };
  const running = new Map();

  function aside(id, args, limit = 60_000, { progress, signal } = {}) {
    // a newer question makes the one before it pointless
    running.get(id)?.();
    return new Promise((ok, no) => {
      const worker = start();
      const end = () => { clearTimeout(timer); worker.terminate(); if (running.get(id) === end) running.delete(id); };
      const timer = limit < Infinity ? setTimeout(() => { end(); no(new TimeUp(limit)); }, limit) : 0;
      signal?.addEventListener("abort", () => { end(); no(new Error("Stopped")); });
      running.set(id, end);
      worker.onmessage = ({ data }) => { if (data.progress !== undefined) { progress?.(data.progress); return; } end(); if (data.error) no(Object.assign(new Error(!data.shown && GAVE_UP.test(data.error) ? "This browser gave up: the pattern or the text is too much work for it. Try a simpler pattern or less text." : data.error), (data.shown || GAVE_UP.test(data.error)) && { name: "Problem", at: data.at })); else ok(data.answer); };
      worker.onerror = (e) => { end(); no(new Error(e.message || "The worker did not start")); };
      worker.postMessage({ id, args });
    });
  }

  function slow(id, work, draw = (answer) => answer, { always = false, limit } = {}) {
    const run = async (...args) => draw(start && (always || size(args) > BIG) ? await aside(id, args, limit) : work(...args), ...args);
    return Object.assign(run, { work });
  }

  /** The same for tools that open files: the work gets [{ name, bytes }] and may give blobs back. */
  function slowFiles(id, work, limit = 180_000) {
    const run = async (files, values) => {
      const list = await Promise.all([files].flat().map(async (f) => ({ name: f.name, type: f.type, bytes: new Uint8Array(await f.arrayBuffer()) })));
      return start ? aside(id, [list, values], limit) : work(list, values);
    };
    return Object.assign(run, { work });
  }

  /** A drawing for an answer: only in the browser, the tests in node read the rest. */
  const show = async (name, props) => (drawings ? createElement((await drawings[name]()).default, props) : undefined);

  return { workWith, aside, slow, slowFiles, show, there: () => !!start };
}
class TimeUp extends Error {
  name = "Problem";
  constructor(ms) { super(`This took longer than ${Math.round(ms / 1000)} seconds, so I stopped it. Try it with less text or a simpler pattern.`); }
}
export const { workWith, aside, slow, slowFiles, show } = sideRoom();

export const count = (n, one, many = `${one}s`) => `${n.toLocaleString("en-US")}${one ? ` ${n === 1 ? one : many}` : ""}`;
export const TOO_LONG = 40 * 1024 * 1024;
export const tooLong = (text) => { if (text.length > TOO_LONG) problem("That is more than 40 MB of text. Cut it into parts first."); };
