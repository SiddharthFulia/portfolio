// The document editor: invoices, receipts, quotes, orders, delivery notes,
// credit notes and pay statements. What is typed on the left is on the page at
// the right at once, and the PDF is that page.
import { useCallback, useDeferredValue, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUp, CopyPlus, Eraser, Plus, X } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { putWork, setCurrent } from "../../work/device";
import { LAKH } from "../../parts/numbers.js";
import { radioKeys } from "../../parts/radioKeys.js";
import { problem } from "../../problem.js";
import PaperView, { Sheet } from "./PaperView";
import { HERE } from "./paper.js";
import { DATE_STYLES, DESIGNS, KINDS, LANGUAGES, drawDocument, sumsOf, unread, word } from "./paperwork.js";
import { PictureField, SavePages } from "./parts";
import { CURRENCY_OPTIONS, NUMBER_STYLES, amount, placesOf, plainAmount } from "./sums.js";

const day = (add = 0) => { const d = new Date(); d.setDate(d.getDate() + add); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const INKS = [["#1f3a5f", "Navy"], ["#0f766e", "Teal"], ["#15803d", "Green"], ["#b45309", "Amber"], ["#b91c1c", "Red"], ["#a21caf", "Plum"], ["#4338ca", "Indigo"], ["#27272a", "Black"]];
const mine = "Northlight Studio\n12 Example Street\nLondon E1 0AA\nhello@northlight.example", theirs = "Harbour Books Ltd\n7 Sample Quay\nBristol BS1 0AB";
// What is usual where the visitor lives, as far as the browser tells
const HOME = LAKH ? { numbers: "in", currency: "INR", taxName: "GST", rate: "18" } : HERE === "letter" ? { paper: "letter", dates: "usl", taxName: "Sales tax", rate: "8" } : {};
const line = (what = "", qty = "", price = "", more = {}) => ({ what, qty, price, tax: "", off: "", ...more });

const COMMON = () => ({
  title: "", number: "", date: day(), due: "", valid: "", deliver: "", ref: "", method: "", period: "", forInvoice: "", from: mine, to: theirs, ship: "",
  items: [], taxMode: "none", taxName: "VAT", rate: "", split: false, half1: "CGST", half2: "SGST", off: "", offKind: "percent", paid: "", whole: false, inWords: false,
  pay: "", notes: "", foot: "", sign: "", signPic: null, stamp: "", logo: null, design: "clean", color: INKS[0][0], paper: "a4", currency: "", numbers: "en", dates: "long", lang: "en", example: true,
});
const taxed = (items, tax) => items.map((i) => ({ ...i, tax }));
const START = {
  invoice: () => ({ number: "INV-0042", due: day(30), taxMode: "add", rate: "20", items: taxed([line("Website design\nFive pages, two rounds of changes", "1", "1850"), line("Product photos", "12", "24.50"), line("Hosting for a year", "1", "96")], "20"), pay: "Bank transfer to Northlight Studio\nAccount 0000 0000, sort code 00-00-00\nPlease write INV-0042 as the reference.", notes: "Thank you for your order." }),
  receipt: () => ({ number: "R-0107", method: "Card", items: [line("Espresso beans, 1 kg", "2", "18.90"), line("Paper filters", "1", "4.25")], inWords: true, notes: "Thank you. Goods can be returned within 14 days.", design: "till", from: "Corner Coffee\n3 Example Street\nLeeds LS1 0AA", to: "" }),
  quote: () => ({ number: "Q-0018", valid: day(21), taxMode: "add", rate: "20", items: taxed([line("Kitchen fitting\nTaking out the old one included", "3", "320"), line("Oak worktop, 3.2 m", "1", "540"), line("Plumbing", "4", "58")], "20"), notes: "Work can start two weeks after you accept this quote.", design: "band", color: INKS[1][0] }),
  order: () => ({ number: "PO-0231", deliver: day(10), ship: "Northlight Studio\nWarehouse, Gate 2\n30 Example Road\nLondon E1 0AB", items: [line("Packing boxes, 30 x 20 x 15 cm", "250", "0.42"), line("Paper tape", "24", "2.15")], notes: "Please write the order number on the delivery note.", design: "clean", color: INKS[6][0] }),
  delivery: () => ({ number: "DN-0089", ref: "PO-0231", items: [{ ...line("Packing boxes, 30 x 20 x 15 cm", "250"), got: "250" }, { ...line("Paper tape", "24"), got: "18" }], notes: "Six rolls of tape follow next week.", design: "side", color: INKS[3][0] }),
  credit: () => ({ number: "CN-0007", forInvoice: "INV-0042", taxMode: "add", rate: "20", items: taxed([line("Product photos, returned", "2", "24.50")], "20"), notes: "The amount goes back to the account you paid from.", design: "classic", color: INKS[4][0] }),
  pay: () => ({ number: "2026-12", period: new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(new Date()), method: "Bank transfer", to: "Robin Example\nStaff number 14\nDesigner", items: [{ ...line("Basic pay", "", "2850"), side: "earn" }, { ...line("Overtime, 6 hours", "", "148.50"), side: "earn" }, { ...line("Income tax", "", "412.30"), side: "take" }, { ...line("Pension", "", "142.50"), side: "take" }], notes: "A summary for your records. It is not an official payslip.", design: "band", color: INKS[7][0] }),
};
const startOf = (kind) => {
  const s = { ...COMMON(), ...START[kind](), ...HOME };
  return s.taxMode === "none" ? { ...s, rate: "" } : { ...s, items: taxed(s.items, s.rate) };
};
const EMPTY = { from: "", to: "", ship: "", items: [line()], pay: "", notes: "", foot: "", sign: "", ref: "", method: "", forInvoice: "", off: "", paid: "", stamp: "", example: false };

const SLUGS = { invoice: "make-invoice", receipt: "make-receipt", quote: "make-quote", order: "purchase-order", delivery: "delivery-note", credit: "credit-note", pay: "pay-statement" };
const TURNS = { quote: ["invoice", "order"], order: ["delivery", "invoice"], invoice: ["receipt", "delivery", "credit"], delivery: ["invoice"], receipt: [], credit: [], pay: [] };
const upOne = (s) => (/\d/.test(s) ? s.replace(/(\d+)(?=\D*$)/, (n) => String(BigInt(n) + 1n).padStart(n.length, "0")) : s);

// What can be written beside the addresses, for each kind
const FACTS = {
  number: { label: "Number", type: "text" }, date: { label: "Date", type: "date" }, due: { label: "Pay until", type: "date" }, valid: { label: "Valid until", type: "date" }, deliver: { label: "Deliver by", type: "date" },
  ref: { label: "Reference", type: "text", placeholder: "Order number, project" }, method: { label: "Paid by", type: "text", placeholder: "Card, cash" }, period: { label: "Period", type: "text" }, forInvoice: { label: "For invoice", type: "text" },
};
const TO = { invoice: "Customer", receipt: "Received from", quote: "Customer", order: "Supplier", delivery: "Deliver to", credit: "Customer", pay: "Employee" };

function Group({ title, extra, children }) {
  const id = useId();
  return <section className="tl-panel bz-group" aria-labelledby={id}><h2 id={id}>{title}{extra}</h2>{children}</section>;
}

function Items({ kind, state, set, sums }) {
  const { items, taxMode } = state, box = useRef(null), K = KINDS[kind];
  const [offs, setOffs] = useState(() => items.some((i) => String(i.off ?? "").trim()));
  const put = (list) => set({ items: list, example: false });
  const edit = (i, part) => put(items.map((x, k) => (k === i ? { ...x, ...part } : x)));
  const move = (i, k) => { const l = [...items]; [l[i], l[k]] = [l[k], l[i]]; put(l); };
  const add = (side) => { put([...items, { ...line("", "", "", { tax: items.at(-1)?.tax || state.rate || "" }), ...(side ? { side } : {}) }]); requestAnimationFrame(() => [...(box.current?.querySelectorAll("textarea") ?? [])].at(-1)?.focus()); };
  const shown = (i) => { const l = K.pay ? null : sums?.lines[i]; return l?.amount == null ? "" : plainAmount(l.amount, placesOf(state.currency), state.numbers); };
  const wrong = unread(kind, state), NAMES = { qty: "quantity", price: K.pay ? "amount" : "price", off: "discount", tax: "tax" };
  const cell = (i, key, label, o = {}) => (
    <label className="bz-mini"><span>{label}</span><input className="tl-input" aria-invalid={wrong.some(([at, name]) => at === i && name === NAMES[key]) || undefined} id={o.id} inputMode="decimal" autoComplete="off" aria-label={`${label}, line ${i + 1}`} value={items[i][key] ?? ""} placeholder={o.placeholder} onChange={(e) => edit(i, { [key]: e.target.value })} /></label>
  );
  const row = (it, i, group) => {
    const at = group.indexOf(i);
    return (
      <li key={i} className="bz-item" data-go={`items.${i}`}>
        <div className="bz-item-what">
          <textarea className="tl-input" rows={Math.min(5, String(it.what).split("\n").length)} value={it.what} aria-label={`Description, line ${i + 1}`} placeholder={K.pay ? "What it is" : "What it is; a second line is smaller"} onChange={(e) => edit(i, { what: e.target.value })} />
          <Button variant="subtle" disabled={at === 0} onClick={() => move(i, group[at - 1])} aria-label={`Move line ${i + 1} up`} icon={<ArrowUp size={16} aria-hidden />} />
          <Button variant="subtle" disabled={at === group.length - 1} onClick={() => move(i, group[at + 1])} aria-label={`Move line ${i + 1} down`} icon={<ArrowDown size={16} aria-hidden />} />
          <Button variant="subtle" onClick={() => put(items.filter((_, k) => k !== i))} aria-label={`Remove line ${i + 1}`} icon={<X size={16} aria-hidden />} />
        </div>
        <div className="bz-item-nums">
          {!K.pay && cell(i, "qty", kind === "delivery" ? "Ordered" : "Quantity", { placeholder: "1" })}
          {kind === "delivery" && cell(i, "got", "Delivered")}
          {K.money && cell(i, "price", "Price")}
          {K.pay && cell(i, "price", "Amount")}
          {K.money && offs && cell(i, "off", "Discount %")}
          {K.money && taxMode !== "none" && cell(i, "tax", `${state.taxName || "Tax"} %`)}
          {K.money && <div className="bz-mini"><span>Amount</span><output aria-label={`Amount, line ${i + 1}`}>{shown(i)}</output></div>}
        </div>
        {wrong.filter(([at]) => at === i).map(([, name, v]) => <p key={name} className="tl-hint bz-wrong">{`I can't read "${v}" as a number, so the ${name} counts as nothing.`}</p>)}
      </li>
    );
  };
  const all = (side) => items.map((it, i) => i).filter((i) => !side || (items[i].side ?? "earn") === side);
  const list = (side, label) => { const g = all(side); return <><ul className="bz-items">{g.map((i) => row(items[i], i, g))}</ul><div className="tl-actions mt-3"><Button variant="secondary" onClick={() => add(side)} icon={<Plus size={16} aria-hidden />}>{label}</Button>{K.money && !offs && <Button variant="subtle" onClick={() => setOffs(true)}>Discount for each line</Button>}</div></>; };
  return (
    <div ref={box}>
      {K.pay ? <>{list("earn", "Add earnings")}<h3 className="tl-label mb-3 mt-6">Deductions</h3>{list("take", "Add a deduction")}</> : list(null, "Add a line")}
    </div>
  );
}

const TAX = [
  { id: "taxMode", label: "Tax", type: "choice", options: [["none", "None"], ["add", "On top"], ["in", "In the prices"]], wide: true },
  { id: "taxName", label: "Its name", type: "text", placeholder: "VAT, GST, sales tax", when: (v) => v.taxMode !== "none" },
  { id: "rate", label: "Rate for every line", type: "number", unit: "%", when: (v) => v.taxMode !== "none" },
  { id: "split", label: "Show it as two halves", hint: "For example CGST and SGST", type: "switch", when: (v) => v.taxMode !== "none" },
  { id: "half1", label: "First half", type: "text", when: (v) => v.taxMode !== "none" && v.split },
  { id: "half2", label: "Second half", type: "text", when: (v) => v.taxMode !== "none" && v.split },
];
const EXTRAS = [
  { id: "off", label: "Discount on everything", type: "number", placeholder: "0", unit: (v) => (v.offKind === "percent" ? "%" : "") },
  { id: "offKind", label: "Discount in", type: "choice", options: [["percent", "Percent"], ["amount", "Money"]] },
];
const PAID = [{ id: "paid", label: "Already paid", type: "number", placeholder: "0" }];
const ENDS = [{ id: "whole", label: "Round the total to a whole number", type: "switch" }, { id: "inWords", label: "Write the total in words", hint: "In English", type: "switch" }];
const LOOK = [
  { id: "currency", label: "Currency", type: "choice", options: CURRENCY_OPTIONS }, { id: "numbers", label: "Numbers", type: "choice", options: [...NUMBER_STYLES] },
  { id: "lang", label: "Words on the page", type: "choice", options: LANGUAGES }, { id: "dates", label: "Dates", type: "choice", options: DATE_STYLES },
  { id: "paper", label: "Paper", type: "choice", options: [["a4", "A4"], ["letter", "Letter"], ["a5", "A5"]] },
  { id: "title", label: "Own title", type: "text", placeholder: "For example Tax invoice" }, { id: "stamp", label: "Large words behind the text", type: "text", placeholder: "DRAFT, PAID, COPY" },
];

function Looks({ kind, state, set, start }) {
  const small = useDeferredValue(state);
  const all = kind === "receipt" ? [["till", "Till roll"], ...DESIGNS] : DESIGNS;
  const pics = useMemo(() => all.map(([id]) => { try { return drawDocument(kind, { ...small, design: id })[0]; } catch { return drawDocument(kind, { ...start, design: id, color: small.color })[0]; } }), [small, kind]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div role="radiogroup" aria-label="Design" className="bz-looks" onKeyDown={radioKeys}>
        {all.map(([id, name], i) => <Button key={id} variant="bare" role="radio" aria-checked={state.design === id} tabIndex={state.design === id ? 0 : -1} className="bz-look" onClick={() => set({ design: id })}><span><Sheet page={pics[i]} /></span>{name}</Button>)}
      </div>
      {state.design !== "till" && (
        <div role="radiogroup" aria-label="Colour" className="bz-inks" onKeyDown={radioKeys}>
          {INKS.map(([c, name], i) => <Button key={c} variant="bare" role="radio" aria-checked={state.color === c} tabIndex={state.color === c || (!i && !INKS.some(([x]) => x === state.color)) ? 0 : -1} aria-label={name} title={name} className="bz-ink" style={{ "--c": c }} onClick={() => set({ color: c })}><i /></Button>)}
          <input type="color" aria-label="Own colour" title="Own colour" value={state.color} onChange={(e) => set({ color: e.target.value })} />
        </div>
      )}
    </>
  );
}

function Editor({ kind, work }) {
  const { state } = work, form = useRef(null), go = useNavigate();
  const [tab, setTab] = useState("form");
  const set = useCallback((part) => work.set((s) => ({ ...s, ...part })), [work]);
  const shown = useDeferredValue(state), K = KINDS[kind], start = useMemo(() => startOf(kind), [kind]);
  const pages = useMemo(() => drawDocument(kind, shown), [kind, shown]);
  const sums = useMemo(() => sumsOf(kind, state), [kind, state]);
  const wrong = useMemo(() => unread(kind, state), [kind, state]);
  const total = K.money ? (sums.paid && !K.done ? sums.due : sums.total) : K.pay ? sums.total : null;

  // a press on the page leads to its field
  const lead = (id) => {
    setTab("form");
    requestAnimationFrame(() => {
      const el = form.current?.querySelector(`[data-go="${CSS.escape(id)}"]`) ?? form.current?.querySelector(`[data-go="${{ title: "look", sums: "extras", method: "facts" }[id] ?? "facts"}"]`);
      if (!el) return;
      el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      const field = id in FACTS ? el.querySelectorAll("input")[K.facts.indexOf(id)] : el.matches("input, textarea") ? el : el.querySelector("input:not([type=file]), textarea, button");
      field?.focus({ preventScroll: true });
      field?.classList.add("bz-flash");
      setTimeout(() => field?.classList.remove("bz-flash"), 900);
    });
  };
  const fields = (list) => { const base = list; return <Fields fields={base} values={state} onChange={(v) => { const part = Object.fromEntries(base.map((f) => [f.id, v[f.id]])); if (part.rate !== undefined && part.rate !== state.rate) part.items = state.items.map((i) => ({ ...i, tax: part.rate })); set(part); }} />; };
  const area = (id, label, rows, placeholder, hint) => (
    <div className="tl-field" data-wide><label className="tl-label" htmlFor={`bz-${id}`}>{label}</label><textarea id={`bz-${id}`} data-go={id} className="tl-input tl-area" rows={rows} value={state[id]} placeholder={placeholder} onChange={(e) => set({ [id]: e.target.value, example: false })} />{hint && <p className="tl-hint">{hint}</p>}</div>
  );
  const facts = K.facts.map((id) => ({ id, ...FACTS[id] }));

  const next = async () => {
    const days = state.due && state.date ? Math.round((Date.parse(state.due) - Date.parse(state.date)) / 864e5) : 30;
    const s = { ...state, number: upOne(state.number), date: day(), due: state.due ? day(days) : "", valid: state.valid ? day(21) : "", deliver: state.deliver ? day(10) : "", to: kind === "pay" ? state.to : "", items: kind === "pay" ? state.items : [line("", "", "", { tax: state.rate })], paid: "", stamp: "", example: false };
    await work.fresh();
    work.set(s);
  };
  const turn = async (to) => {
    const id = crypto.randomUUID().replaceAll("-", "").slice(0, 20), base = startOf(to);
    const data = { ...base, ...Object.fromEntries(["from", "to", "ship", "logo", "color", "currency", "numbers", "dates", "lang", "paper", "taxMode", "taxName", "rate", "split", "half1", "half2", "off", "offKind", "signPic", "sign", "foot", "title"].map((k) => [k, state[k]])), title: "", number: KINDS[to].prefix, ref: to === "credit" ? "" : state.number, forInvoice: state.number, notes: "", pay: to === "invoice" && kind !== "order" ? "" : to === "receipt" ? "" : base.pay && !state.example ? "" : base.pay, design: state.design === "till" ? "clean" : state.design, items: state.items.map((i) => ({ ...line(), ...i, got: to === "delivery" ? i.qty : i.got })), example: false };
    if (kind === "order") Object.assign(data, { from: state.to, to: state.from });
    if (to === "receipt") data.pay = "";
    await putWork({ id, tool: SLUGS[to], title: `${data.number} ${data.to.split("\n")[0]}`.trim(), data, updatedAt: Date.now(), hasFiles: false });
    setCurrent(SLUGS[to], id);
    go(`/tools/${SLUGS[to]}`);
  };

  const name = `${state.title.trim() || word(kind, state.lang)} ${state.number}`.trim();
  return (
    <>
      <div className="bz-tabs mt-4">
        <Fields fields={[{ id: "tab", label: "Show", type: "choice", options: [["form", "Fill in"], ["page", "See the page"]] }]} values={{ tab }} onChange={(v) => setTab(v.tab)} className="bz-tabs-in" />
      </div>
      <div className="bz-doc" data-tab={tab}>
        <div className="bz-doc-form" ref={form}>
          {state.example && (
            <div className="bz-top"><p className="tl-hint">This is an example. Write over it, or start with an empty page.</p><Button variant="secondary" className="!min-h-[44px]" onClick={() => set({ ...EMPTY, number: K.prefix, period: "", items: kind === "pay" ? [{ ...line(), side: "earn" }, { ...line(), side: "take" }] : [line("", "", "", { tax: state.rate })] })} icon={<Eraser size={16} aria-hidden />}>Empty page</Button></div>
          )}
          <Group title="Who">
            <div className="tl-fields">
              {area("from", kind === "pay" ? "Employer" : "From", 4, "Name\nStreet\nTown", "The first line is the name. Tax numbers fit here too.")}
              {area("to", TO[kind], 4, "Name\nStreet\nTown")}
              {K.ship && area("ship", "Deliver to", 3, "Only if it is another place")}
            </div>
            <div className="mt-5" data-go="facts">{fields(facts)}</div>
          </Group>
          <Group title={K.pay ? "Earnings" : "Lines"}><Items kind={kind} state={state} set={set} sums={sums} /></Group>
          {K.money && <div data-go="extras"><Group title="Tax and discount">{fields([...TAX, ...EXTRAS, ...(K.done ? [] : PAID), ...ENDS])}</Group></div>}
          <Group title={K.money || K.pay ? "Payment and notes" : "Notes"}>
            <div className="tl-fields">
              {(K.money || K.pay) && !K.done && area("pay", "How to pay", 3, "Bank details, a link, the terms")}
              {area("notes", "Notes", 3, "Anything else that should be on the page")}
              {area("foot", "Bottom of every page", 2, "Company number, website")}
              <div className="tl-field" data-go="sign"><label className="tl-label" htmlFor="bz-sign">Signed by</label><input id="bz-sign" className="tl-input" value={state.sign} placeholder="Name under the line" onChange={(e) => set({ sign: e.target.value })} /></div>
              <PictureField label="Picture of a signature" value={state.signPic} edge={500} onChange={(v) => set({ signPic: v })} />
              {K.pay && fields([ENDS[1]])}
            </div>
          </Group>
          <div data-go="look"><Group title="Look">
            <div className="tl-fields">
              <div data-go="logo"><PictureField label="Logo" value={state.logo} edge={500} onChange={(v) => set({ logo: v })} hint="PNG, JPG or SVG" /></div>
            </div>
            <div className="mt-5">{fields(LOOK.filter((f) => state.design !== "till" || !["paper", "stamp"].includes(f.id)))}</div>
          </Group></div>
        </div>
        <div className="bz-doc-view">
          <div className="tl-panel">
            {total != null && <p className="bz-sum" aria-live="polite"><span>{K.pay ? "Net pay" : kind === "credit" ? "Total credit" : K.done ? "Received" : sums.paid ? "To pay" : "Total"}</span><b>{amount(total, state.currency, state.numbers)}</b></p>}
            <Looks kind={kind} state={state} set={set} start={start} />
            {wrong.length > 0 && <Note kind="error">{`Look at ${wrong[0][0] === null ? `the ${wrong[0][1]}` : `line ${wrong[0][0] + 1}`}: I can't read "${wrong[0][2]}" as a number, so it is missing in the total.`}</Note>}
            <PaperView pages={pages} label={name} go={lead} />
            <SavePages name={name} make={() => { if (!state.from.trim() && !state.to.trim() && !state.items.some((i) => i.what.trim() || i.price)) problem("The page is still empty. Fill in a name or a line first."); return drawDocument(kind, state); }}>
              <Button variant="secondary" onClick={next} icon={<CopyPlus size={17} aria-hidden />}>Next one</Button>
            </SavePages>
            {TURNS[kind].length > 0 && <div className="tl-actions"><span className="tl-hint">Make from it:</span>{TURNS[kind].map((t) => <Button key={t} variant="subtle" onClick={() => turn(t)} icon={<ArrowRight size={16} aria-hidden />}>{word(t, "en")}</Button>)}</div>}
            <p className="tl-hint">Nothing is sent anywhere. {K.money ? "This adds up what you type and knows no tax rules. What has to be on the page, and which rates apply, differs from country to country." : K.pay ? "This adds up what you type and is no official payslip. What a payslip must show, and what has to be deducted, is set by your law." : ""}</p>
          </div>
        </div>
      </div>
    </>
  );
}

const editor = (kind) => ({
  kind: "page", start: startOf(kind),
  titleOf: (s) => `${s.number} ${String(s.to || s.from).split("\n")[0]}`.trim(),
  Page: function Document({ work }) { return <Editor kind={kind} work={work} />; },
});
export const makeInvoice = editor("invoice");
export const makeReceipt = editor("receipt");
export const makeQuote = editor("quote");
export const purchaseOrder = editor("order");
export const deliveryNote = editor("delivery");
export const creditNote = editor("credit");
export const payStatement = editor("pay");
