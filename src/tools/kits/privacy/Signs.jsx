// A password to read off and type somewhere else: numbers and signs have a colour of their own.
import "./privacy.css";

const kind = (c) => (/\d/.test(c) ? "number" : /\p{L}/u.test(c) ? undefined : "sign");
export default function Signs({ word }) {
  return <span className="dt-signs">{word.match(/\d+|\p{L}+|[^\d\p{L}]+/gu).map((part, i) => <i key={i} data-k={kind(part)}>{part}</i>)}</span>;
}
