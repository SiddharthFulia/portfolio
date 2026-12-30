// The Workbench on phones and tablets: a sheet with the same tools, drawers and
// search. What you reach for most is along the bottom edge, next to the thumb.
import { useRef, useState } from "react";
import { BulbFilled, BulbOutlined, CloseCircleFilled, CloseOutlined, SearchOutlined } from "@ant-design/icons";
import { Button } from "../../../ui";
import CategoryRail from "../../ui/CategoryRail";
import { SupportEntry } from "../../../Kofi";
import { COLLECTION_ITEMS } from "../../../../data/collections";
import { routeAt, toolRoutes } from "../../../../data/routes";
import { DRAWERS, PICKS, SHELVES } from "../../../../data/workbench";
import LightsOut from "../../../effects/flashlight/LightsOut";
import { DrawerInside, Results } from "./covers";
import { DrawerFront, Shelf, Tool, VaultLine, useIsHere } from "./parts";
import { Crop } from "./pictures";
import { useBench, walk } from "./useBench";

const TOTAL = toolRoutes.length + COLLECTION_ITEMS.length;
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

  // The button of the part you are reading is lit.
  const onScroll = () => {
    const root = scroller.current;
    const line = root.scrollTop + root.clientHeight * 0.35;
    const read = [...root.querySelectorAll("[data-part]")].filter((el) => el.offsetTop <= line).at(-1);
    setPart(root.scrollTop < 40 || !read ? "start" : read.dataset.part);
  };

  const jump = (id) => {
    back();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = scroller.current;
    const el = root.querySelector(`[data-part="${id}"]`);
    root.scrollTo({ top: el.offsetTop - 8, behavior: calm ? "auto" : "smooth" });
  };

  const shelves = (list) => list.map((s) => <Shelf key={s.id} shelf={s} isHere={isHere} onClose={onClose} />);
  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className="wb-pocket" onKeyDown={(e) => walk(e, field)}>
      <label className="wb-search">
        <SearchOutlined aria-hidden className="text-[18px] text-ink-2" />
        <input
          ref={field} data-wb-item value={query} type="text" autoComplete="off" spellCheck={false} enterKeyHint="go"
          aria-label="Search the Workbench"
          placeholder={`Search ${TOTAL} things`}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && results?.[0]) open(results[0]); }}
        />
        {query && <Button variant="subtle" aria-label="Clear the search" icon={<CloseCircleFilled />} onClick={() => { type(""); field.current?.focus(); }} className="!h-11 !w-11 !rounded-full !text-ink-3" />}
      </label>

      <div className="relative min-h-0 flex-1">
        <div ref={scroller} onScroll={onScroll} className="wb-scroll" inert={covered ? "" : undefined} data-covered={covered || undefined}>
          <section data-part="start" aria-label="Pages">
            <ul className="wb-pages">
              {pages.map((p) => { const r = routeAt(p.to); return <li key={p.to}><Tool entry={{ ...r, title: p.label }} here={isHere(r)} onClose={onClose} /></li>; })}
              <li><SupportEntry /></li>
            </ul>
            <p id="wbp-picks" className="wb-label mt-4" style={{ "--h": "var(--accent)" }}>Good places to start</p>
            <ul aria-labelledby="wbp-picks" className="wb-pocket-picks">
              {PICKS.map((r) => (
                <li key={r.path}>
                  <Tool entry={r} here={isHere(r)} onClose={onClose} className="wb-tile"><Crop entry={r} className="wb-tile-pic" /></Tool>
                </li>
              ))}
            </ul>
          </section>
          <section data-part="ai" aria-label="AI tools" className="wb-pocket-part">{shelves(SHELVES.filter(isAI))}</section>
          <section data-part="tools" aria-label="More tools" className="wb-pocket-part">{shelves(SHELVES.filter((s) => !isAI(s)))}</section>
          <section data-part="drawers" aria-label="Games, demos and more" className="wb-pocket-fronts">
            {DRAWERS.map((d) => <DrawerFront key={d.id} drawer={d} open={false} here={isHere(d.page)} onPull={() => pull(d.id)} onClose={onClose} />)}
          </section>
          <VaultLine isHere={isHere} onClose={onClose} className="mt-6" />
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
        <CategoryRail small label="Parts of the menu" options={PARTS} value={covered ? null : part} onChange={jump} />
        <Button variant="subtle" onClick={onClose} aria-label="Close the menu" icon={<CloseOutlined />} className="!ml-auto !min-h-[48px] !w-12 !rounded-full" />
      </div>
    </div>
  );
}
