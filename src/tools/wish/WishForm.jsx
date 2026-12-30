// "Missing a tool?": what it should do, the shelf, and an address if they want
// to hear back. It comes to me as a mail (lib/mail.js) and is stored nowhere else.
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Send } from "lucide-react";
import CategoryRail from "../../components/redesign/ui/CategoryRail";
import { still } from "../../components/redesign/motion";
import { Button } from "../../components/ui";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { EMAIL, canMail, mailto, sendMail } from "../../lib/mail";
import { TOOL_CATEGORIES, categoryAt } from "../categories";
import { matchWish } from "../registry";
import { ToolIcon } from "../ToolCard";
import { EMPTY, MOST, countWish, keepDraft, readDraft, wishesLeft } from "./draft";
import Plan from "./Plan";
import { post } from "./post";
import "./wish.css";

const SHELVES = [{ key: "", label: "Not sure" }, ...TOOL_CATEGORIES.map((c) => ({ key: c.id, label: c.label, hue: c.hue }))];
const PHONE = "(max-width: 639px)";
const HASTE = 3000; // ms: nobody has read and filled in the form by then
const PATIENCE = 20_000;

// Each goes on with "send it as an email", except the one that only asks to wait.
const WHY = {
  keys: "This copy of the site cannot send mail. What you wrote is still here. You can",
  failed: "It did not go through. What you wrote is still here. Try again, or",
  silent: "The mail service has not answered, so it may not have arrived. What you wrote is still here. Try again, or",
  trap: "This could not be sent from here. What you wrote is still here. You can",
  enough: "That is three today, and that is my limit for one day. Come back tomorrow, or",
  haste: "That was very quick. Wait a moment and press it again.",
};

const letter = ({ text, shelf, email }) => [
  `What it should do:\n${text.trim()}`,
  `Shelf: ${categoryAt(shelf)?.label ?? "not sure"}`,
  `Address: ${email.trim() || "no address left"}`,
  `Page: ${window.location.origin}/tools`,
].join("\n\n");

const room = (left) => (left > 100 ? "" : left > 20 ? "Fewer than 100 characters left" : left ? "Fewer than 20 characters left" : "No characters left");

/** The card may be above the screen on a phone: bring it into view before it is folded. */
async function show(el) {
  const r = el.getBoundingClientRect();
  if (still() || (r.top > 70 && r.bottom < window.innerHeight)) return;
  el.scrollIntoView({ block: "center", behavior: "smooth" });
  for (let i = 0, last = r.top, same = 0; i < 70 && same < 5; i++) {
    await new Promise(requestAnimationFrame);
    const { top } = el.getBoundingClientRect();
    same = Math.abs(top - last) < 0.5 ? same + 1 : 0;
    last = top;
  }
}

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const query = window.matchMedia(PHONE), look = () => setNarrow(query.matches);
    query.addEventListener("change", look);
    return () => query.removeEventListener("change", look);
  }, []);
  return narrow;
}

// Both stand still while somebody types: a slow phone would feel every letter.
const Shelf = memo(function Shelf({ narrow, value, onChange }) {
  return <CategoryRail small marks={false} cell={narrow ? undefined : 96} label="Where would it belong?" options={SHELVES} value={value} onChange={onChange} />;
});

const Near = memo(function Near({ tools }) {
  const kept = useRef(tools); // stays while the list folds away
  if (tools.length) kept.current = tools;
  return (
    <div className="ws-near" data-open={tools.length > 0 || undefined} inert={tools.length ? undefined : ""}>
      <div>
        <p className="tl-hint">{kept.current.length === 1 ? "This one may already do it:" : "One of these may already do it:"}</p>
        <ul>{kept.current.map((t) => <li key={t.slug}><Link to={t.path}><ToolIcon tool={t} size={17} /><span>{t.name}</span><ArrowRight size={16} aria-hidden /></Link></li>)}</ul>
      </div>
    </div>
  );
});

