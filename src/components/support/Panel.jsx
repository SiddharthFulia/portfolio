// The panel below every page (Kofi.jsx). It asks what fits the page.
import { useEffect } from "react";
import { installCardPointer } from "../../lib/cardPointer";
import { Button } from "../ui";
import { toKofi } from "../Kofi";
import GlassCup from "./GlassCup";
import "./support.css";

const ASKS = [
  [/^\/(tools|qr|yt-dl|osint)/, "Did a tool", "save you time?"],
  [/^\/(codex|chess|play|runner|simple-game)/, "Had a", "good game?"],
  [/^\/algorithms/, "Did it", "finally click?"],
  [/^\/ml/, "Did a model", "make sense?"],
  [/^\/lab/, "Found something", "to play with?"],
  [/^\/(science|explore)/, "Learned something", "new?"],
  [/^\/ai/, "Made something", "you like?"],
  [/./, "Did you", "like it here?"],
];

export default function Panel({ path }) {
  useEffect(() => installCardPointer(), []);
  const [, ask, more] = ASKS.find(([page]) => page.test(path));
  return (
    <section aria-labelledby="kofi-ask" data-pointer-card className="kofi kofi-band">
      <GlassCup />
      <div className="min-w-0">
        <h2 id="kofi-ask" className="text-h2">{ask} <span className="serif-accent text-grad">{more}</span></h2>
        <p className="kofi-text">Everything here is free and without ads, made by one person. A coffee helps me keep it that way.</p>
      </div>
      <Button variant="primary" {...toKofi} className="kofi-open">Buy me a coffee</Button>
    </section>
  );
}
