// /tools and /tools/<slug>: every small tool of the site.
//
// The hub has one field. While you type it searches; Enter (or the button) asks
// the helper, which reads the whole sentence and names the tools that fit. A
// file dropped anywhere shows what can be done with it. Everything comes from
// src/tools/registry.js.
//
// /tools was the address of /osint for a while: links with its queries go there.
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Search, X } from "lucide-react";
import { Arrive } from "../components/redesign/motion";
import SplitHeading from "../components/redesign/motion/SplitHeading";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import CategoryHead from "../components/redesign/ui/CategoryHead";
import SectionRail from "../components/redesign/ui/SectionRail";
import { Bone, Button } from "../components/ui";
import NotFound from "./NotFound";
import { COUNTS } from "../data/counts";
import Board from "../tools/Board";
import { TOOL_CATEGORIES } from "../tools/categories";
import { handOver } from "../tools/handoff";
import { findTools, onShelf, toolAt, toolsForFile } from "../tools/registry";
import ToolCard, { Cards, useFavourites, useRoom } from "../tools/ToolCard";
import ToolPage from "../tools/ToolPage";
import { toolbox } from "../tools/work/online";
import { bringWords } from "../tools/wish/draft";
import { stopAfter } from "../lib/stopAfter";
import Wish from "../tools/wish/Wish";
import YourWork from "../tools/YourWork";
import "../styles/picked.css";
import "../tools/tools.css";

const UNIT = ["tool", "tools"];
const EXAMPLES = ["make a photo smaller than 1 MB", "sign a PDF", "split the bill between friends", "find what is wrong with my JSON", "turn a video into a GIF"];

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

const AskFor = ({ words, onAsk }) => <Button variant="secondary" className="!min-h-[48px] !px-5" onClick={() => onAsk(words)}>Ask for this tool</Button>;

