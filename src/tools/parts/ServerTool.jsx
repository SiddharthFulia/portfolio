// Work a browser can't do well: the file goes to our server, waits its turn and
// comes back. The page can be closed meanwhile, the job is found again.
//
//   export const convertVideo = {
//     kind: "server", job: "video-convert", accept: "video/*",
//     fields: [...],
//     options: (values, file) => ({ to: values.to }),     // what the server gets
//     verb: "Convert",
//     Stage: ({ file, url, values, onChange }) => …,      // instead of the plain player, for handles on the picture; url is null
//   }                                                     // when the browser can't play the file
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Play, Trash2 } from "lucide-react";
import { Button } from "../../components/ui";
import { API, ServerError, fileUrl, toolbox, toolsKey } from "../work/online";
import DropZone from "./DropZone";
import Fields from "./Fields";
import { sizeOf } from "./files";
import { FileRow } from "./FilesTool";
import Note from "./Note";
import useUrl from "./useUrl";

const LIVE = ["queued", "running"];
const when = (iso) => new Date(iso).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" });

function send(path, file, onProgress, signal) {
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest();
    x.open("POST", `${API}${path}`);
    x.setRequestHeader("X-Toolbox-Key", toolsKey());
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => {
      let a = {};
      try { a = JSON.parse(x.responseText); } catch { /* answered below */ }
      if (x.status < 300 && a.data) ok(a.data); else no(new ServerError(a.message || "The server did not take the file.", a.code, x.status));
    };
    x.onerror = () => no(new ServerError("The upload was interrupted. Check your connection and try again.", "OFFLINE", 0));
    signal.addEventListener("abort", () => { x.abort(); no(new DOMException("", "AbortError")); });
    x.send(file);
  });
}

