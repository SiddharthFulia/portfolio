// /tools and /tools/<slug>: every small tool of the site.
//
// The hub has one field. While you type it searches; Enter (or the button) asks
// the helper, which reads the whole sentence and names the tools that fit. A
// file dropped anywhere shows what can be done with it. Below it is the switch:
// "All" shows a little of every shelf, a shelf shows all it has, sorted under
// headings (shelves.js). Everything comes from src/tools/registry.js.
//
// /tools was the address of /osint for a while: links with its queries go there.
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useNavigationType, useParams } from "react-router-dom";
import { ArrowRight, LayoutGrid, Search, X } from "lucide-react";
import { Arrive } from "../components/redesign/motion";
import SplitHeading from "../components/redesign/motion/SplitHeading";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import ShelfRail from "../components/redesign/ui/ShelfRail";
import { Bone, Button } from "../components/ui";
import NotFound from "./NotFound";
import { COUNTS } from "../data/counts";
import useMedia from "../hooks/useMedia";
import Board from "../tools/Board";
import { handOver } from "../tools/handoff";
import { SHELF_ICONS } from "../tools/icons";
import { findTools, toolAt, toolsForFile } from "../tools/registry";
import { Overview, Shelf, UNIT } from "../tools/ShelfView";
import { SHELVES } from "../tools/shelves";
import ToolCard, { Cards, useFavourites } from "../tools/ToolCard";
import ToolPage from "../tools/ToolPage";
import { toolbox } from "../tools/work/online";
import { stopAfter } from "../lib/stopAfter";
import WishPill from "../tools/wish/Pill";
import WishWindow from "../tools/wish/Window";
import { AskFor, AskLink, Coffee, NotIt, WayIn } from "../tools/wish/parts";
import { useWish } from "../tools/wish/useWish";
import YourWork from "../tools/YourWork";
import "../styles/picked.css";
import "../tools/tools.css";

const EXAMPLES = ["sign a PDF", "turn a video into a GIF", "make a photo smaller than 1 MB", "split the bill between friends"]; // short ones first: a small screen has room for one line

/** What the helper answers to a sentence; without it our own search does. */
function useHelper() {
  const [answer, setAnswer] = useState(null); // { question, state, say, picks }
  const asking = useRef(null);
  const ask = useCallback(async (question) => {
    asking.current?.abort();
    const ctl = new AbortController();
    asking.current = ctl;
    setAnswer({ question, state: "asking", picks: [] });
    const own = findTools(question).slice(0, 5).map((tool) => ({ tool }));
    try {
      const { picks, say } = await toolbox("/help", { method: "POST", body: { question }, signal: stopAfter(14_000, ctl.signal) });
      const known = picks.map((p) => ({ tool: toolAt(p.slug), why: p.why })).filter((p) => p.tool);
      setAnswer({ question, state: "done", say, picks: known.length ? known : own, none: !known.length });
    } catch (e) {
      if (ctl.signal.aborted) return;
      setAnswer({ question, state: "done", picks: own, say: e.code === "HELP_USED" ? "That was your last question for today. These fit your words:" : own.length ? "The helper does not answer right now. These fit your words:" : "The helper does not answer right now, and no tool fits these words. Try others.", none: !own.length });
    }
  }, []);
  const clear = useCallback(() => { asking.current?.abort(); setAnswer(null); }, []);
  return { answer, ask, clear };
}

function Answer({ answer, stars, onAsk }) {
  const { question, state, say, picks, none } = answer;
  return (
    <section aria-live="polite" aria-busy={state === "asking"} className="tl-helper">
      <p className="tl-helper-say">{state === "asking" ? "Reading your question and looking through the tools…" : say || "These should do it:"}</p>
      {state === "asking" ? <div className="mo-sweep space-y-3 pt-3"><Bone className="h-16 w-full !rounded-2xl" /><Bone className="h-16 w-full !rounded-2xl" /></div>
        : <Arrive><ul className="tl-picks">{picks.map(({ tool, why }) => <ToolCard key={tool.slug} tool={tool} why={why} starred={stars.includes(tool.slug)} />)}</ul></Arrive>}
      {none && <div className="mt-4"><AskFor onAsk={() => onAsk(question)} /></div>}
    </section>
  );
}

