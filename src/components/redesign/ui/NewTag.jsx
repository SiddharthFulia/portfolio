// "New" beside the name of a tool that was added in the last weeks (`added` in
// data/aiStudios.js or routes.js). Nothing for all the others.
import { isNew } from "../../../data/routes";

export default function NewTag({ of }) {
  if (!isNew(of)) return null;
  return <span className="inline-block rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold leading-[1.5] tracking-normal text-accent-ink">New</span>;
}