function Job({ job, onDrop }) {
  const live = LIVE.includes(job.status);
  const film = job.status === "done" && /\.(mp4|webm|mov)$/i.test(job.outName), sound = job.status === "done" && /\.(mp3|wav|m4a|ogg|flac)$/i.test(job.outName), gif = job.status === "done" && /\.gif$/i.test(job.outName);
  return (
    <li className="tl-result">
      {film && <video src={fileUrl(job.url)} controls playsInline preload="metadata" className="tl-result-pic" />}
      {gif && <img src={fileUrl(job.url)} alt="" className="tl-result-pic" />}
      <div className="tl-result-line">
        <span className="min-w-0 flex-1">
          <span className="tl-file-name">{job.outName ?? job.name}</span>
          <span className="tl-hint">
            {job.status === "queued" && (job.position > 1 ? `${job.position - 1} before you` : "Next in line")}
            {job.status === "running" && `Working, ${Math.round(job.progress * 100)}%`}
            {job.status === "done" && `${sizeOf(job.outBytes)}. Kept until ${when(job.expiresAt)}`}
            {job.status === "failed" && (job.error || "It could not be done.")}
          </span>
        </span>
        {job.status === "done" && <Button variant="primary" href={`${fileUrl(job.url)}&download=1`} icon={<Download size={16} aria-hidden />}>Download</Button>}
        <Button variant="subtle" onClick={() => onDrop(job)} icon={<Trash2 size={16} aria-hidden />} aria-label={live ? `Stop ${job.name}` : `Delete ${job.outName ?? job.name}`} />
      </div>
      {live && <div className="tl-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(job.progress * 100)} aria-label={job.name}><i style={{ scale: `${Math.max(0.03, job.progress)} 1` }} /></div>}
      {sound && <audio src={fileUrl(job.url)} controls preload="metadata" className="w-full" />}
    </li>
  );
}

export default function ServerTool({ def, work }) {
  const file = work.files[0];
  const { values } = work.state;
  const [limits, setLimits] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [up, setUp] = useState(null); // 0…1 while the file is sent
  const [error, setError] = useState(null);
  const stop = useRef(null);
  const url = useUrl(file && /^(video|audio)\//.test(file.type) ? file : null);

  const look = useCallback(async () => {
    try { setJobs((await toolbox("/jobs")).items.filter((j) => j.kind === def.job)); } catch { /* the next look tries again */ }
  }, [def]);
  useEffect(() => { toolbox("/limits").then(setLimits, setError); look(); return () => stop.current?.abort(); }, [look]);
  const live = jobs.some((j) => LIVE.includes(j.status));
  useEffect(() => { if (!live) return undefined; const id = setInterval(() => { if (!document.hidden) look(); }, 1500); return () => clearInterval(id); }, [live, look]);

  const start = async () => {
    setError(null);
    const ctl = new AbortController();
    stop.current = ctl;
    try {
      const options = def.options ? def.options(values, file) : values;
      setUp(0);
      const { job } = await send(`/jobs?kind=${def.job}&name=${encodeURIComponent(file.name)}&options=${encodeURIComponent(JSON.stringify(options))}`, file, setUp, ctl.signal);
      setJobs((l) => [job, ...l]);
    } catch (e) { if (e.name !== "AbortError") setError(e); }
    setUp(null);
  };
  const drop = async (job) => { setJobs((l) => l.filter((j) => j.id !== job.id)); try { await toolbox(`/jobs/${job.id}`, { method: "DELETE" }); } catch (e) { setError(e); look(); } };
  const tooLarge = file && limits && file.size > limits.maxBytes;

  return (
    <div className={file || jobs.length ? "tl-bench" : undefined} data-form>
      <div className="tl-panel">
        {!file && <DropZone accept={def.accept} open={(l) => work.setFiles(l)} title={def.title} note={def.note ?? (limits ? `up to ${sizeOf(limits.maxBytes)}` : undefined)} />}
        {file && (
          <>
            {def.Stage ? <def.Stage file={file} url={url} values={values} onChange={(v) => work.set((s) => ({ ...s, values: { ...s.values, ...v } }))} /> : url && (file.type.startsWith("video/") ? <video src={url} controls playsInline preload="metadata" className="tl-result-pic mb-4" /> : <audio src={url} controls className="mb-4 w-full" />)}
            <ul className="tl-files"><FileRow file={file} onRemove={() => work.setFiles([])} /></ul>
            {def.fields?.length > 0 && <Fields className="mt-5" fields={def.fields} values={values} onChange={(v) => work.set({ values: v })} />}
            <div className="tl-actions mt-5">
              {up == null
                ? <Button variant="primary" className="!min-h-[48px] !px-6" disabled={!!tooLarge} onClick={start} icon={<Play size={16} aria-hidden />}>{def.verb ?? "Go"}</Button>
                : <Button variant="secondary" className="!min-h-[48px]" onClick={() => stop.current?.abort()}>Stop, {Math.round(up * 100)}% sent</Button>}
            </div>
            {up != null && <div className="tl-progress mt-4"><i style={{ scale: `${Math.max(0.03, up)} 1` }} /></div>}
          </>
        )}
        {tooLarge && <Note kind="error" className="mt-4">{`This file has ${sizeOf(file.size)}. The server takes up to ${sizeOf(limits.maxBytes)}.`}</Note>}
        {error && <Note kind="error" className="mt-4">{error.message}</Note>}
        <p className="tl-hint mt-4">Your file goes to our server for this. It is deleted as soon as the job is done and the result after 24 hours, or at once with the bin beside it.{limits && ` ${limits.jobsLeft} of ${limits.jobsPerDay} jobs left today.`}</p>
      </div>
      {(file || jobs.length > 0) && (
        <div className="tl-panel" data-empty={!jobs.length || undefined}>
          {jobs.length ? <ul className="tl-results">{jobs.map((j) => <Job key={j.id} job={j} onDrop={drop} />)}</ul> : <p className="tl-nothing">The result appears here. You can close the page while it works.</p>}
        </div>
      )}
    </div>
  );
}
