// The differences of two JSONs or tables, coloured, one after the other.
import "./data.css";

const WORDS = { new: "New", gone: "Gone", changed: "Changed" };
const short = (s) => (s.length > 400 ? `${s.slice(0, 400)}…` : s);

export default function Changes({ list }) {
  return (
    <ul className="dt-changes">
      {list.map((d, i) => (
        <li key={i} data-kind={d.kind}>
          <span className="dt-changes-path">{d.path}</span>
          <span className="dt-changes-kind">{WORDS[d.kind]}</span>
          {d.before != null && <del>{short(d.before) || "empty"}</del>}
          {d.after != null && <ins>{short(d.after) || "empty"}</ins>}
        </li>
      ))}
    </ul>
  );
}