function Answer({ answer, stars, onAsk }) {
  const { question, state, say, picks, none } = answer;
  return (
    <section aria-live="polite" aria-busy={state === "asking"} className="tl-helper">
      <p className="tl-helper-say">{state === "asking" ? "Reading your question and looking through the tools…" : say || "These should do it:"}</p>
      {state === "asking" ? <div className="mo-sweep space-y-3 pt-3"><Bone className="h-16 w-full !rounded-2xl" /><Bone className="h-16 w-full !rounded-2xl" /></div>
        : <Arrive><ul className="tl-picks">{picks.map(({ tool, why }) => <ToolCard key={tool.slug} tool={tool} why={why} starred={stars.includes(tool.slug)} />)}</ul></Arrive>}
      {none && <div className="mt-4"><AskFor words={question} onAsk={onAsk} /></div>}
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

let ALL = 0;
/** The shelves, each with the number of cards on the ones before it. */
const SHELVES = TOOL_CATEGORIES.map((c) => ({ ...c, tools: onShelf(c.id) })).filter((c) => c.tools.length)
  .map((c) => { const before = ALL; ALL += c.tools.length; return { ...c, before }; });
const RAIL = SHELVES.map((c) => ({ id: c.id, label: c.label, count: c.tools.length, hue: c.hue }));

function Hub() {
  const [params, setParams] = useSearchParams();
  const { hash, state } = useLocation();
  const [query, setQuery] = useState(params.get("find") ?? state?.find ?? "");
  const [files, setFiles] = useState(null);
  const stars = useFavourites();
  const field = useRef(null);
  const { answer, ask, clear } = useHelper();
  const asked = useDeferredValue(query); // the letters come first, the answers when there is time
  const found = useMemo(() => (asked.trim() ? findTools(asked) : null), [asked]);
  const forFile = useMemo(() => (files ? toolsForFile(files[0]) : null), [files]);
  const room = useRoom(ALL, !hash);
  const open = useCallback(() => handOver(files), [files]);
  const over = useDrop((list) => { setFiles(list); setQuery(""); clear(); window.scrollTo({ top: 0, behavior: "smooth" }); });

  // The address keeps a short search, so it can be sent to somebody. A sentence
  // may be private: it stays in this tab, for Back and a reload.
  useEffect(() => {
    const words = query.trim();
    const id = setTimeout(() => setParams(words && words.split(/\s+/).length < 5 ? { find: words } : {}, { replace: true, preventScrollReset: true, state: words ? { find: words } : null }), 400);
    return () => clearTimeout(id);
  }, [query, setParams]);
  // A link to a shelf or to the form at the end. What is above gets its real height only on the way there, so
  // aim until it holds still, and again whenever more cards are drawn, unless somebody scrolled.
  const landed = useRef(null);
  const goal = useRef("");
  if (hash) goal.current = hash; // tidying the address, above, drops it before all cards are there
  const to = goal.current;
  const full = room >= ALL;
  useLayoutEffect(() => {
    const shelf = to && document.getElementById(to.slice(1));
    const was = landed.current;
    if (!shelf || (was && (was.to === to ? Math.abs(was.y - window.scrollY) > 4 : full))) return undefined;
    let frames = 0, id = 0;
    const aim = () => { shelf.scrollIntoView(); landed.current = { to, y: window.scrollY }; if (++frames < 10) id = requestAnimationFrame(aim); };
    aim();
    return () => cancelAnimationFrame(id);
  }, [to, room, full]);

  const type = (v) => { setQuery(v); setFiles(null); if (answer) clear(); };
  const submit = (e) => { e.preventDefault(); if (query.trim().length > 2) ask(query.trim()); };
  const reset = () => { type(""); field.current?.focus(); };
  const list = forFile ?? found;
  // Nothing found: the words go along into the form at the end of the page.
  const [call, setCall] = useState(0);
  const askFor = (words) => { bringWords(words); setCall((n) => n + 1); };

  return (
    <div className="page-top relative isolate pb-24">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--cat-tool)", "var(--cat-eng)"]} />
      <div className="tl-page">
        <header className="tl-hero" data-busy={!!(list || answer) || undefined}>
          <div className="min-w-0">
            <SplitHeading as="h1" className="text-h1" text="Tools for the *job at hand*" />
            <p className="mt-4 max-w-[46ch] text-pretty text-body text-ink-2">{COUNTS.tools} of them, for PDFs, pictures, video, text and code. Nearly all work inside your browser, so your files stay on your device.</p>
            <form role="search" onSubmit={submit} className="tl-find">
              <Search size={20} aria-hidden />
              <input ref={field} value={query} onChange={(e) => type(e.target.value)} placeholder="What do you need to do?" aria-label="What do you need to do?" enterKeyHint="search" maxLength={300} autoComplete="off" />
              {query && <Button variant="bare" onClick={reset} aria-label="Clear" className="tl-find-clear"><X size={18} aria-hidden /></Button>}
              <Button variant="primary" htmlType="submit" disabled={query.trim().length < 3} icon={<ArrowRight size={18} aria-hidden className="tl-find-arrow" />} iconPosition="end">Ask</Button>
            </form>
            {list || answer
              ? <p className="tl-hint mt-3 sm:px-1">{answer ? "\u00a0" : files ? `${files.length > 1 ? `${files.length} files, the first is ` : ""}${files[0].name}` : `${found.length} ${found.length === 1 ? "tool fits" : "tools fit"}. Press Ask and an AI reads your sentence, so leave private things out.`}</p>
              : <p className="tl-examples"><span>Try</span>{EXAMPLES.map((x) => <Button variant="bare" key={x} onClick={() => { type(x); ask(x); }}>{x}</Button>)}</p>}
          </div>
          {!list && !answer && <Board stars={stars} />}
        </header>

        {answer && <Answer answer={answer} stars={stars} onAsk={askFor} />}
        {list && (
          <section className="mt-10" aria-label="Tools that fit">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-panel">{files ? `What to do with ${files.length > 1 ? "these files" : files[0].name}` : answer ? "Everything with these words" : "Tools that fit"}</h2>
              <Button variant="ghost" onClick={reset} icon={<X size={16} aria-hidden />}>{files ? "Never mind" : "Show all tools"}</Button>
            </div>
            {list.length ? <Arrive watch={list}><Cards className="mt-5" tools={list} stars={stars} onOpen={files ? open : undefined} /></Arrive>
              : <><p className="mt-5 text-ink-2">No tool has these words. Press Ask and describe it in a sentence{answer ? "." : ", or tell me what is missing."}</p>{!answer && <div className="mt-4"><AskFor words={query.trim()} onAsk={askFor} /></div>}</>}
          </section>
        )}

        {!list && !answer && <YourWork />}
        {/* only hidden during a search: hundreds of cards take a slow phone half a second to build */}
        <div className="mt-14" hidden={!!(list || answer)}>
          <SectionRail label="Jump to a kind of tool" unit={UNIT} marks={false} sections={RAIL} />
          {SHELVES.map((c) => (
            <section key={c.id} id={c.id} className="tl-shelf" style={{ "--n": c.tools.length }}>
              <CategoryHead title={c.label} count={c.tools.length} unit={UNIT} hue={c.hue} about={c.about} />
              <ul className="tl-grid mt-6" data-filling={room < c.before + c.tools.length || undefined}>{c.tools.slice(0, Math.max(0, room - c.before)).map((t) => <ToolCard key={t.slug} tool={t} starred={stars.includes(t.slug)} />)}</ul>
            </section>
          ))}
        </div>
        <Wish call={call} />
      </div>
      {over && <div className="tl-over" aria-hidden><p>Drop it, and I show you what can be done with it</p></div>}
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
