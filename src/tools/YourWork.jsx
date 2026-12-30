// "Your work" on /tools: go on where you stopped, and decide where it is kept.
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input, Popconfirm } from "antd";
import { Cloud, Laptop, Trash2 } from "lucide-react";
import { Button } from "../components/ui";
import { notice } from "../lib/notice";
import { ago, forgetOne, useAllWork } from "./Earlier";
import { CopyButton } from "./parts/actions";
import { toolAt } from "./registry";
import { ToolIcon } from "./ToolCard";
import { dropAll, setCurrent } from "./work/device";
import { forgetOnline, isCode, isOnline, onOnlineChange, restore, restoreCode, syncSometimes, turnOff, turnOn } from "./work/online";

function Keep({ any }) {
  const [on, setOn] = useState(isOnline);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [asking, setAsking] = useState(false);
  useEffect(() => onOnlineChange(() => setOn(isOnline())), []);
  const run = async (job, done) => { setBusy(true); try { const r = await job(); if (done) notice.success(done(r)); } catch (e) { notice.error(e.message); } setBusy(false); };

  return (
    <div className="tl-keep">
      <h3 className="text-h3 font-semibold">{on ? "Kept online too" : "Only in this browser"}</h3>
      {on ? (
        <>
          <p>Enter this code on another device and your work is there. It is the only way to it, for you and for anybody who has it, so keep it like a key.</p>
          <p className="tl-code">{restoreCode()}</p>
          <ul className="tl-terms">
            <li>Text and settings stay on our server until 90 days after the last change. Files never go with them.</li>
            <li>What you delete here is deleted online too. Another device keeps the copy it has.</li>
          </ul>
          <div className="tl-actions">
            <CopyButton text={restoreCode} label="Copy code" variant="primary" />
            <Button variant="ghost" onClick={turnOff}>Stop</Button>
            <Popconfirm title="Delete everything from our server?" description="Saved work, video and sound jobs, and their files. What is in this browser stays." okText="Delete" onConfirm={() => run(async () => { await forgetOnline(); turnOff(); }, () => "Everything is deleted from the server.")}><Button variant="ghost" loading={busy}>Delete everything online</Button></Popconfirm>
          </div>
        </>
      ) : (
        <>
          <p>Text and settings are saved while you work and are here again after a reload. Turn this on to open them on another device as well. Passwords, keys and files are never sent.</p>
          <div className="tl-actions">
            <Button variant="primary" loading={busy} icon={<Cloud size={16} aria-hidden />} onClick={() => run(turnOn)}>Keep it online too</Button>
            <Button variant="ghost" onClick={() => setAsking((v) => !v)} aria-expanded={asking}>I have a code</Button>
          </div>
        </>
      )}
      {asking && !on && (
        <form className="tl-code-form" onSubmit={(e) => { e.preventDefault(); if (isCode(code)) run(() => restore(code), (n) => (n ? `Found ${n} ${n === 1 ? "piece" : "pieces"} of work.` : "The code is fine, but nothing is saved under it.")); }}>
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Eight groups of four" aria-label="Restore code" autoComplete="off" spellCheck={false} />
          <Button htmlType="submit" variant="secondary" disabled={!isCode(code)} loading={busy}>Fetch my work</Button>
        </form>
      )}
      {any && <Popconfirm title="Delete all work from this browser?" okText="Delete" onConfirm={() => run(dropAll)}><Button variant="subtle" className="mt-2" icon={<Trash2 size={15} aria-hidden />}>Delete all from this browser</Button></Popconfirm>}
    </div>
  );
}

/** It stands twice on the page. `early`: when there is something to go on with; without it, when there is not. */
export default function YourWork({ early = false }) {
  const all = useAllWork();
  const go = useNavigate();
  const list = useMemo(() => all.map((w) => ({ ...w, of: toolAt(w.tool) })).filter((w) => w.of), [all]);
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (early) return undefined;
    const look = () => { if (!document.hidden) syncSometimes(); };
    look();
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [early]);
  if (early !== list.length > 0) return null;
  const open = (w) => { setCurrent(w.tool, w.id); go(w.of.path); };
  if (!list.length && !asked && !isOnline())
    return <p id="your-work" className="tl-work-none"><span className="flex min-w-0 gap-2.5"><Laptop size={16} className="mt-[0.3em] flex-none" aria-hidden />What you do in a tool is saved in this browser and is here again next time.</span><Button variant="subtle" onClick={() => setAsked(true)}>I have work on another device</Button></p>;
  return (
    <section id="your-work" className="tl-work">
      <h2 className="text-h2">Your work</h2>
      <div className="tl-work-grid">
        {list.length > 0 ? (
          <ul tabIndex={0} aria-label="Your work, newest first">
            {list.map((w) => (
              <li key={w.id}>
                <Button variant="bare" onClick={() => open(w)}><ToolIcon tool={w.of} size={18} /><span className="min-w-0"><span className="tl-card-name">{w.title}</span><span className="tl-hint">{w.of.name}, {ago(w.updatedAt)}</span></span></Button>
                <Button variant="subtle" aria-label={`Delete ${w.title}`} onClick={() => forgetOne(w.id)} icon={<Trash2 size={16} aria-hidden />} />
              </li>
            ))}
          </ul>
        ) : <p className="tl-nothing">Nothing here yet. Open a tool, and it appears here.</p>}
        <Keep any={list.length > 0} />
      </div>
    </section>
  );
}
