// What every page can read about a visitor, without asking.
import { useEffect, useState } from "react";
import { CopyButton } from "../../parts/actions";
import Note from "../../parts/Note";
import { hashOf, hex } from "./hashes.js";
import "./privacy.css";

const yes = (b) => (b ? "yes" : "no"), wants = (q) => matchMedia(q).matches;
const systemOf = (ua) => (/Windows NT 10/.test(ua) ? "Windows 10 or 11" : /Windows/.test(ua) ? "Windows" : /iPhone|iPad/.test(ua) ? "iOS" : /Android ([\d.]+)/.test(ua) ? `Android ${/Android ([\d.]+)/.exec(ua)[1]}` : /CrOS/.test(ua) ? "ChromeOS" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "not known");
const browserOf = (ua) => { for (const [n, r] of [["Edge", /Edg\/(\d+)/], ["Opera", /OPR\/(\d+)/], ["Samsung Internet", /SamsungBrowser\/(\d+)/], ["Firefox", /Firefox\/(\d+)/], ["Firefox", /FxiOS\/(\d+)/], ["Chrome", /CriOS\/(\d+)/], ["Chrome", /Chrome\/(\d+)/], ["Safari", /Version\/([\d.]+).*Safari/]]) { const m = r.exec(ua); if (m) return `${n} ${m[1]}`; } return "not known"; };
const FONTS = ["Arial", "Arial Black", "Bahnschrift", "Calibri", "Cambria", "Candara", "Consolas", "Constantia", "Corbel", "Ebrima", "Gabriola", "Georgia", "Impact", "Nirmala UI", "Segoe UI", "Tahoma", "Verdana", "Avenir", "Futura", "Geneva", "Gill Sans", "Helvetica Neue", "Hoefler Text", "Menlo", "Monaco", "Optima", "Palatino", "Ubuntu", "DejaVu Sans", "Liberation Sans", "Noto Sans", "Roboto", "Cantarell", "Fira Sans", "Comic Sans MS", "Times New Roman", "Trebuchet MS", "Franklin Gothic Medium", "MS Gothic", "Meiryo", "Malgun Gothic", "Microsoft YaHei"];

function drawing() {
  const c = document.createElement("canvas"); c.width = 260; c.height = 60; const g = c.getContext("2d");
  g.textBaseline = "top"; g.font = "17px Arial"; g.fillStyle = "#f60"; g.fillRect(120, 4, 70, 30); g.fillStyle = "#069"; g.fillText("Quick brown fox, 1234 ∑ √", 4, 12); g.fillStyle = "rgba(90, 200, 0, 0.7)"; g.font = "italic 21px Georgia"; g.fillText("lazy dog", 90, 30); g.beginPath(); g.arc(30, 40, 14, 0, 7); g.fill();
  return hex(hashOf("sha256", new TextEncoder().encode(c.toDataURL()))).slice(0, 16);
}
function graphics() { const gl = document.createElement("canvas").getContext("webgl"); if (!gl) return null; const e = gl.getExtension("WEBGL_debug_renderer_info"), name = gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER); gl.getExtension("WEBGL_lose_context")?.loseContext(); return String(name).replace(/^ANGLE \((.*)\)$/, "$1"); }
function fonts() { const g = document.createElement("canvas").getContext("2d"), long = (f) => { g.font = `72px ${f}`; return g.measureText("mmmmmmmmmmlliWQ@#1").width; }; const base = [long("monospace"), long("serif")]; return FONTS.filter((f) => ["monospace", "serif"].some((b, i) => long(`"${f}", ${b}`) !== base[i])); }

