// What slides over the shelves: an open drawer, or the answers to a search.
import { Link } from "react-router-dom";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { Button } from "../../../ui";
import { COLLECTIONS, countOf } from "../../../../data/collections";
import { hueFor } from "../../../../data/workbench";
import { Crop } from "./pictures";
import { Tool } from "./parts";

const hueOfItem = (r) => (r.kind && r.kind !== "Page" ? undefined : hueFor(r));

/** An entry as a picture with its name under it. */
function Tile({ entry, here, onPoint, onClose }) {
  return (
    <Tool entry={entry} here={here} onPoint={onPoint} onClose={onClose} what="" className="wb-tile">
      <Crop entry={entry} className="wb-tile-pic" />
    </Tool>
  );
}

export function DrawerInside({ drawer, isHere, onPoint, onClose, onBack }) {
  const groups = COLLECTIONS[drawer.id];
  const pictures = groups[0].items[0].card;
  return (
    <div className="wb-cover wb-cover-up" style={{ "--h": drawer.hue }} data-lenis-prevent>
      <div className="wb-cover-head">
        <Button variant="subtle" aria-label="Back to all tools" icon={<ArrowLeftOutlined />} onClick={onBack} className="!h-11 !min-h-[44px] !w-11 !min-w-[44px] shrink-0 !rounded-full" />
        <p className="mr-auto text-[22px] font-bold leading-none tracking-tight text-ink-1">
          {drawer.page.title} <span className="ml-1.5 font-normal tabular-nums text-ink-2">{countOf(drawer.id)} {drawer.noun}</span>
        </p>
        <Link to={drawer.page.path} data-wb-item onClick={onClose} className="wb-open">Open <span className="wb-open-name">{drawer.page.title}</span></Link>
      </div>
      {pictures ? (
        <ul className={`wb-tiles ${groups.length > 4 ? "wb-tiles-small" : ""}`}>
          {groups.flatMap((g) => g.items).map((r) => <li key={r.path}><Tile entry={r} here={isHere(r)} onPoint={onPoint} onClose={onClose} /></li>)}
        </ul>
      ) : groups.map((g) => (
        <section key={g.label} aria-label={g.label} className="wb-group">
          <p className="wb-group-label">{g.label}</p>
          <ul data-wide={drawer.id === "algorithms" || undefined}>
            {g.items.map((r) => <li key={r.path}><Tool entry={r} here={isHere(r)} onPoint={onPoint} onClose={onClose} className="wb-tool-small" /></li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function Results({ query, results, isHere, onPoint, onClose }) {
  return (
    <div className="wb-cover" data-lenis-prevent>
      <p role="status" className="wb-label !mb-1" style={{ "--h": "var(--accent)" }}>{results.length === 0 ? "Nothing found" : results.length === 1 ? "1 match" : `${results.length} matches`}</p>
      {results.length === 0 ? (
        <p className="max-w-[44ch] px-2.5 pt-3 text-[16px] text-ink-2">Nothing here is called “{query.trim()}”. Try what it does instead: video, music, chess, maps, camera.</p>
      ) : (
        <ul className="wb-hits">
          {results.map((r, i) => (
            <li key={`${r.path}-${r.title}`}>
              <Tool entry={r} hue={hueOfItem(r)} here={isHere(r)} what={r.kind && r.kind !== "Page" ? r.kind : r.what} onPoint={onPoint} onClose={onClose} className={i === 0 ? "wb-hit wb-first" : "wb-hit"}>
                <Crop entry={r} className="wb-hit-pic" />
              </Tool>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
