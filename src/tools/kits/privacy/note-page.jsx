// Private note: a page of its own that only opens with the password.
import { useState } from "react";
import { FileLock2 } from "lucide-react";
import { Button } from "../../../components/ui";
import { SaveButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { problem } from "../../problem.js";
import { MOST, notePage } from "./note.js";
import { guessRows, wordFor } from "./passwords.js";
import { measure } from "./strength.js";
import "./privacy.css";

const FIELDS = [
  { id: "note", label: "The note", type: "area", rows: 7, placeholder: "Only somebody with the password can read this." },
  { id: "title", label: "Title", type: "text", placeholder: "A locked note", hint: "Everybody can read it." },
  { id: "hint", label: "Hint for the password", type: "text", placeholder: "Where we met", hint: "Everybody can read it too." },
  { id: "password", label: "Password", type: "password" }, { id: "again", label: "The same password again", type: "password" },
];
const start = { note: "", title: "", hint: "", password: "", again: "" };

function Page({ work }) {
  const { state } = work;
  const [made, setMade] = useState(null), [error, setError] = useState(null), [busy, setBusy] = useState(false);
  const change = (v) => { setMade(null); setError(null); work.set(v); };
  const make = async () => {
    setBusy(true); setError(null);
    try {
      if (!state.note.trim()) problem("Write the note first.");
      if (state.note.length > MOST) problem("This note is longer than 500,000 signs. Lock it as a file instead.");
      if (!state.password) problem("Type a password first.");
      if (state.password !== state.again) problem("The two passwords are not the same. Type the second one once more.");
      const html = await notePage(state, state.password), { bits } = measure(state.password);
      setMade({ html, blob: new Blob([html], { type: "text/html" }), say: `The password is ${wordFor(bits).toLowerCase()}. To guess it takes ${guessRows(bits + 4)[1][1]}.` });
    } catch (e) { setError(e); }
    setBusy(false);
  };
  return (
    <div className="tl-bench" data-form>
      <div className="tl-panel">
        <Fields fields={FIELDS} values={state} onChange={change} />
        <Button variant="primary" className="mt-5 !min-h-[48px]" disabled={busy} onClick={make} icon={<FileLock2 size={16} aria-hidden />}>{busy ? "Locking…" : "Make the page"}</Button>
      </div>
      <div className="tl-panel" data-empty={(!made && !error) || undefined}>
        {error && <Note kind="error">{saying(error)}</Note>}
        {made ? (
          <>
            <h2 className="tl-label mb-2">Try it: type the password</h2>
            <iframe title="The locked note" className="dt-note" sandbox="allow-scripts" srcDoc={made.html} />
            <div className="tl-actions mt-4"><SaveButton blob={made.blob} name="locked-note.html" label="Download the page" /></div>
            <p className="tl-hint mt-3">{made.say}</p>
            <Note className="mt-4">Send the file as an attachment and tell the password on another way. It opens in every browser, also without the internet. A lost password means a lost note: nobody can open it again, not even me.</Note>
          </>
        ) : !error && <p className="tl-nothing">A small page appears here, with the note locked inside. Send it to anybody: they need the password and nothing else.</p>}
      </div>
    </div>
  );
}
export const privateNote = { kind: "page", start, Page };
