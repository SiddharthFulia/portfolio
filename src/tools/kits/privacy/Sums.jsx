// Long rows of digits, each with its name above it and a button to copy it.
import { Check, X } from "lucide-react";
import { CopyButton } from "../../parts/actions";
import "./privacy.css";

/** list: [{ name, value, note, good }], good true or false marks a comparison */
export default function Sums({ list }) {
  return (
    <ul className="dt-sums">
      {list.map(({ name, value, note, good }) => (
        <li key={name + value} data-good={good}>
          <span className="dt-sums-name"><b>{name}</b>{note && <span>{good === true ? <Check size={14} aria-hidden /> : good === false ? <X size={14} aria-hidden /> : null}{note}</span>}</span>
          <code>{value}</code>
          <CopyButton variant="subtle" text={value} label="" aria-label={`Copy ${name}`} />
        </li>
      ))}
    </ul>
  );
}
