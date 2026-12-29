// Small controls used all over the editor. Buttons and sliders are the site's.
import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Tooltip } from 'antd';
import { RotateCcw, X } from 'lucide-react';
import { Button, Slider } from '../ui';
import { clamp, round } from '../../lib/editor/doc';

/** Icon-only button. `label` is its name and tooltip, `keys` the shortcut shown with it. `quiet` keeps the tooltip shut. */
export const IconBtn = forwardRef(function IconBtn({ label, icon: Icon, size = 17, keys, className = '', on, tip = true, quiet, placement, ...rest }, ref) {
  const button = (
    <Button ref={ref} variant="subtle" aria-label={label} aria-pressed={on} aria-keyshortcuts={keys} icon={<Icon size={size} strokeWidth={1.75} aria-hidden="true" />} className={`ed-icon ${className}`} {...rest} />
  );
  if (!tip) return button;
  return <Tooltip title={<Hint label={label} keys={keys} />} mouseEnterDelay={0.45} mouseLeaveDelay={0} placement={placement} trigger={['hover']} destroyOnHidden {...(quiet ? { open: false } : {})}>{button}</Tooltip>;
});

export const Hint = ({ label, keys }) => <span className="ed-hint">{label}{keys && <Keys of={keys} />}</span>;
const NAMES = { Mod: /mac|iphone|ipad/i.test(navigator.platform) ? '⌘' : 'Ctrl', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Delete: 'Del', Space: 'Space' };
export const Keys = ({ of }) => <span className="ed-keys">{(of === '+' ? [of] : of.split('+')).map((k) => <kbd key={k}>{NAMES[k] || k}</kbd>)}</span>;

export function Section({ title, children, action, open: start = true, id }) {
  const [open, setOpen] = useState(start);
  const body = useId();
  return (
    <section className="ed-section" data-open={open || undefined} id={id}>
      <header>
        <h3><button type="button" aria-expanded={open} aria-controls={body} onClick={() => setOpen((v) => !v)}><span className="ed-chevron" aria-hidden="true" />{title}</button></h3>
        {open && action}
      </header>
      {open && <div id={body} className="ed-section-body">{children}</div>}
    </section>
  );
}

/**
 * A labelled slider with the number beside it, which can be typed too.
 *   scale   what a value of 1 is shown as (100 for percent)
 *   keyed   { on, here, toggle }: the diamond that sets a keyframe
 *   show, read   turn the value into the number shown and back, when that isn't a plain factor
 */
export function Range({ label, value, min, max, step = 0.01, reset = 0, scale = 1, unit = '', onChange, keyed, accent, disabled, show, read }) {
  const shown = show ? show(value) : round(value * scale, step * scale < 1 ? 2 : 0);
  const [draft, setDraft] = useState(null);
  const id = useId();
  const settled = useRef(false);     // Enter and Escape have dealt with the text before the field loses focus
  const send = (raw) => {
    const n = Number(String(raw).replace(',', '.').replace(/[^\d.-]/g, ''));
    if (Number.isFinite(n) && raw !== '') onChange(clamp(read ? read(n) : n / scale, min, max));
  };
  const touched = Math.abs(value - reset) > step / 10;
  return (
    <div className="ed-range" data-touched={touched || undefined}>
      <span className="ed-range-label" id={id}>{label}</span>
      {touched && !disabled && <button type="button" className="ed-reset" onClick={() => onChange(reset)} aria-label={`Reset ${label.toLowerCase()}`}><RotateCcw size={12} aria-hidden="true" /></button>}
      <label className="ed-num">
        <input
          type="text" inputMode="decimal" disabled={disabled} aria-label={label}
          value={draft ?? `${shown}${unit}`}
          onFocus={(e) => { settled.current = false; setDraft(String(shown)); requestAnimationFrame(() => e.target.select?.()); }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => { if (!settled.current && draft !== null && draft !== String(shown)) send(draft); setDraft(null); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { send(draft); settled.current = true; e.currentTarget.blur(); }
            if (e.key === 'Escape') { settled.current = true; setDraft(null); e.currentTarget.blur(); }
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              const next = clamp(value + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1), min, max);
              onChange(next); setDraft(String(show ? show(next) : round(next * scale, 2)));
            }
          }}
        />
      </label>
      {keyed && <KeyDot {...keyed} label={label} />}
      <Slider min={min} max={max} step={step} value={value} onChange={onChange} disabled={disabled} accent={accent} tooltip={{ open: false }} ariaLabelledByForHandle={id} included={min >= 0} />
    </div>
  );
}

