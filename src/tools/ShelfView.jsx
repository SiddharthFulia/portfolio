// What stands under the switch of /tools: a look at every shelf, or one shelf with all its tools.
import { memo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Arrive } from "../components/redesign/motion";
import CategoryHead from "../components/redesign/ui/CategoryHead";
import { SHELF_ICONS, iconOf } from "./icons";
import ToolCard from "./ToolCard";
import { SHELVES } from "./shelves";

export const UNIT = ["tool", "tools"];

/** `onPick(id)`: the visitor wants to see all of a shelf. */
export const Overview = memo(function Overview({ onPick }) {
  const pick = (e, id) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab, as with any link
    e.preventDefault();
    onPick(id);
  };
  return (
    <Arrive>
      <div className="tl-cabinet">
        {SHELVES.map((s) => {
          const Icon = SHELF_ICONS[s.id];
          return (
            <section key={s.id} className="tl-front" aria-label={s.label} style={{ "--hue": s.hue }}>
              <span aria-hidden className="tl-front-icon"><Icon size={26} strokeWidth={1.6} /></span>
              <h2 className="text-panel">{s.label}</h2>
              <p className="tl-front-about">{s.about}</p>
              <ul>
                {s.first.map((t) => {
                  const Small = iconOf(t);
                  return <li key={t.slug}><Link to={t.path}><Small size={18} strokeWidth={1.75} aria-hidden /><span>{t.short ?? t.name}</span></Link></li>;
                })}
              </ul>
              <a href={`#${s.id}`} className="tl-front-all" onClick={(e) => pick(e, s.id)}><span>All {s.tools.length} {s.all}</span><ArrowRight size={18} aria-hidden /></a>
            </section>
          );
        })}
      </div>
    </Arrive>
  );
});

export const Shelf = memo(function Shelf({ shelf, stars }) {
  return (
    <section id={shelf.id} className="tl-shelf" style={{ "--hue": shelf.hue }}>
      <CategoryHead title={shelf.label} count={shelf.tools.length} unit={UNIT} hue={shelf.hue} about={shelf.about} />
      {shelf.groups.map(({ name, tools }) => (
        <div key={name} className="tl-group">
          <h3 className="tl-group-name">{name}<span aria-hidden>{tools.length}</span></h3>
          <Arrive><ul className="tl-grid">{tools.map((t) => <ToolCard key={t.slug} tool={t} starred={stars.includes(t.slug)} />)}</ul></Arrive>
        </div>
      ))}
    </section>
  );
});
