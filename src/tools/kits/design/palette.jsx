// Many colours: palettes, shades, from words, for charts, and a dark theme.
import { useEffect, useMemo } from "react";
import { ArrowLeft, ArrowRight, Copy, Lock, LockOpen, Minus, Plus } from "lucide-react";
import { Button } from "../../../components/ui";
import { copyText } from "../../parts/actions";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { canvas, toBlob } from "../../parts/pictures.js";
import { problem } from "../../problem.js";
import { hex, inkOn, nearestNames, readColor, safe, shades, toOklch, write, contrast } from "./color.js";
import { between } from "./drag";
import { KNOWN_WORDS, RULES, forCharts, fromWords, hueOfGreys, jobOf, makePalette, toDark, weakestStep } from "./harmony.js";
import { GoOn, Group, studio, withColor } from "./studio";

const nameFor = (c) => nearestNames(readColor(c), 1)[0][0];
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "color";
/** The colours as a picture: large fields with their codes. */
export async function palettePng(colors, title) {
  const c = canvas(1600, 1000), x = c.getContext("2d"), w = 1600 / colors.length;
  colors.forEach((v, i) => {
    x.fillStyle = v; x.fillRect(Math.floor(i * w), 0, Math.ceil(w) + 1, 1000);
    x.fillStyle = inkOn(readColor(v)); x.font = "600 34px 'Work Sans', Arial, sans-serif"; x.textBaseline = "alphabetic";
    x.save(); x.translate(i * w + 28, 960); if (w < 190) { x.translate(24, 0); x.rotate(-Math.PI / 2); } x.fillText(v.toUpperCase(), 0, 0); x.font = "400 24px 'Work Sans', Arial, sans-serif"; if (w >= 190) x.fillText(nameFor(v), 0, -46, w - 48); x.restore();
  });
  if (title) { x.fillStyle = inkOn(readColor(colors[0])); x.font = "650 44px 'Work Sans', Arial, sans-serif"; x.fillText(title, 28, 74); }
  return toBlob(c);
}
const paletteSvg = (colors) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${colors.length * 100} 100">\n${colors.map((c, i) => `  <rect x="${i * 100}" width="100" height="100" fill="${c}"/>`).join("\n")}\n</svg>`;
const unique = (names) => { const seen = {}; return names.map((n) => { seen[n] = (seen[n] ?? 0) + 1; return seen[n] > 1 ? `${n}-${seen[n]}` : n; }); };
function codeOf(colors) {
  const names = unique(colors.map((c) => slug(nameFor(c))));
  return [
    ["CSS", `:root {\n${colors.map((c, i) => `  --${names[i]}: ${c};`).join("\n")}\n}`], ["List", colors.join("\n")],
    ["JSON", JSON.stringify(Object.fromEntries(colors.map((c, i) => [names[i], c])), null, 2)], ["Tailwind", `@theme {\n${colors.map((c, i) => `  --color-${names[i]}: ${c};`).join("\n")}\n}`],
    ["OKLCH", colors.map((c) => write(readColor(c), "oklch")).join("\n")], ["SVG", paletteSvg(colors)],
  ];
}
const paletteSaves = (colors, name) => [["PNG", `${name}.png`, () => palettePng(colors)], ["SVG", `${name}.svg`, async () => new Blob([paletteSvg(colors)], { type: "image/svg+xml" })]];

