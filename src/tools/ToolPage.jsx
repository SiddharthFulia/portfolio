// /tools/<slug>: one tool, its earlier work, and what goes well with it.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Cloud, Laptop, Lock, Plus } from "lucide-react";
import Kofi from "../components/Kofi";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import { Bone, Button } from "../components/ui";
import { categoryAt } from "./categories";
import Earlier from "./Earlier";
import { takeOver } from "./handoff";
import { loadTool } from "./load";
import FilesTool from "./parts/FilesTool";
import FormTool from "./parts/FormTool";
import ServerTool from "./parts/ServerTool";
import TextTool from "./parts/TextTool";
import { startState, valuesIn } from "./parts/values";
import { relatedTo } from "./registry";
import ToolCard, { StarButton, ToolIcon, useFavourites } from "./ToolCard";
import useWork from "./work/useWork";

const LAYOUTS = { text: TextTool, form: FormTool, files: FilesTool, server: ServerTool };

const WHERE = {
  secret: [Lock, "Never saved and never sent"],
  server: [Cloud, "Our server does the work and deletes it after a day"],
  here: [Laptop, "Works on your device, nothing is uploaded"],
};

function Bench({ tool, def }) {
  const [start, given, known] = useMemo(() => {
    if (def.kind === "page" && !def.fields) return [def.start ?? {}, def.given?.(window.location.search) ?? null];
    const fields = typeof def.fields === "function" ? def.fields([]) : def.fields;
    const values = valuesIn(window.location.search, fields);
    // a page of its own can have fields as well: then it takes a preset and the address like the rest
    const empty = { ...(def.kind === "page" ? {} : { input: "", second: "" }), ...def.start, ...startState(fields, tool.preset) };
    return [empty, Object.keys(values).length ? { ...empty, ...startState(fields, tool.preset, values) } : null, fields];
  }, [def, tool]);
  const titleOf = useCallback((state, files) => def.titleOf?.(state, files) || files[0]?.name || state.input?.trim().split("\n")[0] || Object.values(state.values ?? {}).filter((v) => typeof v === "string" && v).slice(0, 3).join(", "), [def]);
  const work = useWork(tool, start, titleOf, given, known);
  const { ready, setFiles } = work;
  useEffect(() => { if (ready && ["files", "server", "page"].includes(def.kind)) { const f = takeOver(); if (f) setFiles(def.many ? f : f.slice(0, 1)); } }, [ready, def, setFiles]);

  const Layout = def.kind === "page" ? def.Page : LAYOUTS[def.kind];
  const [Icon, words] = tool.where ? [Cloud, tool.where] : WHERE[tool.secret ? "secret" : tool.server ? "server" : "here"];
  return (
    <>
      <div className="tl-bar">
        <p className="tl-where"><Icon size={16} aria-hidden />{words}</p>
        {!tool.secret && (
          <div className="tl-tools">
            {work.savedAt > 0 && <span className="tl-hint" role="status">Saved</span>}
            {(work.savedAt > 0 || work.files.length > 0) && <Button variant="ghost" onClick={work.fresh} icon={<Plus size={16} aria-hidden />}>Start new</Button>}
            <Earlier tool={tool} now={work.id} onOpen={work.open} />
          </div>
        )}
      </div>
      {ready ? <Layout key={work.id} def={def} tool={tool} work={work} /> : <Waiting />}
    </>
  );
}

const Waiting = () => <div role="status" aria-label="Loading" className="tl-bench mo-sweep" data-two><Bone className="h-80 w-full !rounded-3xl" /><Bone className="h-80 w-full !rounded-3xl" /></div>;

export default function ToolPage({ tool }) {
  const [got, setGot] = useState({});
  const [tries, setTries] = useState(0);
  const stars = useFavourites();
  useEffect(() => {
    let here = true;
    setGot({});
    loadTool(tool).then((def) => here && setGot({ def, tool }), (error) => { console.error(error); if (here) setGot({ error }); });
    return () => { here = false; };
  }, [tool, tries]);
  const shelf = categoryAt(tool.cat);
  const related = useMemo(() => relatedTo(tool), [tool]);

  return (
    <div className="page-top relative isolate pb-24 [--page-top-base:6.75rem]">
      <AmbientBackdrop hues={[shelf.hue, "var(--rose)", "var(--fuchsia)"]} />
      <div className="tl-page">
        <header className="tl-head">
          <ToolIcon tool={tool} size={28} className="tl-icon-big" />
          <div className="min-w-0 flex-1">
            <h1 className="text-title">{tool.name}</h1>
            <p className="mt-1.5 max-w-2xl text-pretty text-body text-ink-2">{tool.about}</p>
          </div>
          <StarButton tool={tool} on={stars.includes(tool.slug)} className="tl-star-big" />
        </header>
        {got.def && got.tool === tool ? <Bench key={tool.slug} tool={tool} def={got.def} />
          : got.error ? <div className="tl-panel text-center"><p className="text-ink-2">This tool could not be loaded. Check your connection.</p><Button variant="primary" className="mt-4" onClick={() => setTries((n) => n + 1)}>Try again</Button></div>
          : <Waiting />}
        <section className="mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-h2">Goes well with it</h2>
            <Link to={`/tools#${tool.cat}`} className="tl-back"><ArrowLeft size={17} aria-hidden />All tools</Link>
          </div>
          <ul className="tl-grid mt-6">{related.map((t) => <ToolCard key={t.slug} tool={t} starred={stars.includes(t.slug)} />)}</ul>
        </section>
        <Kofi small className="mt-16"> <Link to="/tools#wish" className="tl-ask-link">Missing a tool? Ask for it</Link></Kofi>
      </div>
    </div>
  );
}
