// /ai — the front door of the AI section. One question box that opens the
// chat, and the six studios with every tool one click away. What is typed goes
// to the chat's card, and the studios it is about light up. Everything shown
// comes from src/data/aiStudios.js.
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRightOutlined, ArrowUpOutlined } from "@ant-design/icons";
import Button from "../../components/ui/Button";
import SplitHeading from "../../components/redesign/motion/SplitHeading";
import SilkHero from "../../components/effects/silk/SilkHero";
import NewTag from "../../components/redesign/ui/NewTag";
import StudioArt from "../../components/ai/StudioArt";
import { AI_STUDIOS, listedTools } from "../../data/aiStudios";
import useWorkerStatus from "../../hooks/useWorkerStatus";
import { prefetchRoute } from "../../lib/routePrefetch";

const byId = Object.fromEntries(AI_STUDIOS.map((s) => [s.id, s]));

// The studios a question is about, by the words people use for their tools.
const WORDS = AI_STUDIOS.map((s) => [s.id, `${s.name} ${s.tools.map((t) => `${t.name} ${t.keywords || ""}`).join(" ")}`.toLowerCase().split(/[^a-z0-9]+/)]);
const SKIP = new Set(["the", "and", "for", "you", "your", "with", "from", "that", "this", "can", "make", "turn", "into", "ask", "any", "free"]);

function studiosFor(text) {
  const asked = text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => (w.length > 2 || w === "3d") && !SKIP.has(w));
  return WORDS.filter(([, words]) => asked.some((w) => words.some((k) => k === w || (w.length > 3 && k.startsWith(w)) || `${k}s` === w))).map(([id]) => id);
}

function Composer({ onText, about }) {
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
    <form onSubmit={submit} className="ai-composer">
      <textarea
        ref={field}
        value={text}
        onChange={(e) => { setText(e.target.value); onText(e.target.value); }}
        onKeyDown={onKeyDown}
        onFocus={() => prefetchRoute("/ai/chat")}
        rows={1}
        aria-label="Ask anything"
        placeholder="Ask anything…"
        enterKeyHint="send"
        className="block max-h-[40dvh] min-h-[56px] w-full resize-none bg-transparent px-6 pt-5 text-[19px] leading-relaxed text-ink-1 outline-none [field-sizing:content] placeholder:text-ink-2 sm:text-[21px]"
      />
      {/* The studios the question is about: straight there instead of asking. */}
      <div className="flex min-h-[64px] items-center justify-between gap-3 p-2.5 pl-4">
        <div className="flex min-w-0 gap-2 overflow-x-auto" role="status" aria-label="Studios for this">
          {about.map((s) => (
            <Link key={s.id} to={s.path} style={{ "--h": s.hue }} className="ai-go mo-pop">{s.name}<ArrowRightOutlined aria-hidden className="text-[12px]" /></Link>
          ))}
        </div>
        {!about.length && <p className="-ml-1 mr-auto text-[15px] text-ink-2">Free, without an account.</p>}
        <Button htmlType="submit" variant="primary" shape="circle" aria-label="Ask" icon={<ArrowUpOutlined />} className="ai-send shrink-0" />
      </div>
    </form>
  );
}

function ToolLink({ tool, text, onShow }) {
  const { status, pcOn } = useWorkerStatus(tool.pc === "zsky" ? "video" : tool.pc || "local"), off = status === "offline";
  const zsky = useWorkerStatus("zsky").known === "online";
  const later = off && (tool.pc === "zsky" ? !zsky : tool.pc); // what works right now has no mark
  return (
    <li onPointerEnter={onShow} onFocus={onShow}>
      <Link to={tool.path} data-shatter className="group/tool flex min-h-[44px] items-center gap-3 rounded-2xl px-3 py-2 transition-colors duration-200 hover:bg-ink-1/[0.05]">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[15px] font-semibold leading-snug text-ink-1">{tool.name}<NewTag of={tool} />{later && <span className="ai-later">{pcOn ? "Later, its program is off" : "Later, my PC is off"}</span>}</span>
          <span className="block text-[13.5px] leading-snug text-ink-2 [text-wrap:pretty]">{text}</span>
        </span>
        <ArrowRightOutlined aria-hidden className="ai-arrow shrink-0 text-[12px] text-ink-3" />
      </Link>
    </li>
  );
}

/** One studio: what it does as a picture, its name on it, and its tools below. */
function StudioCard({ studio, lit, dim, question, className = "", stage, columns = "" }) {
  const tools = listedTools(studio);
  const [shown, setShown] = useState(tools[0].id); // the tool under the mouse or in focus
  return (
    <section aria-labelledby={`studio-${studio.id}`} data-lit={lit || undefined} data-dim={dim || undefined} style={{ "--h": studio.hue }} className={`ai-card flex flex-col ${className}`}>
      <Link to={studio.path} data-shatter data-theme="dark" className={`ai-stage flex-1 ${stage}`}>
        <StudioArt id={studio.id} tool={shown} question={question} className="absolute inset-0" />
        <span className="ai-name">
          <h2 id={`studio-${studio.id}`} className="text-[clamp(2rem,3vw,2.75rem)] font-bold leading-none tracking-tight text-ink-1">{studio.name}</h2>
          <span className="mt-2 block text-[15px] leading-snug text-ink-1 [text-wrap:pretty]">{studio.blurb}</span>
        </span>
      </Link>
      <ul className={`grid gap-x-2 p-2.5 ${columns}`}>
        {tools.map((t) => <ToolLink key={t.id} tool={t} text={tools.length > 1 ? t.blurb : t.what} onShow={() => setShown(t.id)} />)}
      </ul>
    </section>
  );
}

export default function AIHub() {
  const [asked, setAsked] = useState("");
  const about = useMemo(() => studiosFor(asked), [asked]);
  const card = (id) => ({ studio: byId[id], lit: about.includes(id), dim: about.length > 0 && !about.includes(id) });

  return (
    <div className="bg-bg pb-24 text-ink-1">
      <SilkHero>
        <SplitHeading
          as="h1"
          quiet // the silk prints it on the cloth
          text={"Ask it, or *make\u00a0it.*"}
          className="text-[clamp(3rem,8vw,6.75rem)] font-extrabold leading-[0.96] tracking-tight"
        />
        <div className="mt-6 sm:mt-8">
          <Composer onText={setAsked} about={about.map((id) => byId[id])} />
        </div>
      </SilkHero>

      <div className="relative mx-auto max-w-container px-4 sm:px-6">
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
          <StudioCard {...card("video")} className="ai-rise lg:col-span-8" stage="min-h-[300px] sm:min-h-[400px]" columns="sm:grid-cols-2" />
          <StudioCard {...card("chat")} dim={false} question={asked.trim()} className="ai-rise lg:col-span-4" stage="min-h-[340px]" />
          <StudioCard {...card("image")} className="ai-rise lg:col-span-5" stage="min-h-[320px]" />
          <StudioCard {...card("audio")} className="ai-rise lg:col-span-7" stage="min-h-[320px]" />
          <StudioCard {...card("vision")} className="lg:col-span-7" stage="min-h-[320px] lg:min-h-[400px]" columns="sm:grid-cols-2" />
          <StudioCard {...card("3d")} className="lg:col-span-5" stage="min-h-[320px] lg:min-h-[400px]" />
        </div>
      </div>
    </div>
  );
}
