// /ai — the front door of the AI section. One question box that opens the
// chat, and the six studios with every tool one click away. Everything shown
// comes from src/data/aiStudios.js.
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRightOutlined, ArrowUpOutlined } from "@ant-design/icons";
import Button from "../../components/ui/Button";
import SplitHeading from "../../components/redesign/motion/SplitHeading";
import NewTag from "../../components/redesign/ui/NewTag";
import StudioArt from "../../components/ai/StudioArt";
import { AI_STUDIOS, listedTools } from "../../data/aiStudios";
import { prefetchRoute } from "../../lib/routePrefetch";

const byId = Object.fromEntries(AI_STUDIOS.map((s) => [s.id, s]));

// The studios a question is about, by the words people use for their tools.
const WORDS = AI_STUDIOS.map((s) => [s.id, `${s.name} ${s.tools.map((t) => `${t.name} ${t.keywords || ""}`).join(" ")}`.toLowerCase().split(/[^a-z0-9]+/)]);
const SKIP = new Set(["the", "and", "for", "you", "your", "with", "from", "that", "this", "can", "make", "turn", "into", "ask", "any", "free"]);

function studiosFor(text) {
  const asked = text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => (w.length > 2 || w === "3d") && !SKIP.has(w));
  return WORDS.filter(([, words]) => asked.some((w) => words.some((k) => k === w || (w.length > 3 && k.startsWith(w)) || `${k}s` === w))).map(([id]) => id);
}

function Composer({ onText }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const field = useRef(null);

  const submit = (e) => {
    e?.preventDefault();
    const prompt = text.trim();
    if (!prompt) return field.current?.focus();
    navigate("/ai/chat", { state: { prompt } });
  };
  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
  };

  return (
    <form onSubmit={submit} className="ai-composer flex items-end gap-2 rounded-[24px] border border-line-strong bg-surface-1 p-2.5 pl-5 shadow-subtle">
      <textarea
        ref={field}
        value={text}
        onChange={(e) => { setText(e.target.value); onText(e.target.value); }}
        onKeyDown={onKeyDown}
        onFocus={() => prefetchRoute("/ai/chat")}
        rows={2}
        aria-label="Ask anything"
        placeholder="Ask anything…"
        enterKeyHint="send"
        className="max-h-[40dvh] min-h-[64px] flex-1 resize-none bg-transparent py-2 text-[17px] leading-relaxed text-ink-1 outline-none [field-sizing:content] placeholder:text-ink-3"
      />
      <Button htmlType="submit" variant="primary" shape="circle" aria-label="Ask" icon={<ArrowUpOutlined />} className="ai-send shrink-0" />
    </form>
  );
}

function ToolLink({ tool }) {
  return (
    <li>
      <Link to={tool.path} className="group/tool flex min-h-[44px] items-center gap-3 rounded-2xl px-3 py-2 transition-colors duration-200 hover:bg-ink-1/[0.05]">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[15px] font-semibold leading-snug text-ink-1">{tool.name}<NewTag of={tool} /></span>
          <span className="block text-[13.5px] leading-snug text-ink-2 [text-wrap:pretty]">{tool.blurb}</span>
        </span>
        <ArrowRightOutlined aria-hidden className="ai-arrow shrink-0 text-[12px] text-ink-3" />
      </Link>
    </li>
  );
}

/** A studio with several tools: drawing, name, then the tools themselves. */
function StudioCard({ studio, lit, className = "", art, columns = "" }) {
  return (
    <section aria-labelledby={`studio-${studio.id}`} data-lit={lit || undefined} style={{ "--h": studio.hue }} className={`ai-card flex flex-col p-2.5 ${className}`}>
      <Link to={studio.path} className="flex flex-1 flex-col rounded-2xl">
        <StudioArt id={studio.id} className={`ai-art ${art}`} />
        <h2 id={`studio-${studio.id}`} className="mt-auto px-3 pt-4 text-[26px] font-bold leading-none tracking-tight text-ink-1">{studio.name}</h2>
        <p className="mt-2 px-3 text-[15px] leading-snug text-ink-2 [text-wrap:pretty]">{studio.blurb}</p>
      </Link>
      <ul className={`mt-3 grid gap-x-2 border-t border-line pt-2 ${columns}`}>
        {listedTools(studio).map((t) => <ToolLink key={t.id} tool={t} />)}
      </ul>
    </section>
  );
}

/** A studio that is one tool: the whole card is the link. */
function SoloCard({ studio, lit, className = "" }) {
  const tool = studio.tools[0];
  return (
    <Link to={studio.path} data-lit={lit || undefined} style={{ "--h": studio.hue }} className={`ai-card group/tool flex items-center gap-4 p-5 pl-[22px] ${className}`}>
      <span className="min-w-0 flex-1 self-stretch">
        <span className="flex h-full flex-col">
          <h2 className="text-[26px] font-bold leading-none tracking-tight text-ink-1">{studio.name}</h2>
          <span className="mt-2 text-[15px] leading-snug text-ink-2 [text-wrap:pretty]">{studio.blurb}</span>
          <span className="mt-auto flex items-center gap-2 pt-3 text-[15px] font-semibold text-ink-1">
            {tool.name}
            <NewTag of={tool} />
            <ArrowRightOutlined aria-hidden className="ai-arrow text-[12px] text-ink-3" />
          </span>
        </span>
      </span>
      <StudioArt id={studio.id} className="ai-art h-[112px] w-[112px] shrink-0" />
    </Link>
  );
}

export default function AIHub() {
  const [asked, setAsked] = useState("");
  const about = useMemo(() => studiosFor(asked), [asked]);
  const card = (id) => ({ studio: byId[id], lit: about.includes(id) });

  return (
    <div className="page-top bg-bg pb-24 text-ink-1">
      <div className="mx-auto max-w-container px-4 sm:px-6">
        <header className="grid items-end gap-x-4 gap-y-6 lg:grid-cols-12">
          <SplitHeading
            as="h1"
            animateOnMount
            text={"Ask it, or *make\u00a0it.*"}
            className="text-[clamp(2.6rem,4.4vw,4rem)] font-extrabold leading-[1.02] tracking-tight lg:col-span-4"
          />
          <div className="min-w-0 lg:col-span-8">
            <Composer onText={setAsked} />
          </div>
        </header>

        <div className="mt-6 grid gap-4 sm:mt-8 lg:grid-cols-12">
          <StudioCard {...card("chat")} className="ai-rise lg:col-span-4" art="mx-auto h-[140px] w-full max-w-[320px] lg:my-auto" />
          <StudioCard {...card("video")} className="ai-rise lg:col-span-8" art="h-[112px] overflow-hidden rounded-xl sm:h-[124px]" columns="sm:grid-cols-2" />
          <div className="ai-rise grid gap-4 md:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
            <SoloCard {...card("image")} />
            <SoloCard {...card("audio")} />
          </div>
          <div className="ai-rise grid gap-4 md:grid-cols-2 lg:col-span-8">
            <StudioCard {...card("3d")} art="mx-auto h-[150px] w-[150px] lg:my-auto" />
            <StudioCard {...card("vision")} art="mx-auto h-[150px] w-[150px] lg:my-auto" />
          </div>
        </div>
      </div>
    </div>
  );
}
