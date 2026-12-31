// Work a browser can't do well: the file goes to our server, waits its turn and
// comes back. The page can be closed meanwhile, the job is found again.
//
//   export const convertVideo = {
//     kind: "server", job: "video-convert", accept: "video/*",
//     fields: [...],
//     options: (values, file) => ({ to: values.to }),     // what the server gets
//     verb: "Convert", types: "MP4, MOV and more",     // types: what it opens, for the drop zone
//     Stage: ({ file, url, values, onChange }) => …,      // instead of the plain player, for handles on the picture; url is null
//   }                                                     // when the browser can't play the file
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Play, Square, Trash2 } from "lucide-react";
import { Button } from "../../components/ui";
import { finished } from "../../lib/finished";
import { API, ServerError, fileUrl, toolbox, toolsKey } from "../work/online";
import DropZone from "./DropZone";
import Fields from "./Fields";
import { sizeOf } from "./files";
import { FileRow } from "./FilesTool";
import Note from "./Note";
import useUrl from "./useUrl";

const LIVE = ["queued", "running"];
const when = (iso) => new Date(iso).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" });
/** The limits are counted in 1024s: 209715200 is what everybody calls 200 MB. */
const most = (bytes) => `${Math.round(bytes / 2 ** 20)} MB`;
/** The server counts days in UTC. Here is when its next one starts on this clock. */
function newDay() {
  const d = new Date();
  d.setUTCHours(24, 0, 0, 0);
  return `${d.toDateString() === new Date().toDateString() ? "" : "tomorrow "}at ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}
const USED = ["JOBS_USED", "WORK_USED", "RATE_DAY"];

// How large the files were that went to the server, for "was 40 MB" beside a result.
const SENT = "sid-tools:sent";
const sent = () => { try { return JSON.parse(localStorage.getItem(SENT)) ?? {}; } catch { return {}; } };
const keepSent = (id, bytes) => { try { localStorage.setItem(SENT, JSON.stringify(Object.fromEntries([...Object.entries(sent()).slice(-39), [id, bytes]]))); } catch { /* private window */ } };

/** "about 40 seconds left", from how fast it went since we first looked. */
function useLeft(done) {
  const first = useRef(null);
  if (done == null) { first.current = null; return ""; }
  first.current ??= { at: Date.now(), done };
  const gone = (Date.now() - first.current.at) / 1000, part = done - first.current.done;
  if (gone < 3 || part < 0.03) return "";
  const s = (gone * (1 - done)) / part;
  return s < 8 ? ", a few seconds left" : s < 90 ? `, about ${Math.ceil(s / 10) * 10} seconds left` : `, about ${Math.ceil(s / 60)} minutes left`;
}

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
    x.onerror = () => no(new ServerError("The upload was cut off. Check your connection and try again.", "CUT_OFF", 0));
    signal.addEventListener("abort", () => { x.abort(); no(new DOMException("", "AbortError")); });
    x.send(file);
  });
}

function Shrunk({ before, now }) {
  return (
    <ul className="tl-bars tl-shrunk">
      {[["Before", before], ["Now", now]].map(([name, n]) => <li key={name}><span className="tl-bars-name">{name}</span><span className="tl-bars-track"><i style={{ width: `${(100 * n) / Math.max(before, now)}%` }} /></span><b>{sizeOf(n)}</b></li>)}
    </ul>
  );
}

/** True once a job has waited a while, also when the page was opened again meanwhile. */
function useLongWait(job) {
  const seen = useRef(Date.now());
  return job.status === "queued" && Date.now() - Math.min(seen.current, new Date(job.createdAt).getTime() || Infinity) > 15000;
}

function Job({ job, onDrop }) {
  const live = LIVE.includes(job.status), done = job.status === "done";
  const film = done && /\.(mp4|webm|mov)$/i.test(job.outName), sound = done && /\.(mp3|wav|m4a|ogg|flac)$/i.test(job.outName), gif = done && /\.gif$/i.test(job.outName);
  const left = useLeft(job.status === "running" ? job.progress : null), long = useLongWait(job);
  const before = done && sent()[job.id], squeezed = before && job.kind === "video-compress", less = before ? Math.round(100 - (100 * job.outBytes) / before) : 0;
  const drop = <Button variant="subtle" onClick={() => onDrop(job)} icon={live ? <Square size={15} aria-hidden /> : <Trash2 size={16} aria-hidden />} aria-label={live ? `Stop ${job.name}` : `Delete ${job.outName ?? job.name}`}>{live ? "Stop" : undefined}</Button>;
  return (
    <li className="tl-result">
      {film && <video src={fileUrl(job.url)} controls playsInline preload="metadata" className="tl-result-pic" />}
      {gif && <img src={fileUrl(job.url)} alt="" className="tl-result-pic" />}
      <div className="tl-result-line">
        <span className="min-w-0 flex-1">
          <span className="tl-file-name">{job.outName ?? job.name}</span>
          <span className="tl-hint">
            {job.status === "queued" && (job.position > 1 ? `${job.position - 1} before you` : "Next in line")}
            {job.status === "running" && `Working, ${Math.round(job.progress * 100)}%${left}`}
            {done && `${sizeOf(job.outBytes)}${before && !squeezed ? `, was ${sizeOf(before)}` : ""}${squeezed && less > 0 ? `, ${Math.min(99, less)}% smaller` : ""}. Kept until ${when(job.expiresAt)}`}
            {job.status === "failed" && "Not done"}
          </span>
        </span>
        {done && <Button variant="primary" href={`${fileUrl(job.url)}&download=1`} onClick={() => finished("tool")} icon={<Download size={16} aria-hidden />}>Download</Button>}
        {drop}
      </div>
      {/* No time is given: an export of the video editor goes first and nobody can say how long it takes */}
      {job.status === "queued" && (
        <p className="tl-hint" role="status">
          {long ? "One file at a time. It can take a few minutes." : "The server does one file at a time."}
          {long && <span className="block">You can leave, the file will be waiting here.</span>}
        </p>
      )}
      {job.status === "failed" && <Note kind="error">{job.error || "It could not be done. Try it once more, or with another file."}</Note>}
      {squeezed && <Shrunk before={before} now={job.outBytes} />}
      {live && <div className="tl-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(job.progress * 100)} aria-label={job.name}>{job.status === "running" && <i style={{ scale: `${Math.max(0.03, job.progress)} 1` }} />}</div>}
      {sound && <audio src={fileUrl(job.url)} controls preload="metadata" className="w-full" />}
    </li>
  );
}

function Player({ file, url }) {
  const [blind, setBlind] = useState(false);
  if (blind) return <Note>This browser can't play this file. Our server opens many more kinds, so try it anyway.</Note>;
  return file.type.startsWith("video/") ? <video src={url} controls playsInline preload="metadata" className="tl-result-pic" onError={() => setBlind(true)} /> : <audio src={url} controls className="w-full" onError={() => setBlind(true)} />;
}

/** Why the button is off, and what to do about it. */
function refusal(file, limits) {
  if (limits?.jobsLeft === 0) return ["info", `That was your share of our server for today. It goes on ${newDay()}. Tools that work on your device have no limit.`];
  if (!file) return null;
  if (!file.size) return ["error", "This file is empty. Choose another one."];
  if (limits && file.size > limits.maxBytes) return ["error", `This file has ${sizeOf(file.size)}, and the server takes up to ${most(limits.maxBytes)}. Cut it into parts first, or record it in a smaller size.`];
  if (limits?.roomBytes < file.size) return ["info", limits.roomBytes < 1e6 ? "There is no room for your file right now. Delete a finished job here or try again in an hour." : `There is only room for ${most(limits.roomBytes)} right now. Delete a finished job here or try again in an hour.`];
  return null;
}

export default function ServerTool({ def, work }) {
  const file = work.files[0];
  const { values } = work.state;
  const [limits, setLimits] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [up, setUp] = useState(null); // 0…1 while the file is sent
  const [error, setError] = useState(null);
  const [offline, setOffline] = useState(false);
  const stop = useRef(null), misses = useRef(0), turn = useRef(0);
  const url = useUrl(file && /^(video|audio)\//.test(file.type) ? file : null);
  const left = useLeft(up);

  const look = useCallback(async (all) => {
    const mine = turn.current; // an answer from before a job was sent or deleted is old
    try {
      const [{ items }, l] = await Promise.all([toolbox("/jobs"), all ? toolbox("/limits") : null]);
      misses.current = 0; setOffline(false);
      if (l) setLimits(l);
      if (mine === turn.current) setJobs(items.filter((j) => j.kind === def.job));
    } catch (e) {
      if (e.code === "OFFLINE") { misses.current += 1; if (all || misses.current > 1) setOffline(true); } else if (all) setError(e);
    }
  }, [def]);
  useEffect(() => { look(true); return () => stop.current?.abort(); }, [look]);
  const live = jobs.some((j) => LIVE.includes(j.status)), sending = up != null;
  useEffect(() => {
    if (!live && !offline) return undefined;
    const id = setInterval(() => { if (!document.hidden) look(offline); }, offline ? 6000 : 1500);
    return () => clearInterval(id);
  }, [live, offline, look]);
  useEffect(() => { // back at the page: the day may be a new one, a job may be done
    const back = () => { if (!document.hidden) look(true); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [look]);
  useEffect(() => { // closing the page now would lose the upload
    if (!sending) return undefined;
    const ask = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [sending]);
  useEffect(() => setError(null), [file, values]);

  const start = async () => {
    setError(null);
    const ctl = new AbortController();
    stop.current = ctl;
    try {
      const options = def.options ? def.options(values, file) : values;
      setUp(0);
      const { job } = await send(`/jobs?kind=${def.job}&name=${encodeURIComponent(file.name)}&options=${encodeURIComponent(JSON.stringify(options))}`, file, setUp, ctl.signal);
      turn.current += 1;
      keepSent(job.id, file.size);
      setJobs((l) => [job, ...l.filter((j) => j.id !== job.id)]);
    } catch (e) { if (e.name !== "AbortError") setError(USED.includes(e.code) ? new ServerError(`${e.message.split(". ")[0].replace(/\.$/, "")}. It goes on ${newDay()}.`, e.code) : e); }
    setUp(null);
    look(true);
  };
  const drop = async (job) => {
    turn.current += 1;
    setJobs((l) => l.filter((j) => j.id !== job.id));
    try { await toolbox(`/jobs/${job.id}`, { method: "DELETE" }); } catch (e) { if (e.status !== 404) setError(e); }
    turn.current += 1;
    look(true);
  };
  const no = refusal(file, limits);
  const types = def.types ? `${def.types}, up` : "Up";

  return (
    <div className="tl-bench" data-form={file || jobs.length ? "" : undefined}>
      <div className="tl-panel">
        {!file && <DropZone accept={def.accept} open={(l) => work.setFiles(l)} title={def.title} note={limits ? `${types} to ${most(limits.maxBytes)} and ${Math.round(limits.maxSeconds / 60)} minutes` : def.types} />}
        {file && (
          <>
            {def.Stage ? <def.Stage file={file} url={url} values={values} onChange={(v) => work.set((s) => ({ ...s, values: { ...s.values, ...v } }))} /> : url && file.size > 0 && <Player key={url} file={file} url={url} />}
            <ul className="tl-files"><FileRow file={file} onRemove={() => work.setFiles([])} fixed={sending} /></ul>
            {def.fields?.length > 0 && <Fields fields={def.fields} values={values} onChange={(v) => work.set({ values: v })} />}
            <div className="tl-actions">
              {sending
                ? <Button variant="secondary" className="!min-h-[48px]" onClick={() => stop.current?.abort()} icon={<Square size={15} aria-hidden />}>Stop</Button>
                : <Button variant="primary" className="!min-h-[48px] !px-6" disabled={!!no || offline} onClick={start} icon={<Play size={16} aria-hidden />}>{def.verb ?? "Go"}</Button>}
              {sending && <span className="tl-hint" role="status">{up < 1 ? `${Math.round(up * 100)}% sent${left}` : "Sent, the server looks at it"}</span>}
            </div>
            {sending && <div className="tl-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(up * 100)} aria-label="Sending the file"><i style={{ scale: `${Math.max(0.03, up)} 1` }} /></div>}
          </>
        )}
        {offline && <Note kind="error">{sending || live ? "The connection to our server is gone. A job that has started goes on, and this page tries again every few seconds." : `Our server can't be reached right now.${file ? " Your file is still here, nothing was sent." : ""} This page tries again every few seconds.`}</Note>}
        {!offline && no && <Note kind={no[0]}>{no[1]}</Note>}
        {!offline && !no && error && <Note kind="error">{error.message}</Note>}
        <p className="tl-hint">The server deletes your file as soon as the job is done, and the result after {limits?.resultHours ?? 24} hours or when you press the bin.{limits?.jobsLeft > 0 && ` ${limits.jobsLeft} of ${limits.jobsPerDay} jobs left today.`}</p>
      </div>
      {(file || jobs.length > 0) && (
        <div className="tl-panel" data-empty={!jobs.length || undefined}>
          {jobs.length ? <ul className="tl-results">{jobs.map((j) => <Job key={j.id} job={j} onDrop={drop} />)}</ul> : <p className="tl-nothing">{sending ? "Keep this page open until the file is sent. After that you can close it." : "The result appears here. Once the file is sent, you can close the page while the server works."}</p>}
        </div>
      )}
    </div>
  );
}
