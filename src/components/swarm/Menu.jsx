import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../ui';
import IconBtn from './IconBtn';

// A button with a small list of actions.
//   items: [{ label, icon, onSelect, danger? }]
export default function Menu({ label, icon, items, className }) {
  const [anchor, setAnchor] = useState(null);   // the button, while open
  const list = useRef(null);
  const open = !!anchor;

  const close = (refocus) => {
    if (refocus) anchor?.focus();
    setAnchor(null);
  };

  useLayoutEffect(() => {
    const el = list.current;
    if (!open || !el) return;
    // The popover API puts the list above everything, dialogs included.
    el.showPopover?.();
    const a = anchor.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = el;
    const below = a.bottom + 6 + h < window.innerHeight - 8;
    el.style.left = `${Math.max(8, Math.min(a.right - w, window.innerWidth - w - 8))}px`;
    el.style.top = `${Math.max(8, below ? a.bottom + 6 : a.top - h - 6)}px`;
    el.querySelector('[role=menuitem]')?.focus({ preventScroll: true });
  }, [open, anchor]);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!list.current?.contains(e.target) && !anchor.contains(e.target)) setAnchor(null); };
    const gone = () => setAnchor(null);
    // Only when the button itself moves; the chat scrolls by itself all the time.
    const moved = (e) => { if (e.target.contains?.(anchor)) gone(); };
    document.addEventListener('pointerdown', away, true);
    window.addEventListener('scroll', moved, true);
    window.addEventListener('resize', gone);
    return () => {
      document.removeEventListener('pointerdown', away, true);
      window.removeEventListener('scroll', moved, true);
      window.removeEventListener('resize', gone);
    };
  }, [open, anchor]);

  const onKeyDown = (e) => {
    const options = [...list.current.querySelectorAll('[role=menuitem]')];
    const i = options.indexOf(document.activeElement);
    const go = { ArrowDown: (i + 1) % options.length, ArrowUp: (i - 1 + options.length) % options.length, Home: 0, End: options.length - 1 }[e.key];
    if (go !== undefined) { e.preventDefault(); options[go].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === 'Tab') close(true);
  };

  return (
    <>
      <IconBtn
        label={label}
        icon={icon}
        className={className}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => { const el = e.currentTarget; setAnchor(open ? null : el); }}
      />
      {open && (
        <div ref={list} role="menu" aria-label={label} tabIndex={-1} popover="manual" className="sw-menu" onKeyDown={onKeyDown}>
          {items.map(({ label: text, icon: Icon, onSelect, danger }) => (
            <Button
              key={text}
              variant="subtle"
              role="menuitem"
              tabIndex={-1}
              icon={<Icon size={16} strokeWidth={1.75} aria-hidden="true" />}
              className={`sw-menu-item ${danger ? 'sw-danger' : ''}`}
              onClick={() => { close(true); onSelect(); }}
            >
              {text}
            </Button>
          ))}
        </div>
      )}
    </>
  );
}
