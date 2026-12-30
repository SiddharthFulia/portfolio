// A long number cut into its parts, each with its meaning under it.
import { X } from "lucide-react";
import "./privacy.css";

/** parts: [{ text, name, wrong }] */
export default function Cut({ parts }) {
  return (
    <ul className="dt-cut" aria-label="The number in its parts">
      {parts.map(({ text, name, wrong }, i) => <li key={i} data-wrong={wrong || undefined}><b>{text}</b><span>{wrong && <X size={14} aria-hidden />}{name}</span></li>)}
    </ul>
  );
}
