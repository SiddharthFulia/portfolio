import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import IconBtn from './IconBtn';

const EXIT_MS = 200;

// A native modal <dialog>: the browser traps focus, makes the page behind it
// inert, closes on Escape and gives focus back when it closes.
//   side: undefined (centred) | 'left' | 'right' (drawer)
export default function Dialog({ open, onClose, title, hideTitle = false, side, wide = false, children, footer }) {
  const ref = useRef(null);
  const titleId = useId();
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  useLayoutEffect(() => {
    const el = ref.current;
    if (open && !el.open) el.showModal();
    if (!open && el?.open) el.close();
  }, [open, mounted]);

  // Keep the content while the closing animation plays.
  useEffect(() => {
    if (open || !mounted) return undefined;
    const t = setTimeout(() => setMounted(false), EXIT_MS);
    return () => clearTimeout(t);
  }, [open, mounted]);

  // While closing, show what was there; the caller has often cleared it already.
  const content = useRef(null);
  if (open) content.current = { title, children, footer };

  if (!mounted) return null;
  const shown = content.current;
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-side={side}
      data-wide={wide || undefined}
      data-lenis-prevent
      className="sw-dialog"
      onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
    >
      <div className="sw-dialog-box">
        <header className={hideTitle ? 'sr-only' : 'sw-dialog-head'}>
          <h2 id={titleId}>{shown.title}</h2>
          {!hideTitle && <IconBtn label="Close" icon={X} onClick={onClose} />}
        </header>
        {shown.children}
        {shown.footer && <footer className="sw-dialog-foot">{shown.footer}</footer>}
      </div>
    </dialog>
  );
}
