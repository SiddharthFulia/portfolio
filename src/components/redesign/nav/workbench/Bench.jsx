// The wide Workbench (lg and up). Left: every tool by name, on shelves that
// always fill the row. Right: a large picture of whatever you point at. Below:
// five drawers with the games, demos, topics and modules. Typing searches it all.
import { useEffect, useRef, useState } from "react";
import { SearchOutlined } from "@ant-design/icons";
import { COLLECTION_ITEMS } from "../../../../data/collections";
import { toolRoutes } from "../../../../data/routes";
import { DRAWERS, PICKS, SHELVES } from "../../../../data/workbench";
import { DrawerInside, Results } from "./covers";
import { DrawerFront, Shelf, Tool, VaultLine, useIsHere } from "./parts";
import { Crop, Stage } from "./pictures";
import { useBench, walk } from "./useBench";

const TOTAL = toolRoutes.length + COLLECTION_ITEMS.length;
const deal = () => { const all = [...toolRoutes, ...COLLECTION_ITEMS]; return all[Math.floor(Math.random() * all.length)]; };

/** The entry on show, and the side it should come in from. */
function usePointed(first) {
  const [shown, setShown] = useState({ entry: first, from: "down" });
  const last = useRef(null);
  const wait = useRef(0);
  useEffect(() => () => clearTimeout(wait.current), []);
  const point = (entry, el, now = false) => {
    clearTimeout(wait.current);
    let from = "down";
    if (el) {
      const r = el.getBoundingClientRect();
      const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
      const [dx, dy] = last.current ? [x - last.current[0], y - last.current[1]] : [0, 1];
      from = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
      last.current = [x, y];
    }
    // A pointer on its way elsewhere crosses many tools: only follow it where it rests.
    wait.current = setTimeout(() => setShown((s) => (s.entry === entry ? s : { entry, from })), now ? 0 : 70);
  };
  return [shown, point];
}

export default function Bench({ onClose }) {
  const field = useRef(null);
  const glide = useRef(null);
  const isHere = useIsHere();
  const { query, type, results, pulled, pull, back, open } = useBench({ onClose, field });
  const [shown, point] = usePointed(PICKS[0]);
  const lucky = useRef(null);
  const covered = !!(results || pulled);

  // Type straight away. Not on touch screens, where it would raise the keyboard.
  useEffect(() => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) field.current?.focus({ preventScroll: true });
  }, []);

  const best = results?.[0];
  useEffect(() => { if (best) point(best, null, true); }, [best]); // eslint-disable-line react-hooks/exhaustive-deps

  // One highlight glides from tool to tool, rather than each lighting up alone.
  const onShelf = (entry, el, now) => {
    const g = glide.current;
    if (g) {
      if (!g.dataset.on) { g.style.transition = "none"; requestAnimationFrame(() => { g.style.transition = ""; }); }
      g.dataset.on = "true";
      g.style.setProperty("--h", getComputedStyle(el).getPropertyValue("--h"));
      g.style.width = `${el.offsetWidth}px`;
      g.style.height = `${el.offsetHeight}px`;
      g.style.transform = `translate3d(${el.offsetLeft}px, ${el.offsetTop}px, 0)`;
    }
    point(entry, el, now);
  };
  const offShelf = () => { delete glide.current?.dataset.on; };
  const dealOne = (el, now) => { lucky.current = deal(); onShelf(lucky.current, el, now); };

  const { entry } = shown;
  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className="wb-bench" onKeyDown={(e) => walk(e, field)}>
      <div className="wb-top">
        <label className="wb-search">
          <SearchOutlined aria-hidden className="text-[18px] text-ink-2" />
          <input
            ref={field} data-wb-item value={query} type="text" autoComplete="off" spellCheck={false} enterKeyHint="go"
            aria-label="Search the Workbench"
            placeholder={`Search ${TOTAL} tools, games and demos`}
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && best) open(best.path); }}
          />
          {best && <kbd className="wb-enter">Enter opens {best.title}</kbd>}
        </label>
        <VaultLine isHere={isHere} onPoint={point} onClose={onClose} />
      </div>

      <div className="wb-left">
        <div className="wb-shelves" inert={covered ? "" : undefined} data-covered={covered || undefined} onPointerLeave={offShelf} onBlur={offShelf}>
          <span ref={glide} aria-hidden className="wb-glide" />
          {SHELVES.map((s) => <Shelf key={s.id} shelf={s} isHere={isHere} onPoint={onShelf} onClose={onClose} />)}
          <section aria-label="Surprise me" className="wb-shelf" style={{ "--n": 1, "--h": "var(--rose)" }}>
            <p className="wb-label">Can’t decide?</p>
            <button
              type="button" data-wb-item className="wb-tool w-full text-left"
              onPointerEnter={(e) => e.pointerType === "mouse" && dealOne(e.currentTarget)}
              onFocus={(e) => { if (!e.currentTarget.matches(":hover")) dealOne(e.currentTarget, true); }}
              onClick={() => open((lucky.current ?? deal()).path)}
            >
              <span className="wb-name">Surprise me</span>
              <span className="wb-what">Opens one at random</span>
            </button>
          </section>
        </div>
        {results && <Results query={query} results={results} isHere={isHere} onPoint={point} onClose={onClose} />}
        {!results && pulled && <DrawerInside key={pulled.id} drawer={pulled} isHere={isHere} onPoint={point} onClose={onClose} onBack={back} />}
      </div>

      <aside aria-label="Preview" className="wb-side" style={{ "--h": entry.kind ? pulled?.hue : undefined }}>
        <button type="button" tabIndex={-1} aria-hidden className="wb-stage-hit" onClick={() => open(entry.path)}>
          <Stage entry={entry} from={shown.from} />
        </button>
        <div key={entry.path} aria-hidden className="wb-caption">
          <p className="wb-caption-name">{entry.title}</p>
          <p className="wb-caption-text">{entry.blurb}</p>
        </div>
        <div className="wb-picks">
          <p id="wb-picks" className="wb-label" style={{ "--h": "var(--accent)" }}>Good places to start</p>
          <ul aria-labelledby="wb-picks">
            {PICKS.map((r) => (
              <li key={r.path}>
                <Tool entry={r} here={isHere(r)} onPoint={point} onClose={onClose} what="" className="wb-tile">
                  <Crop entry={r} className="wb-tile-pic" />
                </Tool>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="wb-fronts">
        {DRAWERS.map((d) => (
          <DrawerFront key={d.id} drawer={d} open={pulled?.id === d.id} here={isHere(d.page)} onPull={() => pull(d.id)} onPoint={point} onClose={onClose} />
        ))}
      </div>
    </div>
  );
}
