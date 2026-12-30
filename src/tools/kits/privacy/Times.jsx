// How long the same thing takes in different ways, as bars. Yours stands out.
import "./privacy.css";

/** list: [{ name, note, value, share, mine }], share from 0 to 1 */
export default function Times({ list }) {
  return (
    <ul className="dt-times-list">
      {list.map(({ name, note, value, share, mine }) => (
        <li key={name} data-mine={mine || undefined}>
          <span><b>{name}</b> <small>{note}</small></span><strong>{value}</strong>
          <i aria-hidden><i style={{ width: `${Math.max(0.4, share * 100)}%` }} /></i>
        </li>
      ))}
    </ul>
  );
}
