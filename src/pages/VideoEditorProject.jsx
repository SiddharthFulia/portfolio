// /ai/video/edit/p/:id: one project in the editor. Fills the window; the site
// navigation is hidden here (see App.jsx and AISection.jsx).
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "../components/ui";
import Editor from "../components/editor/Editor";
import { getLimits, getProject } from "../api/editor";
import { normaliseDoc } from "../lib/editor/doc";
import { dropDraft, judgeDraft, readDraft } from "../lib/editor/saver";
import { takeOver } from "../lib/editor/handoff";
import { uploads } from "../lib/editor/uploads";
import "../styles/picked.css";
import "../styles/editor.css";

export default function VideoEditorProject() {
  const { id } = useParams();
  const [open, setOpen] = useState(null);         // { project, limits, draft, files }
  const [error, setError] = useState(null);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setOpen(null); setError(null);
    Promise.all([getProject(id, ctrl.signal), getLimits()]).then(([project, limits]) => {
      if (ctrl.signal.aborted) return;
      uploads.setLimits(limits);
      // Changes that didn't reach the server before the page was closed.
      let draft = readDraft(id);
      const what = judgeDraft(draft, project);
      if (what === "drop") { if (draft) dropDraft(id); draft = null; }
      else draft = { ...draft, doc: normaliseDoc(draft.doc), ask: what === "ask" };
      project.doc = normaliseDoc(project.doc);
      setOpen({ project, limits, draft, files: takeOver(id) });
    }).catch((err) => { if (!ctrl.signal.aborted) setError(err); });
    return () => ctrl.abort();
  }, [id, turn]);

  if (open) return <Editor key={open.project.id} {...open} />;
  return (
    <div className="ed-opening">
      {error ? (
        <div role="alert">
          <h1>{error.status === 404 ? "This project isn't here" : "The project couldn't be opened"}</h1>
          <p>{error.status === 404 ? "It was deleted, or it belongs to another browser." : error.message}</p>
          <div>
            {error.status !== 404 && <Button size="large" variant="primary" onClick={() => setTurn((n) => n + 1)}>Try again</Button>}
            <Link to="/ai/video/edit">All projects</Link>
          </div>
        </div>
      ) : <p role="status">Opening the project</p>}
    </div>
  );
}
