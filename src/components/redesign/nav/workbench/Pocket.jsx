// The Workbench on phones and tablets: a sheet with the same tools, drawers and
// search. What you reach for most is along the bottom edge, next to the thumb.
import { useLayoutEffect, useRef, useState } from "react";
import { BulbFilled, BulbOutlined, CloseCircleFilled, CloseOutlined, SearchOutlined } from "@ant-design/icons";
import { Button } from "../../../ui";
import CategoryRail from "../../ui/CategoryRail";
import { SupportEntry } from "../../../Kofi";
import { routeAt } from "../../../../data/routes";
import { THINGS } from "../../../../data/things";
import { DRAWERS, PICKS, SHELVES } from "../../../../data/workbench";
import LightsOut from "../../../effects/flashlight/LightsOut";
import PlayerChip from "../../../player/Chip";
import { DrawerInside, Results } from "./covers";
import { DrawerFront, Shelf, Tool, VaultLine, useIsHere } from "./parts";
import { Crop } from "./pictures";
import { useBench, walk } from "./useBench";
import { play } from "../../motion/play";

const isAI = (shelf) => shelf.items[0].cat === "ai";
const PARTS = [
  { key: "start", label: "Start" },
  { key: "ai", label: "AI" },
  { key: "tools", label: "Labs" },
  { key: "drawers", label: "Games & more" },
];

export default function Pocket({ onClose, pages, theme, toggleTheme }) {
  const field = useRef(null);
  const scroller = useRef(null);
  const isHere = useIsHere();
  const { query, type, results, pulled, pull, back, open } = useBench({ onClose, field });
  const [part, setPart] = useState("start");
  const covered = !!(results || pulled);

  // One part at a time, from its start.
  const show = (id) => { back(); setPart(id); };
  const was = useRef(part);
  useLayoutEffect(() => {
    if (was.current === part) return;
    was.current = part;
    scroller.current.scrollTop = 0;
    play(scroller.current.firstElementChild, [{ opacity: 0, translate: "0 12px" }, { opacity: 1, translate: "0 0" }], { duration: 300 });
  }, [part]);

  const shelves = (list) => list.map((s) => <Shelf key={s.id} shelf={s} isHere={isHere} onClose={onClose} />);
  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className="wb-pocket" onKeyDown={(e) => walk(e, field)}>
      <label className="wb-search">
        <SearchOutlined aria-hidden className="text-[18px] text-ink-2" />
        <input
          ref={field} data-wb-item value={query} type="text" autoComplete="off" spellCheck={false} enterKeyHint="go"
          aria-label="Search the Workbench"
          placeholder={`Search ${THINGS.length} things`}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && results?.[0]) open(results[0]); }}
        />
        {query && <Button variant="subtle" aria-label="Clear the search" icon={<CloseCircleFilled />} onClick={() => { type(""); field.current?.focus(); }} className="!h-11 !w-11 !rounded-full !text-ink-3" />}
      </label>

      <div className="relative min-h-0 flex-1">
        <div ref={scroller} className="wb-scroll" inert={covered ? "" : undefined} data-covered={covered || undefined}>
          {part === "start" && <section data-part="start" aria-label="Pages">
            <ul className="wb-pages">
              {pages.map((p) => { const r = routeAt(p.to); return <li key={p.to}><Tool entry={{ ...r, title: p.label }} here={isHere(r)} onClose={onClose} /></li>; })}
              <SupportEntry />
            </ul>
            <p id="wbp-picks" className="wb-label mt-4" style={{ "--h": "var(--accent)" }}>Good places to start</p>
            <ul aria-labelledby="wbp-picks" className="wb-pocket-picks">
              {PICKS.map((r) => (
                <li key={r.path}>
                  <Tool entry={r} here={isHere(r)} onClose={onClose} className="wb-tile"><Crop entry={r} className="wb-tile-pic" /></Tool>
                </li>
              ))}
            </ul>
          </section>}
          {part === "ai" && <section data-part="ai" aria-label="AI tools" className="wb-pocket-part">{shelves(SHELVES.filter(isAI))}</section>}
          {part === "tools" && <section data-part="tools" aria-label="More tools" className="wb-pocket-part">{shelves(SHELVES.filter((s) => !isAI(s)))}</section>}
          {part === "drawers" && <section data-part="drawers" aria-label="Games, demos and more" className="wb-pocket-fronts">
            {DRAWERS.map((d) => <DrawerFront key={d.id} drawer={d} open={false} here={isHere(d.page)} onPull={() => pull(d.id)} onClose={onClose} />)}
          </section>}
          <PlayerChip link onClick={onClose} className="mt-6 w-full" />
          <VaultLine isHere={isHere} onClose={onClose} className="mt-3" />
          <div className="mt-4 flex items-center gap-2 pb-2">
            <Button variant="primary" href="/resume.pdf" target="_blank" rel="noreferrer" className="!min-h-[48px] !flex-1 !rounded-full !text-[15px] !font-semibold">Resume</Button>
            <LightsOut onUse={onClose} className="!min-h-[48px] !flex-1 !rounded-full !text-[15px] !font-semibold" />
            <Button aria-label="Toggle theme" icon={theme === "light" ? <BulbFilled /> : <BulbOutlined />} onClick={toggleTheme} className="!min-h-[48px] !w-12 !rounded-full" />
          </div>
        </div>
        {results && <Results query={query} results={results} isHere={isHere} onClose={onClose} />}
        {!results && pulled && <DrawerInside key={pulled.id} drawer={pulled} isHere={isHere} onClose={onClose} onBack={back} />}
      </div>

      <div className="wb-thumb">
        <CategoryRail small label="Parts of the menu" options={PARTS} value={covered ? null : part} onChange={show} />
        <Button variant="subtle" onClick={onClose} aria-label="Close the menu" icon={<CloseOutlined />} className="!ml-auto !min-h-[48px] !w-12 !rounded-full" />
      </div>
    </div>
  );
}
