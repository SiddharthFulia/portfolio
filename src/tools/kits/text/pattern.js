// Runs a pattern of the visitor with a time limit, and says in words what is
// wrong with one that is no pattern.
import { problem } from "../../problem.js";
import { work } from "./patternWork.js";

const PATIENCE = 1500;
const WRONG = [[/unterminated group|unterminated \(/i, "A bracket ( is opened and never closed."], [/unmatched '?\)/i, "There is a ) without a (."], [/character class/i, "A square bracket [ is opened and never closed."], [/nothing to repeat/i, "A sign like * or + has nothing before it to repeat. Write \\* for the sign itself."], [/at end of pattern/i, "The pattern ends with a \\. Write \\\\ for the sign itself."], [/quantifier/i, "The numbers in the curly brackets do not make sense, for example {5,2}."], [/range out of order/i, "A range in square brackets goes backwards, for example [z-a]."], [/group name|named/i, "The name of a group is not right. Write it like (?<year>...)."], [/invalid escape|invalid unicode/i, "There is a \\ before a letter that means nothing."]];

let own; // one worker, made again after it had to be stopped
export async function runPattern(job) {
  try { new RegExp(job.source, job.flags); } catch (e) { problem(WRONG.find(([re]) => re.test(e.message))?.[1] ?? "This is not a complete pattern yet."); }
  if (typeof Worker === "undefined") return work(job);
  own ??= new Worker(new URL("./pattern.worker.js", import.meta.url), { type: "module" });
  const worker = own;
  const answer = await new Promise((done) => {
    const id = setTimeout(() => { worker.terminate(); if (own === worker) own = null; done({ late: true }); }, PATIENCE);
    worker.addEventListener("message", (e) => { clearTimeout(id); done(e.data); }, { once: true });
    worker.postMessage(job);
  });
  if (answer.late) problem("This pattern takes too long on this text, so it was stopped. Repeats inside repeats, like (a+)+, are the usual reason.");
  if (answer.no) problem("The browser could not run this pattern.");
  return answer.ok;
}
export const plain = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
