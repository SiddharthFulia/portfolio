// StatusChip — one status vocabulary for every studio job card / detail
// header. Normalises the many backend spellings (queued/pending,
// processing/running/generating, completed/done/succeeded, failed/error)
// into four tones drawn from the token layer:
//   queued  → neutral surface   running → accent (amber)
//   done    → emerald           failed  → rose
//
//   <StatusChip status={job.status} />
//   <StatusChip status="processing" size="sm" />
//
// `accent-emerald` / `accent-rose` come from tailwind.config's semantic
// accent scale — never raw palette greens/reds, so both themes hold.
const NORMALISE = {
  queued: "queued", pending: "queued", waiting: "queued",
  processing: "running", running: "running", generating: "running",
  rendering: "running", analyzing: "running", uploading: "running",
  completed: "done", done: "done", succeeded: "done", success: "done", ready: "done",
  failed: "failed", error: "failed", cancelled: "failed", canceled: "failed",
};

const TONES = {
  queued:  "border-line bg-surface-2/80 text-ink-2",
  running: "border-accent/40 bg-accent/10 text-accent",
  done:    "border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald",
  failed:  "border-accent-rose/40 bg-accent-rose/10 text-accent-rose",
};

export function normaliseStatus(status) {
  return NORMALISE[String(status || "").toLowerCase()] || "queued";
}

export default function StatusChip({ status, label, size = "md", className = "", pulse = true }) {
  const tone = normaliseStatus(status);
  const sizing = size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-semibold uppercase tracking-wider ${sizing} ${TONES[tone]} ${className}`}
    >
      <span
        aria-hidden
        className={`h-1.5 w-1.5 rounded-full bg-current ${tone === "running" && pulse ? "motion-safe:animate-pulse" : ""}`}
      />
      {label || status || "queued"}
    </span>
  );
}
