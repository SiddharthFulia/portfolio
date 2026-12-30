// The ways into the window "Missing a tool?", all with the same small mark: a
// card that is not there yet, like the one on the plan inside.
import { useRef } from "react";
import { Cup, KOFI_URL } from "../../components/Kofi";
import { GlassEdge, useRimLight } from "../../components/glass/GlassLens";
import { Button } from "../../components/ui";
import { warm } from "./loadForm";
import "./ways.css";

export const Blank = ({ size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="wi-blank">
    <rect className="wi-dash" x="2.5" y="2.5" width="19" height="19" rx="6" />
    <rect className="wi-ink" x="2.5" y="2.5" width="19" height="19" rx="6" pathLength="100" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);

/** The first way in, at the end of the examples under the search. */
export function WayIn({ onAsk }) {
  const box = useRef(null);
  useRimLight(box);
  return (
    <span ref={box} className="wi-way">
      <Button variant="bare" className="glass-btn wi-mark" onClick={() => onAsk()} {...warm}><Blank />Missing a tool?<GlassEdge /></Button>
    </span>
  );
}

/** The one line below a search that found something. */
export const NotIt = ({ onAsk }) => (
  <p data-wish-way className="wi-notit">Not it?<Button variant="bare" className="wi-mark tl-ask-link" onClick={onAsk} {...warm}><Blank size={18} />Ask for the tool</Button></p>
);

export const AskFor = ({ onAsk }) => <Button variant="secondary" className="wi-mark !min-h-[48px] !px-5" icon={<Blank size={18} />} onClick={onAsk} {...warm}>Ask for this tool</Button>;

export const AskLink = ({ onAsk, children }) => <Button variant="bare" className="tl-ask-link" onClick={() => onAsk()} {...warm}>{children}</Button>;

export const Coffee = () => (
  <p className="tl-coffee"><Cup /><span>Everything here is free. If it saved you some time, you can <a href={KOFI_URL} target="_blank" rel="noreferrer">buy me a coffee</a>.</span></p>
);