/** The diamond of a keyframe: filled on a key, outlined when the property moves, faint otherwise. */
export function KeyDot({ on, here, toggle, label }) {
  const text = here ? `Remove this keyframe of: ${label.toLowerCase()}` : `Set a keyframe here for: ${label.toLowerCase()}`;
  return (
    <Tooltip title={text} mouseEnterDelay={0.45} destroyOnHidden>
      <button type="button" className="ed-keydot" data-on={on || undefined} data-here={here || undefined} aria-pressed={!!here} aria-label={text} onClick={toggle}><i /></button>
    </Tooltip>
  );
}

export function Choice({ label, value, options, onChange, wide, hideLabel }) {
  const name = useId();
  return (
    <fieldset className="ed-choice" data-wide={wide || undefined}>
      <legend className={hideLabel ? 'sr-only' : ''}>{label}</legend>
      <div>
        {options.map((o) => (
          <label key={o.value} data-on={value === o.value || undefined} title={o.title}>
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} aria-label={o.icon ? o.label : undefined} />
            {o.icon ? <o.icon size={16} strokeWidth={1.75} aria-hidden="true" /> : <span>{o.label}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle({ label, hint, checked, onChange, disabled }) {
  return (
    <label className="ed-toggle" data-disabled={disabled || undefined}>
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" checked={!!checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <i aria-hidden="true" />
    </label>
  );
}

export function Color({ label, value, onChange, alpha }) {
  const id = useId();
  const solid = /^#[0-9a-f]{6}/i.test(value || '') ? value.slice(0, 7) : '#000000';
  return (
    <div className="ed-color">
      <label htmlFor={id}>{label}</label>
      {alpha && <Button size="small" variant="subtle" aria-pressed={!value} onClick={() => onChange(value ? null : '#000000')}>None</Button>}
      <span className="ed-swatch" data-none={!value || undefined} style={{ '--c': value || 'transparent' }}>
        <input id={id} type="color" value={solid} onChange={(e) => onChange(e.target.value)} />
      </span>
    </div>
  );
}

export function Pick({ label, value, options, onChange }) {
  const id = useId();
  return (
    <div className="ed-pick">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

// ── Dialog ─────────────────────────────────────────────────────

/** A native modal dialog: focus stays inside, Escape closes, focus goes back afterwards. `sheet` slides up on phones. */
export function Dialog({ open, onClose, title, children, footer, wide, className = '', sheet = true, hideTitle, must }) {
  const ref = useRef(null);
  const titleId = useId();
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  useLayoutEffect(() => {
    const el = ref.current;
    if (open && el && !el.open) {
      el.showModal();
      // Left alone, the browser would pick the close button.
      (el.querySelector('[data-first]') || document.getElementById(titleId))?.focus({ preventScroll: true });
    }
    if (!open && el?.open) el.close();
  }, [open, mounted, titleId]);
  useEffect(() => {
    if (open || !mounted) return undefined;
    const t = setTimeout(() => setMounted(false), 200);
    return () => clearTimeout(t);
  }, [open, mounted]);
  const kept = useRef(null);
  if (open) kept.current = { title, children, footer };
  if (!mounted) return null;
  const shown = kept.current;
  return createPortal(
    <dialog
      ref={ref} className={`ed-dialog ${className}`} data-wide={wide || undefined} data-sheet={sheet || undefined} aria-labelledby={titleId} data-lenis-prevent
      {...OWN}
      onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); onClose(); } }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="ed-dialog-box">
        <header className={hideTitle ? 'sr-only' : 'ed-dialog-head'}>
          <h2 id={titleId} tabIndex={-1}>{shown.title}</h2>
          {!hideTitle && !must && <IconBtn label="Close" icon={X} onClick={onClose} tip={false} />}
        </header>
        <div className="ed-dialog-body">{shown.children}</div>
        {shown.footer && <footer className="ed-dialog-foot">{shown.footer}</footer>}
      </div>
    </dialog>,
    document.body,
  );
}

/** Asks before something that can't be undone. */
export function Confirm({ open, onClose, title, children, action = 'Delete', onConfirm, danger = true }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const close = () => { setError(null); onClose(); };
  const go = async () => {
    setBusy(true); setError(null);
    try { await onConfirm(); close(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onClose={close} title={title} footer={<><Button onClick={close} data-first>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} loading={busy} onClick={go}>{action}</Button></>}>
      <div className="ed-prose">{children}</div>
      {error && <p role="alert" className="ed-error">{error}</p>}
    </Dialog>
  );
}

/**
 * Menus and dialogs sit at the end of the page, but React sends their events on to where they were
 * written, for example the timeline, which would take the pointer away from them.
 */
const hold = (e) => e.stopPropagation();
const OWN = { onPointerDown: hold, onPointerMove: hold, onPointerUp: hold, onClick: hold, onDoubleClick: hold, onWheel: hold, onDragStart: hold };

// ── Menu ───────────────────────────────────────────────────────

/** A list of actions next to `anchor` (an element, or { x, y } for a right click). */
export function MenuList({ anchor, items, label, onClose }) {
  const ref = useRef(null);
  const back = useRef(document.activeElement);
  const leave = (refocus) => { if (refocus) (anchor.focus ? anchor : back.current)?.focus?.(); onClose(); };
  useLayoutEffect(() => {
    const el = ref.current;
    el.showPopover?.();
    const a = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: anchor.x, right: anchor.x, top: anchor.y, bottom: anchor.y };
    const { offsetWidth: w, offsetHeight: h } = el;
    const left = anchor.getBoundingClientRect ? a.right - w : a.left;
    const below = a.bottom + 6 + h < window.innerHeight - 8;
    el.style.left = `${clamp(left, 8, Math.max(8, window.innerWidth - w - 8))}px`;
    el.style.top = `${Math.max(8, below ? a.bottom + 6 : a.top - h - 6)}px`;
    el.querySelector('[role=menuitem]:not(:disabled)')?.focus({ preventScroll: true });
  }, [anchor]);
  useEffect(() => {
    const away = (e) => { if (!ref.current?.contains(e.target) && !(anchor.contains?.(e.target))) onClose(); };
    document.addEventListener('pointerdown', away, true);
    window.addEventListener('resize', onClose);
    return () => { document.removeEventListener('pointerdown', away, true); window.removeEventListener('resize', onClose); };
  }, [anchor, onClose]);
  const onKeyDown = (e) => {
    e.stopPropagation();
    const all = [...ref.current.querySelectorAll('[role=menuitem]:not(:disabled)')];
    const i = all.indexOf(document.activeElement);
    const to = { ArrowDown: (i + 1) % all.length, ArrowUp: (i - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); all[to]?.focus(); } else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); leave(true); }
  };
  return createPortal(
    <div ref={ref} role="menu" aria-label={label} popover="manual" className="ed-menu" {...OWN} onKeyDown={onKeyDown} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}>
      {items.filter(Boolean).map((it, i) => (it === '-' ? <hr key={`line${i}`} /> : (
        <Button key={it.label} variant="subtle" role="menuitem" tabIndex={-1} disabled={it.disabled} className={it.danger ? 'ed-danger' : ''}
          icon={it.icon && <it.icon size={16} strokeWidth={1.75} aria-hidden="true" />}
          onClick={() => { leave(true); it.run(); }}>
          <span>{it.label}</span>{it.keys && <Keys of={it.keys} />}
        </Button>
      )))}
    </div>,
    document.body,
  );
}

export function MenuBtn({ label, icon, items, className, ...rest }) {
  const [anchor, setAnchor] = useState(null);
  return (
    <>
      <IconBtn label={label} icon={icon} className={className} aria-haspopup="menu" aria-expanded={!!anchor} quiet={!!anchor} {...rest}
        onClick={(e) => { e.stopPropagation(); const el = e.currentTarget; setAnchor(anchor ? null : el); }} />
      {anchor && <MenuList anchor={anchor} label={label} items={typeof items === 'function' ? items() : items} onClose={() => setAnchor(null)} />}
    </>
  );
}
