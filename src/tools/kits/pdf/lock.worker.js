// The other end of lock.js: { job: "locked" | "unlocked", bytes, more } in, { done } or { failed } out.
import { locked, unlocked } from "./lockWork.js";

onmessage = async ({ data: { job, bytes, more } }) => {
  try {
    const done = await { locked, unlocked }[job](bytes, more);
    postMessage({ done }, done.bytes ? [done.bytes.buffer] : []);
  } catch (e) { postMessage({ failed: `${e.name}: ${e.message}` }); }
};
