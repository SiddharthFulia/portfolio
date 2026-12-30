// One tool in a list: its picture, its name and a sentence. The star keeps it on the board.
import { memo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Star } from "lucide-react";
import { Button } from "../components/ui";
import { categoryAt } from "./categories";
import { iconOf } from "./icons";
import { favourites, onWorkChange, toggleFavourite } from "./work/device";

export function useFavourites() {
  const [list, setList] = useState(favourites);
  useEffect(() => onWorkChange(() => setList((was) => { const now = favourites(); return now.join() === was.join() ? was : now; })), []);
  return list;
}

const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 30));
const noIdle = window.cancelIdleCallback ?? clearTimeout;
const MANY = 36;

/** A list of cards of any length: a screen full at once, the others whenever the browser has nothing else to do. */
export function Cards({ tools, stars, onOpen, className = "" }) {
  const [room, setRoom] = useState(MANY);
  const full = room >= tools.length;
  useEffect(() => {
    if (full) return undefined;
    const id = idle(() => setRoom((n) => n + MANY), { timeout: 100 });
    return () => noIdle(id);
  }, [room, full]);
  return <ul className={`tl-grid ${className}`}>{tools.slice(0, room).map((t) => <ToolCard key={t.slug} tool={t} starred={stars.includes(t.slug)} onOpen={onOpen} />)}</ul>;
}

export function StarButton({ tool, on, className = "" }) {
  return (
    <Button variant="bare" className={`tl-star ${className}`} aria-pressed={on} aria-label={`Keep ${tool.name} on my board`} title={on ? "On your board" : "Keep it on your board"} onClick={() => toggleFavourite(tool.slug)}>
      <Star size={17} aria-hidden />
    </Button>
  );
}

export function ToolIcon({ tool, size = 20, className = "" }) {
  const Icon = iconOf(tool);
  return <span aria-hidden className={`tl-icon ${className}`} style={{ "--hue": categoryAt(tool.cat).hue }}><Icon size={size} strokeWidth={1.75} /></span>;
}

const ToolCard = memo(function ToolCard({ tool, why, starred, onOpen }) {
  return (
    <li className="tl-card" style={{ "--hue": categoryAt(tool.cat).hue }}>
      <Link to={tool.path} onClick={onOpen}>
        <ToolIcon tool={tool} />
        <span className="min-w-0">
          <span className="tl-card-name">{tool.name}{tool.to && <ArrowUpRight size={14} aria-label="another part of this site" />}</span>
          <span className="tl-card-about">{why ?? tool.about}</span>
        </span>
      </Link>
      <StarButton tool={tool} on={starred} />
    </li>
  );
});

export default ToolCard;