/** A poster, a card and a chart in these colours. */
function Scene({ colors }) {
  const by = [...colors].sort((a, b) => toOklch(readColor(a))[0] - toOklch(readColor(b))[0]), dark = by[0], pale = by.at(-1);
  const loud = [...colors].sort((a, b) => toOklch(readColor(b))[1] - toOklch(readColor(a))[1]), one = loud[0], two = loud[1] ?? one, three = loud[2] ?? two;
  const ink = (c) => inkOn(readColor(c));
  return (
    <div className="ds-scene" aria-hidden data-preview>
      <div style={{ background: one, color: ink(one) }}><b>Open air</b><span>Six evenings in the park</span><i style={{ background: two }} /><i style={{ background: three }} /><i style={{ background: pale }} /></div>
      <div style={{ background: pale, color: ink(pale) }}><i style={{ background: `linear-gradient(120deg, ${one}, ${two})` }} /><b style={{ color: contrast(readColor(dark), readColor(pale)) > 3 ? dark : undefined }}>A quiet corner</b><span>Two rooms, one large window and a table for six.</span><em style={{ background: dark, color: ink(dark) }}>Book it</em></div>
      <div style={{ background: dark, color: ink(dark) }}><b>This week</b><span className="ds-scene-bars">{[42, 66, 51, 88, 73, 95, 60].map((h, i) => <i key={i} style={{ height: `${h}%`, background: [one, two, three][i % 3] }} />)}</span></div>
    </div>
  );
}

// ── Palette ────────────────────────────────────────────────────
const again = (s) => ({ colors: makePalette({ many: s.colors.length, rule: s.rule, keep: s.colors.map((c, i) => (s.kept.includes(i) ? c : null)) }) });
export const colorPalette = studio({
  start: { colors: ["#1c2541", "#fdf0dc", "#ef6f5e", "#f4b544", "#3a8d8b"], kept: [], rule: "free", base: "" },
  allow: { rule: RULES.map((r) => r[0]) },
  arrive: (asked, start) => { const base = readColor(asked.base); const own = asked.colors?.map(readColor).filter(Boolean).map((c) => hex({ ...c, a: 1 })).slice(0, 10) ?? []; return own.length ? { colors: own, kept: [] } : asked.colors ? { colors: start.colors, kept: [] } : base ? { colors: makePalette({ many: 5, rule: "split", base: hex({ ...base, a: 1 }) }), kept: [2], rule: "split" } : {}; },
  flow: true,
  Stage: ({ s, set, jump }) => {
    const { colors, kept } = s;
    useEffect(() => {
      const key = (e) => { if (e.code === "Space" && !e.target.closest?.("input, textarea, button, a, select, [role=slider]")) { e.preventDefault(); jump(again(s)); } };
      window.addEventListener("keydown", key);
      return () => window.removeEventListener("keydown", key);
    }, [s, jump]);
    const move = (i, k) => { const l = [...colors]; [l[i], l[k]] = [l[k], l[i]]; set({ colors: l, kept: kept.map((x) => (x === i ? k : x === k ? i : x)) }); };
    return (
      <div className="ds-columns ds-ease" data-out>
        {colors.map((c, i) => {
          const held = kept.includes(i);
          return (
            <div key={i} style={{ background: c, color: inkOn(readColor(c)) }}>
              <span className="ds-col-tools">
                <Button variant="bare" aria-pressed={held} aria-label={held ? `Let ${c} go` : `Keep ${c}`} title={held ? "Kept" : "Keep it"} onClick={() => set({ kept: held ? kept.filter((k) => k !== i) : [...kept, i] })}>{held ? <Lock size={18} aria-hidden /> : <LockOpen size={18} aria-hidden />}</Button>
                <Button variant="bare" aria-label={`Copy ${c}`} title="Copy" onClick={() => copyText(c)}><Copy size={17} aria-hidden /></Button>
                {i > 0 && <Button variant="bare" aria-label={`Move ${c} to the left`} title="To the left" onClick={() => move(i, i - 1)} className="ds-col-move"><ArrowLeft size={17} aria-hidden /></Button>}
                {i < colors.length - 1 && <Button variant="bare" aria-label={`Move ${c} to the right`} title="To the right" onClick={() => move(i, i + 1)} className="ds-col-move"><ArrowRight size={17} aria-hidden /></Button>}
              </span>
              <label><b>{c}</b><small>{nameFor(c)}</small><input type="color" value={c} aria-label={`Change ${c}`} onChange={(e) => set({ colors: colors.map((x, k) => (k === i ? e.target.value : x)), kept: held ? kept : [...kept, i] })} /></label>
            </div>
          );
        })}
      </div>
    );
  },
  Under: ({ s }) => <div className="ds-group"><Scene colors={s.colors} /><GoOn links={[[`/tools/color-pairs?colors=${encodeURIComponent(s.colors.join(","))}`, "Which of them can be read"], [`/tools/color-blindness?colors=${encodeURIComponent(s.colors.join(","))}`, "Seen by other eyes"], ...withColor(s.colors.at(2) ?? s.colors[0]).slice(0, 1)]} /></div>,
  Controls: ({ s, set, jump }) => {
    const n = s.colors.length;
    return (
      <>
        <Button variant="primary" className="!min-h-[50px]" onClick={() => jump(again(s))}>New colours</Button>
        <p className="tl-hint">The space bar does the same. Colours with a closed lock stay.</p>
        <Fields values={s} onChange={(v) => { jump({ ...v, ...makeWith(v, v.rule) }); }} fields={[{ id: "rule", label: "How they fit together", type: "choice", options: RULES }]} />
        <Group title="How many" end={<span className="ds-row"><Button variant="subtle" disabled={n < 3} aria-label="One less" onClick={() => set({ colors: s.colors.slice(0, -1), kept: s.kept.filter((k) => k < n - 1) })} icon={<Minus size={18} aria-hidden />} /><b>{n}</b><Button variant="subtle" disabled={n > 7} aria-label="One more" onClick={() => set({ colors: [...s.colors, makePalette({ many: n + 1, rule: s.rule, keep: s.colors })[n]] })} icon={<Plus size={18} aria-hidden />} /></span>} />
      </>
    );
  },
  code: (s) => codeOf(s.colors), saves: (s) => paletteSaves(s.colors, "palette"),
  titleOf: (s) => s.colors.join(" "),
});
const makeWith = (s, rule) => ({ colors: makePalette({ many: s.colors.length, rule, keep: s.colors.map((c, i) => (s.kept.includes(i) ? c : null)), base: s.kept.length ? undefined : s.colors[2] }) });

