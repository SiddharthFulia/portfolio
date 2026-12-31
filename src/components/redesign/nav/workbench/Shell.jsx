// The Workbench, as far as the first page load needs it: the frame that drops
// from the header, its keyboard and focus rules, and the loading of what is
// inside. The contents (and every picture) are a separate download, fetched once
// the page has settled, or at once when somebody opens the menu first.
//
//   <WorkbenchMenu open onClose onGone toggleRef />     the wide panel, lg and up
//   <PhoneMenu open onClose onGone toggleRef … />       the sheet behind the menu button
//   onGone: it has faded out, a moment after it was closed
//
// Navbar.jsx owns open/closed, Escape, presses outside and the scroll lock. It
// finds the panel by [data-nav-menu]. Rendered into <body>, because a fixed
// child of the glass header would be placed and clipped by the header.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DRAWERS, SHELVES } from "../../../../data/workbench";
import "./shell.css";

let contents = null;
let loading = null;
const load = () => (loading ??= import("./index").then((m) => (contents = m)).catch((err) => { loading = null; throw err; }));

/** Fetch the contents when the browser has nothing better to do. */
function usePreload() {
  useEffect(() => {
    if (contents || navigator.connection?.saveData) return undefined;
    let idle = 0;
    const quiet = () => { idle = window.requestIdleCallback ? requestIdleCallback(() => load().catch(() => {}), { timeout: 4000 }) : setTimeout(() => load().catch(() => {}), 1500); };
    if (document.readyState === "complete") quiet();
    else window.addEventListener("load", quiet, { once: true });
    return () => {
      window.removeEventListener("load", quiet);
      if (window.cancelIdleCallback) cancelIdleCallback(idle); else clearTimeout(idle);
    };
  }, []);
}

/** What the menu falls back to if its contents can't be downloaded: every tool, as plain links. */
function PlainList({ onClose }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 p-5 sm:grid-cols-3 lg:grid-cols-5">
      {[...SHELVES.flatMap((s) => s.items), ...DRAWERS.map((d) => d.page)].map((r) => (
        <li key={r.path}><Link to={r.path} onClick={onClose} className="flex min-h-[44px] items-center text-[15px] font-semibold text-ink-1">{r.title}</Link></li>
      ))}
    </ul>
  );
}

function Contents({ name, onClose, ...props }) {
  const [state, setState] = useState(contents ? "ready" : "loading");
  useEffect(() => {
    if (state !== "loading") return undefined;
    let here = true;
    load().then(() => here && setState("ready"), () => here && setState("failed"));
    return () => { here = false; };
  }, [state]);
  if (state === "failed") return <PlainList onClose={onClose} />;
  if (state === "loading") return <div className="wb-wait" role="status"><span className="sr-only">Opening the Workbench</span></div>;
  const Body = contents[name];
  return <Body onClose={onClose} {...props} />;
}

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled)';
const tabStops = (root) => [...root.querySelectorAll(FOCUSABLE)].filter((el) => el.tabIndex >= 0 && el.getClientRects().length && !el.closest("[inert]"));

/**
 * The panel sits at the end of <body>, the button that opens it in the header.
 * This joins them for the Tab key, and closes the menu when focus goes elsewhere.
 */
function useFocusPath(open, onClose, toggleRef, boxRef) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== "Tab" || !boxRef.current) return;
      const at = document.activeElement;
      const toggle = toggleRef.current;
      const stops = tabStops(boxRef.current);
      let to = null;
      if (at === toggle && !e.shiftKey) to = stops[0];
      else if (at === stops[0] && e.shiftKey) to = toggle;
      else if (at === stops.at(-1) && !e.shiftKey) {
        const bar = tabStops(toggle?.closest("header") ?? document.body);
        to = bar[bar.indexOf(toggle) + 1] ?? toggle;
      }
      if (to) { e.preventDefault(); to.focus(); }
    };
    const onFocus = (e) => {
      if (!boxRef.current?.contains(e.target) && !toggleRef.current?.contains(e.target)) onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("focusin", onFocus); };
  }, [open, onClose, toggleRef, boxRef]);
}

const DROP = { type: "spring", stiffness: 520, damping: 40, mass: 0.85 };
const LIFT = { duration: 0.15, ease: [0.4, 0, 1, 1] };

/** The moving box. On its own, so that AnimatePresence gets a child without a ref. */
function Box({ boxRef, className, hinge, away, reduce, children }) {
  return (
    <motion.nav
      ref={boxRef}
      aria-label="Workbench"
      data-nav-menu
      data-workshop-dropdown
      data-lenis-prevent
      className={`wb ${className}`}
      style={{ transformPerspective: 1500, transformOrigin: `${hinge} 0px` }}
      initial={away}
      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      exit={{ ...away, transition: LIFT }}
      transition={reduce ? { duration: 0.01 } : { ...DROP, opacity: { duration: 0.12 } }}
    >
      {children}
    </motion.nav>
  );
}

function Frame({ open, onClose, onGone, toggleRef, className, media, tilt, children }) {
  const boxRef = useRef(null);
  const reduce = useReducedMotion();
  const close = useRef(onClose);
  close.current = onClose;
  const [shut] = useState(() => () => close.current());
  useFocusPath(open, shut, toggleRef, boxRef);

  // Turning a tablet can hide the button this menu belongs to.
  useEffect(() => {
    if (!open) return undefined;
    const mq = window.matchMedia(media);
    const onChange = () => { if (!mq.matches) shut(); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [open, media, shut]);

  // The page behind stays put. <html> is what scrolls here, so that is what has to
  // hold still; its scrollbar-gutter keeps the width, and nothing moves sideways.
  useEffect(() => {
    if (!open) return undefined;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = before; };
  }, [open]);

  // It swings from under the button that was pressed.
  const [hinge, setHinge] = useState("50%");
  useLayoutEffect(() => {
    const b = toggleRef.current?.getBoundingClientRect();
    if (open && b && boxRef.current) setHinge(`${Math.round(b.left + b.width / 2 - boxRef.current.offsetLeft)}px`);
  }, [open, toggleRef]);

  const away = reduce ? { opacity: 0 } : { opacity: 0, y: -14, rotateX: tilt, scale: 0.985 };
  return createPortal(
    <AnimatePresence onExitComplete={onGone}>
      {open && (
        <motion.div key="shade" aria-hidden data-lenis-prevent className="wb-shade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} />
      )}
      {open && (
        <Box key="menu" boxRef={boxRef} className={className} hinge={hinge} away={away} reduce={reduce}>{children(shut)}</Box>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function WorkbenchMenu(props) {
  usePreload();
  return (
    <Frame {...props} media="(min-width: 1024px)" tilt={-9} className="wb-panel">
      {(shut) => <Contents name="Bench" onClose={shut} />}
    </Frame>
  );
}

export function PhoneMenu({ pages, theme, toggleTheme, ...props }) {
  return (
    <Frame {...props} media="(max-width: 1023.98px)" tilt={0} className="wb-sheet">
      {(shut) => <Contents name="Pocket" onClose={shut} pages={pages} theme={theme} toggleTheme={toggleTheme} />}
    </Frame>
  );
}
