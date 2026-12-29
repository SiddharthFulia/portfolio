// One tool in a list: its picture, its name and a sentence. The star keeps it on the board.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Star } from "lucide-react";
import { categoryAt } from "./categories";
import { iconOf } from "./icons";
import { favourites, onWorkChange, toggleFavourite } from "./work/device";

export function useFavourites() {
  const [list, setList] = useState(favourites);
  useEffect(() => onWorkChange(() => setList((was) => { const now = favourites(); return now.join() === was.join() ? was : now; })), []);
  return list;
}

export function StarButton({ tool, on, className = "" }) {
  return (
    <button type="button" className={`tl-star ${className}`} aria-pressed={on} aria-label={`Keep ${tool.name} on my board`} title={on ? "On your board" : "Keep it on your board"} onClick={() => toggleFavourite(tool.slug)}>
      <Star size={17} aria-hidden />
    </button>
  );
}

export function ToolIcon({ tool, size = 20, className = "" }) {
  const Icon = iconOf(tool);
  return <span aria-hidden className={`tl-icon ${className}`} style={{ "--hue": categoryAt(tool.cat).hue }}><Icon size={size} strokeWidth={1.75} /></span>;
}

export default function ToolCard({ tool, why, starred, onOpen }) {
  return (
    <li className="tl-card">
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
}