/** The whole page takes a file. */
function useDrop(take) {
  const [over, setOver] = useState(false);
  const run = useRef(take);
  run.current = take;
  useEffect(() => {
    let depth = 0;
    const has = (e) => e.dataTransfer?.types?.includes("Files");
    const on = {
      dragenter: (e) => { if (has(e)) { depth += 1; setOver(true); } },
      dragleave: (e) => { if (has(e) && --depth <= 0) { depth = 0; setOver(false); } },
      dragover: (e) => { if (has(e)) e.preventDefault(); },
      drop: (e) => { if (has(e)) { e.preventDefault(); depth = 0; setOver(false); run.current([...e.dataTransfer.files]); } },
      paste: (e) => { if (e.clipboardData?.files?.length) run.current([...e.clipboardData.files]); },
    };
    Object.entries(on).forEach(([k, f]) => window.addEventListener(k, f));
    return () => Object.entries(on).forEach(([k, f]) => window.removeEventListener(k, f));
  }, []);
  return over;
}

const ALL = "all";
const KINDS = [
  { key: ALL, label: "All", count: COUNTS.tools, hue: "rgb(var(--ink-1-c))", icon: <LayoutGrid /> },
  ...SHELVES.map(({ id, label, short, tools, hue }) => { const Icon = SHELF_ICONS[id]; return { key: id, label, short, count: tools.length, hue, icon: <Icon /> }; }),
];
const shelfAt = (id) => SHELVES.find((s) => s.id === id);

