// The quiet block below a tool: what can be set, an example with the real answer,
// and what is good to know. scripts/tool-notes.mjs writes it from the tools themselves
// and says what the parts are; the HTML of the page has the same words. Nothing is
// written here, so that both always agree.
const Rows = ({ rows }) => <dl className="tl-notes-rows">{rows.map(([name, value, note], i) => <div key={i}><dt>{name}{note && <small>{note}</small>}</dt><dd>{value}</dd></div>)}</dl>;
const Terms = ({ terms }) => <dl className="tl-notes-terms">{terms.map(([name, words]) => <div key={name}><dt>{name}</dt><dd>{words}</dd></div>)}</dl>;
const Text = ({ pre, label }) => <figure><figcaption>{label}</figcaption><pre tabIndex={0}>{pre}</pre></figure>;
const Table = ({ head, rows }) => <div className="tl-table" tabIndex={0} role="region" aria-label="Table"><table><thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody></table></div>;

const partOf = (x, i) => (x.p ? <p key={i}>{x.p}</p> : x.lines ? <ul key={i}>{x.lines.map((s) => <li key={s}>{s}</li>)}</ul>
  : x.terms ? <Terms key={i} {...x} /> : x.rows ? <Rows key={i} {...x} /> : x.pre ? <Text key={i} {...x} /> : <Table key={i} {...x.table} />);

export default function Notes({ notes }) {
  return (
    <div className="tl-notes">
      {notes.map(({ title, parts }) => <section key={title} data-wide={parts.some((x) => x.pre) || undefined}><h2>{title}</h2>{parts.map(partOf)}</section>)}
    </div>
  );
}
