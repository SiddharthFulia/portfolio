// One wish on its way to my inbox. It goes on when the window is closed, and a
// window that is opened again meanwhile finds it here: nothing is sent twice.
import { EMAIL, sendMail } from "../../lib/mail";
import { categoryAt } from "../categories";
import { EMPTY, countWish, keepDraft, readDraft } from "./draft";

const PATIENCE = 20_000; // ms

export const letter = ({ text, shelf, email }) => [
  `What it should do:\n${text.trim()}`,
  `Shelf: ${categoryAt(shelf)?.label ?? "not sure"}`,
  `Address: ${email.trim() || "no address left"}`,
  `Page: ${window.location.origin}${window.location.pathname}`,
].join("\n\n");

let going = null;
export const onItsWay = () => going;

/** { draft, soon, done }: `soon` says "sent", "failed" or, after a while, "silent"; `done` waits for the end. */
export function sendWish(draft) {
  if (going) return going;
  // My own address stands in for a missing one: the template needs a real one to answer to.
  const done = sendMail({ name: "Tool wish", email: draft.email.trim() || EMAIL, message: letter(draft) }).then(() => {
    countWish();
    if (readDraft().text === draft.text) keepDraft(EMPTY);
    return "sent";
  }, (error) => { console.error(error); return "failed"; });
  const soon = Promise.race([done, new Promise((late) => setTimeout(late, PATIENCE, "silent"))]);
  const mine = { draft, soon, done };
  going = mine;
  soon.then(() => { if (going === mine) going = null; });
  return mine;
}
