// Words with a number each, the largest first: languages, results. Nothing to press.
//   rows  [{ name, n, more }]      more: what stands smaller beside the number
import { number } from '../house/say'

export default function Bars({ title, note, rows, empty = 'Nothing yet in these days.' }) {
  const most = Math.max(1, ...rows.map((r) => r.n))
  return (
    <section className="ha-bars">
      <h3>{title}</h3>
      {note && <p className="ha-small">{note}</p>}
      {rows.length ? (
        <ul>
          {rows.map((r) => (
            <li key={r.name}>
              <span>{r.name}</span><b>{number(r.n)}{r.more && <small>{r.more}</small>}</b>
              <i aria-hidden className="ha-bar" style={{ '--part': r.n / most }} />
            </li>
          ))}
        </ul>
      ) : <p className="ha-small">{empty}</p>}
    </section>
  )
}