export default function WishForm({ call }) {
  const id = useId();
  const [draft, setDraft] = useState(readDraft);
  const [wrong, setWrong] = useState({}); // { text, email, send }
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null); // { email, at }
  const card = useRef(null), field = useRef(null), address = useRef(null), done = useRef(null), trap = useRef(null);
  const opened = useRef(performance.now());
  const turn = useRef(0); // which attempt is the current one
  const aim = useRef(false); // the field takes the focus as soon as it is there
  const narrow = useNarrow();
  const settled = useDebouncedValue(draft.text.slice(0, 200), 260);
  const match = useMemo(() => matchWish(settled.trim().length > 3 ? settled : ""), [settled]);
  const near = match.does;
  const left = MOST - draft.text.length;

  useEffect(() => { keepDraft(draft); }, [draft]);
  useEffect(() => {
    if (!call) return;
    aim.current = true;
    setSent(null);
    setDraft(readDraft());
    setWrong({});
  }, [call]);
  useEffect(() => { if (aim.current && field.current) { aim.current = false; field.current.focus({ preventScroll: true }); } });
  useEffect(() => { if (sent) done.current.focus({ preventScroll: true }); }, [sent]);
  useEffect(() => () => { turn.current = -1; }, []);

  const set = useCallback((key, value) => {
    if (busy) return;
    turn.current += 1; // an answer that comes late is about the old words
    setDraft((d) => ({ ...d, [key]: value }));
    setWrong((w) => (w[key] || w.send ? { ...w, [key]: undefined, send: undefined } : w));
  }, [busy]);
  const setShelf = useCallback((v) => set("shelf", v), [set]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const text = draft.text.trim(), email = draft.email.trim();
    const faults = {
      text: !text ? "Write what the tool should do. One sentence is enough." : text.length < 8 ? "A few more words, so that I know what you mean." : undefined,
      email: email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "This address does not look complete. Correct it, or leave it empty." : undefined,
    };
    setWrong(faults);
    if (faults.text || faults.email) { (faults.text ? field : address).current.focus(); return; }
    const refuse = trap.current.value ? "trap" : wishesLeft() < 1 ? "enough" : performance.now() - opened.current < HASTE ? "haste" : !canMail ? "keys" : null;
    if (refuse) { setWrong({ send: refuse }); return; }

    const mine = ++turn.current;
    const current = () => turn.current === mine;
    const give = (why) => { if (current()) { setBusy(false); setWrong({ send: why }); } };
    setBusy(true);
    const late = setTimeout(() => give("silent"), PATIENCE);
    try {
      // My own address stands in for a missing one: the template needs a real one to answer to.
      await sendMail({ name: "Tool wish", email: email || EMAIL, message: letter(draft) });
      countWish();
      if (readDraft().text === draft.text) keepDraft(EMPTY); // also when they have left the page meanwhile
      if (!current()) return;
      await show(card.current);
      if (!current()) return;
      post(card.current, categoryAt(draft.shelf)?.hue ?? "var(--accent)");
      setSent({ email, at: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) });
      setWrong({});
      setBusy(false);
    } catch (error) {
      console.error(error);
      give("failed");
    } finally { clearTimeout(late); }
  };

  const again = () => { aim.current = true; setSent(null); setDraft(EMPTY); };
  const fault = (key) => (wrong[key] ? { "aria-invalid": true, "aria-describedby": `${id}-${key}-wrong` } : {});
  const faultText = (key) => wrong[key] && <p id={`${id}-${key}-wrong`} className="ws-wrong" role="alert">{wrong[key]}</p>;

  return (
    <div className="ws" data-sent={!!sent || undefined}>
      <Plan ref={card} text={draft.text} settled={settled} match={match} shelf={draft.shelf} narrow={narrow} sentAt={sent?.at} />
      {sent ? (
        <div className="ws-side ws-done">
          <h3 ref={done} tabIndex={-1} className="text-panel">Thank you. It is on its way to my inbox.</h3>
          <p>{sent.email ? `If I build it, I write to ${sent.email}.` : "You left no address, so I cannot write back. Look in here again now and then."}</p>
          {wishesLeft() > 0 ? <Button variant="secondary" className="!min-h-[48px] !px-5" onClick={again}>Ask for another tool</Button> : <p>That was the third one today. Tomorrow you can ask for more.</p>}
        </div>
      ) : (
        <form className="ws-side" onSubmit={submit} noValidate aria-label="Ask for a tool">
          <div>
            <label htmlFor={`${id}-text`} className="tl-label"><span>What should it do?</span>{left <= 100 && <b className="ws-left">{left} left</b>}</label>
            <textarea ref={field} id={`${id}-text`} className="tl-input ws-text" rows={3} maxLength={MOST} value={draft.text} readOnly={busy} onChange={(e) => set("text", e.target.value)} placeholder="Turn a photo of my handwriting into text I can copy" aria-required {...fault("text")} />
            {faultText("text")}
            <p className="sr-only" role="status">{near.length ? `${near.length === 1 ? "One tool" : `${near.length} tools`} may already do it, listed below the field. ` : ""}{room(left)}</p>
            <Near tools={near} />
          </div>
          <div>
            <p className="tl-label"><span>Where would it belong?</span></p>
            <Shelf narrow={narrow} value={draft.shelf} onChange={setShelf} />
          </div>
          <div>
            <label htmlFor={`${id}-email`} className="tl-label"><span>Your email, if you want to know when it is there</span></label>
            <input ref={address} id={`${id}-email`} type="email" inputMode="email" autoComplete="email" className="tl-input" maxLength={200} value={draft.email} readOnly={busy} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" {...fault("email")} />
            {faultText("email")}
          </div>
          <div className="ws-trap" aria-hidden><label>Leave this empty<input ref={trap} name="website" tabIndex={-1} autoComplete="off" /></label></div>
          <div>
            {wrong.send && <p className="tl-note mo-nudge" data-kind="error" role="alert"><span>{WHY[wrong.send]}{wrong.send !== "haste" && <> <a href={mailto("A tool I am missing", letter(draft))}>send it as an email</a>.</>}</span></p>}
            <Button variant="primary" htmlType="submit" loading={busy} icon={<Send size={17} aria-hidden />} className="ws-send">{busy ? "Sending" : "Ask for this tool"}</Button>
            <p className="tl-hint ws-private">I get what you fill in here, the time and the name of this page, by email through EmailJS. Nothing else is sent.</p>
          </div>
        </form>
      )}
    </div>
  );
}
