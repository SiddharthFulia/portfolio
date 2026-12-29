// The board at the top of /tools: what you starred hangs on it, and until then
// the ones people use most. Every tool leaves its painted outline behind when it
// swings, as on a workshop wall.
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Arrive } from "../components/redesign/motion";
import { categoryAt } from "./categories";
import { iconOf } from "./icons";
import { TOOLS, toolAt } from "./registry";

const PLACES = 12;

export default function Board({ stars, lit }) {
  const mine = useMemo(() => stars.map(toolAt).filter(Boolean), [stars]);
  const hung = useMemo(() => [...mine, ...TOOLS.filter((t) => t.star && !t.to && !mine.includes(t))].slice(0, PLACES), [mine]);
  return (
    <section aria-label={mine.length ? "Your board" : "Good ones to start with"} className="tl-board">
      <Arrive watch={hung}>
        <ul>
          {hung.map((t, i) => {
            const Icon = iconOf(t);
            return (
              <li key={t.slug} style={{ "--hue": categoryAt(t.cat).hue, "--i": i }} data-lit={lit?.includes(t.slug) || undefined}>
                <Link to={t.path}>
                  <span aria-hidden className="tl-hook"><Icon className="tl-shadow" strokeWidth={5} /><i /><Icon className="tl-hung" strokeWidth={1.75} /></span>
                  <span className="tl-hook-name">{t.short ?? t.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Arrive>
      <p className="tl-hint">{mine.length ? `${mine.length === 1 ? "One of these is" : `${Math.min(mine.length, PLACES)} of these are`} yours. Star a tool to hang it here.` : "Star a tool and it hangs here."}</p>
    </section>
  );
}