// ── Shades ─────────────────────────────────────────────────────
const BIT = { hex: (c) => hex(c), oklch: (c) => write(c, "oklch"), hsl: (c) => write(c, "hsl") };
export const colorShades = studio({
  start: { color: "#e2662f", name: "brand", exact: true, shift: 0, chroma: 100, as: "hex" },
  Stage: ({ s }) => {
    const list = shades(readColor(s.color) ?? readColor("#808080"), s);
    return (
      <div className="ds-shades ds-ease" data-out>
        {list.map(({ step, color, own }) => { const h = hex(color); return <Button key={step} variant="bare" aria-label={`Copy ${step}, ${h}`} style={{ background: h, color: inkOn(color) }} onClick={() => copyText(BIT[s.as](color))} data-own={own || undefined}><b>{step}</b><span>{h.slice(1)}</span></Button>; })}
      </div>
    );
  },
  Under: ({ s }) => {
    const l = Object.fromEntries(shades(readColor(s.color) ?? readColor("#808080"), s).map((x) => [x.step, hex(x.color)]));
    return (
      <div className="ds-group">
        <div className="ds-uses" aria-hidden data-preview>{[[l[50], l[900], l[600], l[100], l[700], l[200]], [l[950], l[50], l[400], l[900], l[300], l[800]]].map(([bg, text, strong, soft, softText, line], i) => (
          <div key={i} style={{ background: bg, color: text }}>
            <span style={{ background: soft, color: softText }}>New</span><b>{i ? "On dark" : "On light"}</b><p style={{ color: softText }}>Headings, buttons, badges and lines from the same eleven steps.</p>
            <div><em style={{ background: strong, color: inkOn(readColor(strong)) }}>Go on</em><em style={{ boxShadow: `inset 0 0 0 1.5px ${line}`, color: softText }}>Later</em></div>
          </div>
        ))}</div>
        <GoOn links={withColor(safe(s.color).slice(0, 7)).slice(1)} />
      </div>
    );
  },
  Controls: ({ s }) => (readColor(s.color)
    ? <div className="ds-ramp" aria-hidden>{shades(readColor(s.color), s).map((x) => <i key={x.step} style={{ background: hex(x.color) }} />)}</div> // on a phone the large ones are out of sight by the time the sliders come
    : <Note kind="error">That is not a colour I know. Write it like #ff8800 or rgb(255 136 0).</Note>),
  fields: [
    { id: "color", label: "Your colour", type: "color", wide: true }, { id: "name", label: "Its name in the code", type: "text", wide: true }, { id: "exact", label: "Your colour is one of the steps", type: "switch" },
    { id: "chroma", label: "How vivid", type: "slider", min: 20, max: 160, unit: "%" }, { id: "shift", label: "Hue turns from light to dark", type: "slider", min: -40, max: 40, unit: "°" }, { id: "as", label: "Written as", type: "choice", options: [["hex", "HEX"], ["oklch", "OKLCH"], ["hsl", "HSL"]] },
  ],
  code: (s) => {
    const list = shades(readColor(s.color) ?? problem("Write your colour like #ff8800 or rgb(255 136 0)."), s), n = slug(s.name), v = BIT[s.as];
    return [["Tailwind 4", `@theme {\n${list.map((x) => `  --color-${n}-${x.step}: ${v(x.color)};`).join("\n")}\n}`], ["Tailwind 3", `colors: {\n  "${n}": {\n${list.map((x) => `    ${x.step}: "${v(x.color)}",`).join("\n")}\n  },\n}`], ["CSS", `:root {\n${list.map((x) => `  --${n}-${x.step}: ${v(x.color)};`).join("\n")}\n}`], ["SCSS", list.map((x) => `$${n}-${x.step}: ${v(x.color)};`).join("\n")], ["JSON", JSON.stringify({ [n]: Object.fromEntries(list.map((x) => [x.step, { $type: "color", $value: v(x.color) }])) }, null, 2)]];
  },
  saves: (s) => paletteSaves(shades(readColor(s.color) ?? readColor("#808080"), s).map((x) => hex(x.color)), `${slug(s.name)}-shades`),
  surprise: () => ({ color: hex(shades(readColor(makePalette({ many: 3, rule: "mono" })[2]))[5].color) }),
  titleOf: (s) => `${s.name} ${s.color}`,
});

// ── Words ──────────────────────────────────────────────────────
const wordsOf = (s) => fromWords(s.text, s.many);
export const paletteFromWords = studio({
  start: { text: "autumn forest coffee", many: 5 },
  Stage: ({ s }) => {
    const { colors } = wordsOf(s);
    if (!colors.length) return <p className="tl-nothing">Write a few words: a place, a season, something to eat, a mood.</p>;
    return (
      <div className="ds-words ds-ease" data-out>
        <p style={{ color: contrast(readColor(colors[0]), readColor(colors.at(-1))) > 3 ? colors.at(-1) : inkOn(readColor(colors[0])), background: colors[0] }}>{s.text}</p>
        <div>{colors.slice(1).map((c) => <Button key={c} variant="bare" aria-label={`Copy ${c}`} style={{ background: c, color: inkOn(readColor(c)) }} onClick={() => copyText(c)}>{c}</Button>)}</div>
      </div>
    );
  },
  Controls: ({ s, jump }) => {
    const { gave } = wordsOf(s), odd = gave.filter((g) => !g.known);
    return (
      <Group title={gave.length ? "What each word gave" : "Try one"}>
        {gave.map((g) => <div key={g.word} className="ds-gave"><span>{g.word}</span><i aria-hidden>{g.colors.map((c) => <b key={c} style={{ background: c }} />)}</i></div>)}
        {odd.length > 0 && <p className="tl-hint">{odd.map((g) => `“${g.word}”`).join(" and ")} {odd.length > 1 ? "are" : "is"} not among my {KNOWN_WORDS.length} words, so the letters chose the colour. It stays the same every time.</p>}
        <div className="tl-chips">{["sunset ocean", "vintage jazz", "peach garden", "neon tokyo night"].map((t) => <Button key={t} className="!min-h-[44px]" onClick={() => jump({ text: t })}>{t}</Button>)}</div>
      </Group>
    );
  },
  fields: [{ id: "text", label: "Your words", type: "text", wide: true }, { id: "many", label: "Colours", type: "slider", min: 3, max: 8 }],
  Under: ({ s }) => { const { colors } = wordsOf(s); return colors.length > 0 && <div className="ds-group"><Scene colors={colors} /><GoOn links={[[`/tools/color-palette?colors=${encodeURIComponent(colors.join(","))}`, "Go on in the palette maker"]]} /></div>; },
  surprise: (s) => ({ text: Array.from({ length: 2 + Math.floor(Math.random() * 2) }, () => KNOWN_WORDS[Math.floor(Math.random() * KNOWN_WORDS.length)]).join(" "), many: s.many }),
  code: (s) => { const { colors } = wordsOf(s); return colors.length ? codeOf(colors) : problem("Write a few words, for example sunset ocean."); },
  saves: (s) => { const { colors } = wordsOf(s); return colors.length ? [["PNG", `${slug(s.text)}.png`, () => palettePng(colors, s.text)]] : []; },
  titleOf: (s) => s.text,
});

// ── Charts ─────────────────────────────────────────────────────
const chartColors0 = (s) => forCharts({ kind: s.kind, many: s.many, hue: s.hue, dark: s.back === "dark" });
const LINES = [[20, 34, 30, 48, 55, 70], [55, 50, 58, 52, 60, 57], [70, 62, 48, 40, 36, 22], [10, 16, 26, 24, 38, 46], [42, 38, 44, 60, 66, 82], [84, 80, 76, 78, 72, 69], [30, 26, 20, 16, 14, 9], [62, 70, 66, 74, 84, 90]];
export const chartColors = studio({
  start: { kind: "groups", many: 6, hue: 255, back: "light" },
  Stage: ({ s }) => {
    const colors = chartColors0(s), dark = s.back === "dark", bg = dark ? "#14151b" : "#ffffff", ink = dark ? "#c9cad4" : "#4a4a57", n = colors.length;
    const groups = s.kind === "groups";
    return (
      <div className="ds-ease" data-out style={{ position: "absolute", inset: 0, background: bg, color: ink, padding: "clamp(0.8rem, 3cqw, 1.5rem)" }}>
        <svg viewBox="0 0 640 360" style={{ width: "100%", height: "100%" }} role="img" aria-label={`Charts in ${n} colours`}>
          <g transform="translate(0 0)">{colors.map((c, i) => { const w = 300 / n, h = groups ? [130, 96, 148, 74, 112, 60, 122, 88][i] : 40 + (110 * (s.kind === "both" ? Math.abs(i / (n - 1 || 1) - 0.5) * 2 : i / (n - 1 || 1))); return <g key={i}><rect x={i * w + 4} y={160 - h} width={w - 8} height={h} rx="5" fill={c} /></g>; })}<path d="M0 160.500H304" stroke={ink} opacity=".35" /></g>
          {groups ? <g transform="translate(352 6)">{colors.map((c, i) => <path key={i} d={LINES[i].map((y, k) => `${k ? "L" : "M"}${k * 57} ${152 - y * 1.55}`).join("")} fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />)}</g>
            : <g transform="translate(344 4)">{Array.from({ length: 70 }, (_, i) => { const x = i % 10, y = Math.floor(i / 10), v = (Math.sin(x / 2.1 + y / 3) + Math.cos(y / 1.7 - x / 4) + 2) / 4; return <rect key={i} x={x * 29.6} y={y * 22.4} width="26.6" height="19.4" rx="4" fill={colors[between(Math.floor(v * n), 0, n - 1)]} />; })}</g>}
          <g transform="translate(0 200)">{colors.map((c, i) => <g key={i} transform={`translate(${i * (640 / n)} 0)`}><rect width={640 / n - 10} height="96" rx="12" fill={c} /><text x="0" y="122" fontSize="17" fill={ink} fontFamily="var(--font-mono)">{n < 8 ? c : c.slice(1)}</text></g>)}</g>
        </svg>
      </div>
    );
  },
  Controls: ({ s }) => {
    const { least } = weakestStep(chartColors0(s));
    return <p className="ds-say">{s.kind === "groups" ? <>The two closest are <b>{least.toFixed(0)}</b> apart (ΔE), also for red, green and blue blindness. {least > 14 ? "Easy to tell apart." : least > 9 ? "Fine, with a legend beside it." : "That is close: label the lines, or use fewer."}</> : s.kind === "low" ? "Equal steps in lightness, so it still reads in black and white." : "Light in the middle, two hues at the ends that colour-blind people can tell apart."}</p>;
  },
  fields: (s) => [{ id: "kind", label: "What it shows", type: "choice", options: [["groups", "Groups"], ["low", "Low to high"], ["both", "Two ways"]] }, { id: "many", label: "Colours", type: "slider", min: 3, max: s.kind === "groups" ? 8 : 11 }, { id: "hue", label: "Start hue", type: "slider", min: 0, max: 359, unit: "°" }, { id: "back", label: "On a page that is", type: "choice", options: [["light", "Light"], ["dark", "Dark"]] }],
  surprise: () => ({ hue: Math.floor(Math.random() * 360) }),
  code: (s) => { const c = chartColors0({ ...s, many: s.kind === "groups" ? Math.min(8, s.many) : s.many }); return [["JSON", JSON.stringify(c)], ["CSS", `:root {\n${c.map((v, i) => `  --chart-${i + 1}: ${v};`).join("\n")}\n}`], ["Python", `COLORS = [${c.map((v) => `"${v}"`).join(", ")}]`], ["R", `colors <- c(${c.map((v) => `"${v}"`).join(", ")})`]]; },
  saves: (s) => paletteSaves(chartColors0(s), "chart-colors"),
  titleOf: (s) => `${s.many} colours`,
});

// ── Dark theme ─────────────────────────────────────────────────
const LIGHT = "background: #faf7f2\ncard: #ffffff\nfield: #f0ebe2\nborder: #ddd5c8\ntext: #2a2118\ntext-soft: #756a5c\nprimary: #c2410c\nhighlight: #fde7d3\nsuccess: #15803d";
function themeOf(text) {
  const out = [];
  for (const line of text.split("\n")) {
    const m = /^\s*(?:--|\$)?([\w-]+)\s*[:=]\s*["']?([^;"']+?)["']?\s*[;,]?\s*$/.exec(line), v = m && readColor(m[2]);
    if (v) out.push({ name: m[1], light: hex({ ...v, a: 1 }) });
  }
  return out.slice(0, 40).map((t) => ({ ...t, job: jobOf(t.name, t.light) }));
}
const both = (s) => { const list = themeOf(s.text), hue = hueOfGreys(list.map((t) => t.light)); return list.map((t) => ({ ...t, dark: toDark(t.light, t.job, { ...s, hue }) })); };
function Mock({ list, side }) {
  const of = (job, other) => (list.find((t) => t.job === job) ?? list.find((t) => t.job === other))?.[side], bg = of("back", "card") ?? (side === "dark" ? "#16161a" : "#ffffff"), card = of("card", "back") ?? bg, field = of("field", "card") ?? card, line = of("line", "field") ?? field, text = of("text", "soft") ?? inkOn(readColor(bg)), soft = of("soft", "text") ?? text, main = of("accent", "text") ?? text, tint = of("tint", "field") ?? field;
  return (
    <div className="ds-mock" style={{ background: bg, color: text }}>
      <div style={{ borderBottom: `1px solid ${line}` }}><i style={{ background: main }} /><b>Harbour</b><span style={{ color: soft }}>Boats</span><span style={{ color: soft }}>Prices</span></div>
      <section style={{ background: card, border: `1px solid ${line}` }}>
        <em style={{ background: tint, color: main }}>Free on Saturday</em><b>A small sailing boat</b><p style={{ color: soft }}>For four people, with a cabin and a stove for coffee.</p>
        <div><span style={{ background: field, color: soft }}>Your name</span><strong style={{ background: main, color: inkOn(readColor(main)) }}>Ask for it</strong></div>
      </section>
    </div>
  );
}
export const darkTheme = studio({
  start: { text: LIGHT, deep: 17, tint: 100, lift: 100 },
  Stage: ({ s }) => { const list = both(s); return <div className="ds-mocks" aria-hidden data-out><Mock list={list} side="light" /><Mock list={list} side="dark" /></div>; },
  Under: ({ s }) => { const list = both(s); return <ul className="ds-turns">{list.map((t, i) => <li key={i}><span>{t.name}</span><i style={{ background: t.light }} /><code>{t.light}</code><ArrowRight size={15} aria-hidden /><i style={{ background: t.dark }} /><code>{t.dark}</code></li>)}</ul>; },
  Controls: ({ s }) => {
    const list = useMemo(() => both(s), [s]), bg = list.find((t) => t.job === "back") ?? list.find((t) => t.job === "card"), text = list.find((t) => t.job === "text"), soft = list.find((t) => t.job === "soft");
    if (!list.length) return <Note kind="error">Write one colour per line with its name, for example background: #ffffff.</Note>;
    const r = (t) => (t && bg ? contrast(readColor(t.dark), readColor(bg.dark)) : null), a = r(text), b = r(soft);
    return a && <p className="ds-say">Text on the dark page has <b>{a.toFixed(1)} to 1</b>{b ? <>, the soft text <b>{b.toFixed(1)} to 1</b></> : null}. {Math.min(a, b ?? 99) >= 4.5 ? "Both can be read well." : "Give the soft text more contrast in your light theme."}</p>;
  },
  fields: [{ id: "text", label: "Your light colours", type: "area", rows: 9, hint: "One per line: name, colon, colour. CSS variables work as they are." }, { id: "deep", label: "How dark the page is", type: "slider", min: 8, max: 28, unit: "%" }, { id: "tint", label: "Tint of the greys", type: "slider", min: 0, max: 250, unit: "%" }, { id: "lift", label: "Brighter accents", type: "slider", min: 0, max: 150, unit: "%" }],
  code: (s) => {
    const list = both(s);
    if (!list.length) problem("Write one colour per line with its name, for example background: #ffffff.");
    const block = (side, pad = "  ") => list.map((t) => `${pad}--${t.name}: ${t[side]};`).join("\n");
    return [["CSS", `:root {\n  color-scheme: light dark;\n${block("light")}\n}\n\n@media (prefers-color-scheme: dark) {\n  :root {\n${block("dark", "    ")}\n  }\n}`], ["By attribute", `:root {\n${block("light")}\n}\n\n[data-theme="dark"] {\n  color-scheme: dark;\n${block("dark")}\n}`], ["light-dark()", `:root {\n  color-scheme: light dark;\n${list.map((t) => `  --${t.name}: light-dark(${t.light}, ${t.dark});`).join("\n")}\n}`]];
  },
  titleOf: (s) => `${themeOf(s.text).length} colours`,
});