async function collect() {
  const n = navigator, ua = n.userAgent, s = screen, zone = Intl.DateTimeFormat().resolvedOptions(), safe = (f) => { try { return f(); } catch { return null; } };
  const guess = await n.storage?.estimate?.().catch(() => null), battery = await n.getBattery?.().catch(() => null), have = safe(fonts) ?? [];
  // the more unusual, the more it tells
  return [
    ["Your browser and device", [
      ["Browser", browserOf(ua)], ["System", systemOf(ua)], ["Processor", n.hardwareConcurrency ? `${n.hardwareConcurrency} threads` : ""], ["Memory", n.deviceMemory ? `${n.deviceMemory >= 8 ? "8 GB or more" : `about ${n.deviceMemory} GB`}` : ""], ["Graphics", safe(graphics)],
      ["Finger or mouse", `${n.maxTouchPoints ? `touch with ${n.maxTouchPoints} finger${n.maxTouchPoints === 1 ? "" : "s"}` : "no touch"}, ${wants("(pointer: fine)") ? "mouse" : "no mouse"}`], ["Battery", battery ? `${Math.round(battery.level * 100)}%, ${battery.charging ? "charging" : "not charging"}` : ""], ["Full name of the browser", ua],
    ]],
    ["Your screen", [["Screen", `${s.width} × ${s.height}, ${Math.round(devicePixelRatio * 100) / 100} pixel${devicePixelRatio === 1 ? "" : "s"} for one`], ["Window", `${innerWidth} × ${innerHeight}`], ["Colours", `${s.colorDepth} bits${wants("(color-gamut: p3)") ? ", wide range" : ""}${wants("(dynamic-range: high)") ? ", HDR" : ""}`], ["Room without the task bar", `${s.availWidth} × ${s.availHeight}`]]],
    ["Your place and habits", [
      ["Languages", (n.languages ?? [n.language]).join(", ")], ["Time zone", `${zone.timeZone} (${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })})`], ["Dark pages", yes(wants("(prefers-color-scheme: dark)"))], ["Less motion", yes(wants("(prefers-reduced-motion: reduce)"))], ["More contrast", yes(wants("(prefers-contrast: more)"))],
      ["Connection", n.connection?.effectiveType ? `like ${n.connection.effectiveType.toUpperCase()}, about ${n.connection.downlink} Mbit/s${n.connection.saveData ? ", saving data" : ""}` : ""], ["Asked not to be followed", n.globalPrivacyControl ? "yes" : n.doNotTrack === "1" ? "yes, but few pages listen" : "no"], ["Pages open before in this tab", String(history.length)],
    ]],
    ["What makes you stand out", [["Drawing", safe(drawing), "every device draws the same picture a little differently"], ["Fonts", have.length ? `${have.length} of ${FONTS.length} tried: ${have.slice(0, 12).join(", ")}${have.length > 12 ? " …" : ""}` : "", "programs you installed bring their own"], ["Room for pages", guess?.quota ? `${(guess.quota / 1e9).toFixed(0)} GB` : "", "says something about your disk"], ["Cookies", yes(n.cookieEnabled)]]],
  ].map(([t, rows]) => [t, rows.filter((r) => r[1])]);
}

function Page() {
  const [parts, setParts] = useState(null);
  useEffect(() => { let here = true; const look = () => collect().then((p) => here && setParts(p)); look(); let id; const later = () => { clearTimeout(id); id = setTimeout(look, 250); }; addEventListener("resize", later); return () => { here = false; clearTimeout(id); removeEventListener("resize", later); }; }, []);
  if (!parts) return <div className="tl-panel" aria-busy="true"><p className="tl-hint">Looking…</p></div>;
  return (
    <div className="grid gap-4">
      <div className="dt-tells">
        {parts.map(([title, rows]) => (
          <section key={title} className="tl-panel" aria-label={title}>
            <h2 className="tl-label mb-2">{title}</h2>
            <dl className="dt-values">{rows.map(([k, v, why]) => <div key={k}><dt>{k}{why && <small>{why}</small>}</dt><dd>{v}</dd></div>)}</dl>
          </section>
        ))}
      </div>
      <div className="tl-panel">
        <Note>Every page you open can read all this without asking, and together it is often enough to know you again without a cookie. This page only shows it and keeps nothing. Your address on the internet is not here, because only a server can see it.</Note>
        <div className="tl-actions mt-4"><CopyButton text={() => parts.map(([t, rows]) => `${t}\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}`).join("\n\n")} label="Copy for a support request" /></div>
      </div>
    </div>
  );
}
export const browserInfo = { kind: "page", start: {}, Page };
