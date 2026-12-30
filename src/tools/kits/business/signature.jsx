// A signature for emails, as HTML that mail programs understand: a table with
// everything written into it, and nothing to load from outside.
import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { CopyButton, SaveButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { hexOf } from "./paper.js";
import "./bz.css";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const FONTS = { sans: "Arial, Helvetica, sans-serif", serif: "Georgia, 'Times New Roman', serif", verdana: "Verdana, Geneva, sans-serif" };
/** What a line is, so that it becomes the right link. */
export function linkFor(l) {
  if (/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(l)) return `mailto:${l}`;
  if (/^[+(\d][\d\s()./-]{5,}$/.test(l)) return `tel:${l.replace(/[^\d+]/g, "")}`;
  if (/^https?:\/\/[^\s"<>]+$/i.test(l)) return l;
  if (/^(www\.)?[\w-]+(\.[\w-]+)*\.[a-z]{2,}(\/[^\s"<>]*)?$/i.test(l)) return `https://${l}`;
  return null;
}
export function signatureHtml(v) {
  const tone = hexOf(v.color), font = FONTS[v.font], base = `font-family:${font};font-size:14px;line-height:1.5;color:#333333`, rows = v.contact.split("\n").map((l) => l.trim()).filter(Boolean);
  const item = (l) => { const to = linkFor(l); return to ? `<a href="${esc(to)}" style="color:${v.design === "plain" ? "#333333" : tone};text-decoration:none">${esc(l.replace(/^https?:\/\//i, ""))}</a>` : esc(l); };
  const name = `<div style="font-size:17px;font-weight:bold;color:#111111">${esc(v.name)}</div>`, by = [v.role, v.company].filter((s) => s.trim()).map(esc).join(v.design === "plain" ? ", " : " &middot; ");
  const role = by ? `<div style="color:#666666">${by}</div>` : "", foot = v.foot.trim() ? `<div style="font-size:12px;color:#777777;padding-top:10px">${esc(v.foot).replace(/\n/g, "<br>")}</div>` : "";
  const list = v.design === "row" ? `<div style="padding-top:8px">${rows.map(item).join(' <span style="color:#bbbbbb">&nbsp;|&nbsp;</span> ')}</div>` : `<div style="padding-top:8px">${rows.map((l) => `<div>${item(l)}</div>`).join("")}</div>`;
  const inner = v.design === "bar" ? `<td style="border-left:3px solid ${tone};padding:2px 0 2px 16px;${base}">${name}${role}${list}</td>` : v.design === "row" ? `<td style="border-top:3px solid ${tone};padding:12px 0 0 0;${base}">${name}${role}${list}</td>` : `<td style="padding:0;${base}">${name}${role}${list}</td>`;
  return `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr>${inner}</tr></table>${foot ? `<div style="font-family:${font}">${foot}</div>` : ""}`;
}
const plainText = (v) => ["-- ", v.name, [v.role, v.company].filter(Boolean).join(", "), v.contact, v.foot].filter((s) => s.trim() || s === "-- ").join("\n");

const fields = [
  { id: "name", label: "Name", type: "text", default: "Robin Example" }, { id: "role", label: "What you do", type: "text", default: "Furniture maker" }, { id: "company", label: "Company", type: "text", default: "Northlight Studio" },
  { id: "contact", label: "Contact, one on each line", hint: "Mail addresses, phone numbers and websites become links.", type: "area", rows: 4, default: "+44 0000 000000\nrobin@northlight.example\nnorthlight.example" },
  { id: "foot", label: "Small print", type: "area", rows: 2, default: "12 Example Street, London E1 0AA" },
  { id: "design", label: "Design", type: "choice", options: [["bar", "Bar"], ["row", "Line"], ["plain", "Plain"]], wide: true }, { id: "color", label: "Colour", type: "color", default: "#0f766e" }, { id: "font", label: "Letters", type: "choice", options: [["sans", "Arial"], ["serif", "Georgia"], ["verdana", "Verdana"]] },
];
export const emailSignature = {
  kind: "page", fields,
  Page({ work }) {
    const { values } = work.state, [dark, setDark] = useState(false), [done, setDone] = useState(false);
    const html = useMemo(() => signatureHtml(values), [values]);
    const copy = async () => {
      try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([plainText(values)], { type: "text/plain" }) })]); setDone(true); setTimeout(() => setDone(false), 1600); } catch { notice.error("The browser did not allow copying. Use the HTML button and paste the code instead."); }
    };
    return (
      <div className="tl-bench" data-form>
        <div className="tl-panel"><Fields fields={fields} values={values} onChange={(v) => work.set({ values: v })} /></div>
        <div className="tl-panel">
          <div className="bz-mail" data-dark={dark || undefined}>
            <p>Dear Ada,</p><p>the shelves are finished and can be picked up from Monday.</p>
            <iframe title="Your signature" sandbox="" srcDoc={`<!doctype html><meta charset="utf-8"><style>body{margin:0;${dark ? "filter:invert(.92) hue-rotate(180deg);" : ""}}</style>${html}`} />
          </div>
          <Fields fields={[{ id: "dark", label: "See it in a dark mail program", type: "switch" }]} values={{ dark }} onChange={(v) => setDark(v.dark)} />
          <div className="tl-actions">
            <Button variant="primary" className="!min-h-[48px] !px-5" onClick={copy} icon={done ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />}>{done ? "Copied" : "Copy the signature"}</Button>
            <CopyButton text={html} label="HTML" />
            <SaveButton variant="secondary" label="File" name="signature.html" blob={() => new Blob([html], { type: "text/html" })} />
          </div>
          <p className="tl-hint">Copy it, open the settings of your mail program, find Signature and paste. There is no picture in it on purpose: many mail programs hide pictures or add them as attachments.</p>
        </div>
      </div>
    );
  },
};
