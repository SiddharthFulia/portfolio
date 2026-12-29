// EmptyState — a designed empty for studio libraries. Never a bare
// "no items": icon tile, a line of copy, an example prompt the visitor
// can picture, and (optionally) a primary action from the parent.
//
//   <EmptyState
//     icon={<VideoCameraOutlined />}
//     title="No renders yet"
//     hint="Your finished videos land here, thumbnails and all."
//     example={`Try: "a slow dolly through a neon market"`}
//     action={<Button variant="primary" onClick={…}>Generate one</Button>}
//   />
import "../motion/motion.css";

export default function EmptyState({ icon, title, hint, example, action, className = "" }) {
  return (
    <div className={`glass-surface rounded-card flex flex-col items-center gap-3 px-6 py-12 text-center ${className}`}>
      {icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface-2 text-xl text-accent mo-pop" aria-hidden>
          {icon}
        </div>
      )}
      <p className="text-base font-semibold text-ink-1">{title}</p>
      {hint && <p className="max-w-sm text-sm leading-relaxed text-ink-2">{hint}</p>}
      {example && (
        <p className="max-w-sm rounded-lg border border-line bg-surface-2/70 px-3 py-1.5 font-mono text-xs text-ink-3">
          <span className="mo-type block">{example}</span>
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
