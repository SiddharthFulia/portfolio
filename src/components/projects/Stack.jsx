// What a project is built with, as one quiet line of text.
export default function Stack({ items, className = "" }) {
  if (!items?.length) return null;
  return (
    <ul className={`pj-stack ${className}`} aria-label="Built with">
      {items.map((s) => <li key={s}>{s}</li>)}
    </ul>
  );
}