/** The chosen shelf. The address names it (/tools#pdf), so a link, Back and a reload bring it. */
function useShelf() {
  const { hash, key, state } = useLocation();
  const kind = useNavigationType();
  const [shelf, setShelf] = useState(() => shelfAt(hash.slice(1))?.id ?? state?.shelf ?? ALL);
  useEffect(() => {
    if (kind === "REPLACE") return; // that is the page tidying its own address
    const id = hash.slice(1);
    if (shelfAt(id)) setShelf(id); else if (!id) setShelf(state?.shelf ?? ALL);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [shelf, setShelf];
}

function Hub() {
  const { search, state } = useLocation();
  const go = useNavigate();
  const wish = useWish();
  const [query, setQuery] = useState(() => new URLSearchParams(search).get("find") ?? state?.find ?? "");
  const [shelf, setShelf] = useShelf();
  const shown = useDeferredValue(shelf); // the switch answers at once, the cards when they are built
  const [files, setFiles] = useState(null);
  const stars = useFavourites();
  const field = useRef(null);
  const { answer, ask, clear } = useHelper();
  const asked = useDeferredValue(query); // the letters come first, the answers when there is time
  const found = useMemo(() => (asked.trim() ? findTools(asked) : null), [asked]);
  const forFile = useMemo(() => (files ? toolsForFile(files[0]) : null), [files]);
  const wide = useMedia("(min-width: 1024px)");
  const open = useCallback(() => handOver(files), [files]);
  const over = useDrop((list) => { if (wish.open) return; setFiles(list); setQuery(""); clear(); window.scrollTo({ top: 0, behavior: "smooth" }); });

  // The address keeps the shelf and a short search, so it can be sent to somebody. A
  // sentence may be private: it stays in this tab, for Back and a reload.
  const wrote = useRef({ query, shelf });
  useEffect(() => {
    if (wish.open) return undefined; // the address is the window's
    if (wrote.current.query === query && wrote.current.shelf === shelf) return undefined;
    const words = query.trim();
    const id = setTimeout(() => {
      wrote.current = { query, shelf };
      go({ search: words && words.split(/\s+/).length < 5 ? `?${new URLSearchParams({ find: words })}` : "", hash: words || shelf === ALL ? "" : shelf },
        { replace: true, preventScrollReset: true, state: words ? { find: words, shelf } : null });
    }, wrote.current.query === query ? 0 : 400);
    return () => clearTimeout(id);
  }, [query, shelf, go, wish.open]);
  const picked = useRef(null); // chosen by the visitor, not by a link or Back: only then may the page move
  const choose = useCallback((id) => { picked.current = id; setShelf(id); }, [setShelf]);
  // From a card of the overview: it is gone after that, so the keyboard goes on at the shelf.
  const panel = useRef(null);
  const pick = useCallback((id) => { choose(id); panel.current.focus({ preventScroll: true }); }, [choose]);

  const type = (v) => { setQuery(v); setFiles(null); if (answer) clear(); };
  const submit = (e) => { e.preventDefault(); if (query.trim().length > 2) ask(query.trim()); };
  const reset = () => { type(""); field.current?.focus(); };
  const list = forFile ?? found;

  return (
    <div className="tl-hub page-top relative isolate pb-24">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--cat-tool)", "var(--cat-eng)"]} />
      <div className="tl-page">
        <header className="tl-hero" data-busy={!!(list || answer) || undefined}>
          <div data-wish-way className="min-w-0">
            <SplitHeading as="h1" className="text-h1" text="Tools for the *job at hand*" />
            <p className="mt-4 max-w-[46ch] text-pretty text-body text-ink-2">{COUNTS.tools} of them<span className="max-sm:hidden">, for PDFs, pictures, video, text and code</span>. Nearly all work inside your browser, so your files stay on your device.</p>
            <form role="search" onSubmit={submit} className="tl-find">
              <Search size={20} aria-hidden />
              <input ref={field} value={query} onChange={(e) => type(e.target.value)} placeholder="What do you need to do?" aria-label="What do you need to do?" enterKeyHint="search" maxLength={300} autoComplete="off" />
              {query && <Button variant="bare" onClick={reset} aria-label="Clear" className="tl-find-clear"><X size={18} aria-hidden /></Button>}
              <Button variant="primary" htmlType="submit" disabled={query.trim().length < 3} icon={<ArrowRight size={18} aria-hidden className="tl-find-arrow" />} iconPosition="end">Ask</Button>
            </form>
            {list || answer
              ? <p className="tl-hint mt-3 sm:px-1">{answer ? "\u00a0" : files ? `${files.length > 1 ? `${files.length} files, the first is ` : ""}${files[0].name}` : `${found.length} ${found.length === 1 ? "tool fits" : "tools fit"}. Press Ask and an AI reads your sentence, so leave private things out.`}</p>
              : <p className="tl-examples"><span>Try</span>{EXAMPLES.map((x) => <Button variant="bare" key={x} onClick={() => { type(x); ask(x); }}>{x}</Button>)}<WayIn onAsk={wish.ask} /></p>}
          </div>
          {wide && !list && !answer && <Board stars={stars} />}
        </header>

        {answer && <Answer answer={answer} stars={stars} onAsk={wish.ask} />}
        {list && (
          <section className="mt-10" aria-label="Tools that fit">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-panel">{files ? `What to do with ${files.length > 1 ? "these files" : files[0].name}` : answer ? "Everything with these words" : "Tools that fit"}</h2>
              <Button variant="ghost" onClick={reset} icon={<X size={16} aria-hidden />}>{files ? "Never mind" : "Show all tools"}</Button>
            </div>
            {list.length ? <><Arrive watch={list}><Cards className="mt-5" tools={list} stars={stars} onOpen={files ? open : undefined} /></Arrive><NotIt onAsk={() => wish.ask(query.trim())} /></>
              : <><p className="mt-5 text-ink-2">No tool has these words. Press Ask and describe it in a sentence{answer ? "." : ", or tell me what is missing."}</p>{!answer && <div className="mt-4"><AskFor onAsk={() => wish.ask(query.trim())} /></div>}</>}
          </section>
        )}

        {/* only hidden during a search, so it is there at once afterwards */}
        <div className="tl-kinds" hidden={!!(list || answer)}>
          <ShelfRail label="Kinds of tools" unit={UNIT} options={KINDS} value={shelf} shown={shown} onChange={choose} picked={picked} panelId="tools-panel" />
          <div ref={panel} id="tools-panel" role="tabpanel" tabIndex={-1} aria-label={shelfAt(shown)?.label ?? "A little of every shelf"} className="tl-kind">
            {shown === ALL ? <>{!wide && <Board stars={stars} />}<YourWork early /><Overview onPick={pick} /><YourWork /></> : <Shelf key={shown} shelf={shelfAt(shown)} stars={stars} />}
          </div>
        </div>
        <div data-wish-way className="tl-foot"><Coffee /><AskLink onAsk={wish.ask}>Missing a tool? Ask for it</AskLink></div>
      </div>
      <WishPill open={wish.open} list={list} onAsk={wish.ask} />
      <WishWindow open={wish.open} onClose={wish.close} />
      {over && !wish.open && <div className="tl-over" aria-hidden><p>Drop it, and I show you what can be done with it</p></div>}
    </div>
  );
}

const OLD = ["tool", "q", "view"];

export default function Tools() {
  const { slug } = useParams();
  const { search } = useLocation();
  const go = useNavigate();
  const tool = slug && toolAt(slug);
  const leaves = tool?.to;
  useEffect(() => { if (leaves) go(leaves, { replace: true }); }, [leaves, go]);
  if (!slug) return OLD.some((k) => new URLSearchParams(search).has(k)) ? <Navigate to={`/osint${search}`} replace /> : <Hub />;
  // /tools/image.md is the list of a shelf, so somebody will try /tools/image
  if (!tool) return SHELVES.some((c) => c.id === slug) ? <Navigate to={`/tools#${slug}`} replace /> : <NotFound />;
  return leaves ? null : <ToolPage key={slug} tool={tool} />;
}
