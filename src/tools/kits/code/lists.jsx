// Lists to look things up in: search, groups, and everything can be copied.
import { useMemo } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { GIT, SQL, VIM } from "./ref-tools.js";
import { MIME, PORTS, STATUS } from "./ref-web.js";
import "./code.css";

const HUE = ["var(--cat-eng)", "var(--cat-game)", "var(--cat-ai)", "var(--rose)", "var(--cat-tool)", "var(--cat-sim)", "#fb8a5c", "#6ea8fe"];
/** Every word has to be somewhere in the entry. Entries whose sign begins with it come first. */
export function findIn(list, q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return list;
  const hits = list.filter((e) => { const all = `${e.code} ${e.name} ${e.about ?? ""} ${e.more ?? ""} ${e.group}`.toLowerCase(); return words.every((w) => all.includes(w)); });
  const first = (e) => e.code.toLowerCase().split(/\s+/).some((c) => c === words[0] || c.replace(/^\./, "") === words[0]);
  return [...hits.filter(first), ...hits.filter((e) => !first(e))];
}
/** A media type may only break behind its signs. */
const broken = (name) => name.split(/(?<=[/+.-])/).flatMap((s, i) => (i ? [<wbr key={i} />, s] : [s]));
const make = (list, { kind, placeholder, nothing, copy = (e) => e.code }) => {
  const groups = [...new Set(list.map((e) => e.group))];
  function List({ work }) {
    const { q, group } = work.state, found = useMemo(() => findIn(list, q), [q]), asked = !!q.trim(), shown = asked || group === "all" ? found : found.filter((e) => e.group === group);
    const parts = asked ? [["", shown]] : groups.map((g) => [g, shown.filter((e) => e.group === g)]).filter(([, l]) => l.length);
    return (
      <div className="grid gap-6">
        <div className="tl-panel">
          <Fields fields={[{ id: "q", label: "Search", type: "text", wide: true, placeholder }]} values={work.state} onChange={(v) => work.set(v)} />
          {!asked && <ul className="cd-presets" aria-label="Groups">{["all", ...groups].map((g) => <li key={g}><Button variant="ghost" aria-pressed={group === g} onClick={() => work.set({ group: g })}>{g === "all" ? "All" : g}</Button></li>)}</ul>}
        </div>
        {parts.map(([g, l]) => (
          <section key={g || "found"} aria-label={g || "Found"} style={{ "--h": HUE[groups.indexOf(g) % HUE.length] }}>
            {g ? <h2 className="text-h3 mb-3">{g}</h2> : <p className="tl-hint mb-3" aria-live="polite">{l.length} found</p>}
            <ul className="cd-ref" data-kind={kind}>
              {l.map((e) => (
                <li key={`${e.code}${e.name}`} style={asked ? { "--h": HUE[groups.indexOf(e.group) % HUE.length] } : undefined}>
                  <b className="cd-ref-code">{e.code}</b>
                  <div><h3>{e.danger && <TriangleAlert size={16} aria-label="Throws something away" />}{kind === "wide" ? broken(e.name) : e.name}</h3>{e.about && <p>{e.about}</p>}{e.more && <p className="cd-ref-more">{e.more}</p>}</div>
                  <CopyButton text={copy(e)} variant="subtle" label="" aria-label={`Copy ${copy(e)}`} />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!shown.length && <p className="tl-nothing mx-auto my-8">{nothing}</p>}
      </div>
    );
  }
  return { kind: "page", start: { q: "", group: "all" }, titleOf: (s) => s.q, Page: List };
};

export const httpStatus = make(STATUS, { kind: "number", placeholder: "404, redirect, token, too large", nothing: "No such code. Try a number such as 429, or a word such as timeout." });
export const mimeTypes = make(MIME, { kind: "wide", placeholder: "webp, .svg, font, application/json", nothing: "Not in the list. For a file that nobody knows, application/octet-stream is right.", copy: (e) => e.name });
export const portNumbers = make(PORTS, { kind: "number", placeholder: "5432, redis, mail, VPN", nothing: "Not in the list. Ports from 49152 on are free for everybody." });
export const gitCommands = make(GIT, { kind: "code", placeholder: "undo, branch, stash, delete", nothing: "Nothing found. Try one plain word for what you want, such as undo or rename." });
export const vimKeys = make(VIM, { kind: "keys", placeholder: "quit, replace, copy a line", nothing: "Nothing found. Try one plain word, such as delete, search or save." });
export const sqlCheatSheet = make(SQL, { kind: "code", placeholder: "join, count, doubles, date", nothing: "Nothing found. Try one plain word, such as join, group or index." });
export const LISTS = { STATUS, MIME, PORTS, GIT, VIM, SQL };
