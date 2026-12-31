// The pieces the wide panel and the phone sheet share: a tool, a shelf of tools,
// the front of a drawer, the vault line.
import { forwardRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { CloseOutlined, LockOutlined, UnlockOutlined } from "@ant-design/icons";
import { Button } from "../../../ui";
import { useVault } from "../../../../contexts/VaultContext";
import { matchAI } from "../../../../data/aiStudios";
import { countOf } from "../../../../data/collections";
import { VAULT_PAGES, isNew } from "../../../../data/routes";
import { LIGHTS_OUT } from "../../../../data/workbench";
import { lightsOut } from "../../../effects/flashlight/lights";
import { Crop } from "./pictures";

/** Is this entry the page that is open right now? */
export function useIsHere() {
  const { pathname, search } = useLocation();
  const open = matchAI(pathname, search).page?.path;
  return (r) => (open ? r.path === open : r.path === pathname || r.path === pathname + search);
}

/** One tool: its name, what it is in plain words. `onPoint` hears the pointer and the focus. Only the light switch is not a link. */
export const Tool = forwardRef(function Tool({ entry, hue, here, onPoint, onClose, className = "", what = entry.what, children }, ref) {
  const [Tag, does] = entry === LIGHTS_OUT ? ["button", { type: "button", onClick: (e) => { lightsOut(e); onClose(); } }] : [Link, { to: entry.path, onClick: onClose }];
  return (
    <Tag
      ref={ref}
      {...does}
      data-wb-item
      aria-current={here ? "page" : undefined}
      onPointerEnter={onPoint && ((e) => e.pointerType === "mouse" && onPoint(entry, e.currentTarget))}
      onFocus={onPoint && ((e) => onPoint(entry, e.currentTarget, true))}
      style={hue ? { "--h": hue } : undefined}
      className={`wb-tool text-left ${className}`}
    >
      {children}
      <span className="wb-name">
        {entry.title}
        {isNew(entry) && <span className="wb-new">New</span>}
        {entry.vault && <LockOutlined className="text-[11px]" style={{ color: "var(--fuchsia)" }} title="Needs the vault password" />}
      </span>
      {what && <span className="wb-what">{what}</span>}
    </Tag>
  );
});

/** A heading with its rule, and the tools under it. */
export function Shelf({ shelf, isHere, onPoint, onClose, className = "", children }) {
  const id = `wb-${shelf.id}`;
  return (
    <section aria-labelledby={id} style={{ "--h": shelf.hue, "--n": shelf.items.length }} className={`wb-shelf ${className}`}>
      <p id={id} className="wb-label">{shelf.label}</p>
      <ul>
        {shelf.items.map((r) => <li key={r.path}><Tool entry={r} here={isHere(r)} onPoint={onPoint} onClose={onClose} /></li>)}
        {children}
      </ul>
    </section>
  );
}

/**
 * The front of a drawer: three of its pictures fanned out, its page, and a handle
 * that pulls it open. Where room is short the handle is all there is, with the
 * name on it: the way to the page itself is then inside the drawer.
 */
export function DrawerFront({ drawer, open, here, onPull, onPoint, onClose }) {
  const n = countOf(drawer.id);
  return (
    <div className="wb-front" data-open={open || undefined} style={{ "--h": drawer.hue }}>
      <Link to={drawer.page.path} tabIndex={-1} aria-hidden onClick={onClose} className="wb-fan">
        {drawer.fan.map((p) => <Crop key={p.card ?? p.media ?? p.icon} entry={p} className="wb-fan-card" />)}
      </Link>
      <div className="min-w-0">
        <Tool entry={drawer.page} here={here} onPoint={onPoint} onClose={onClose} />
        <button
          type="button" data-wb-item aria-expanded={open} aria-label={`${drawer.page.title}: all ${n} ${drawer.noun}`}
          onPointerEnter={onPoint && ((e) => e.pointerType === "mouse" && onPoint(drawer.page, e.currentTarget))}
          onFocus={onPoint && ((e) => onPoint(drawer.page, e.currentTarget, true))}
          onClick={onPull} className="wb-pull"
        >
          <span className="wb-pull-name">{drawer.page.title}</span>
          <span className="wb-pull-all">{open ? "Close" : `All ${n} ${drawer.noun}`}</span>
          <span className="wb-pull-count"><span>{n}</span>{open && <CloseOutlined className="text-[13px]" />}</span>
        </button>
      </div>
    </div>
  );
}

/** Locked or unlocked, the two rooms behind it, and the button that changes it. */
export function VaultLine({ isHere, onPoint, onClose, className = "" }) {
  const { isUnlocked, openLoginModal, logout } = useVault();
  return (
    <div className={`wb-vault ${className}`} style={{ "--h": isUnlocked ? "var(--cat-game)" : "var(--fuchsia)" }}>
      <span aria-hidden className="wb-vault-lock">{isUnlocked ? <UnlockOutlined /> : <LockOutlined />}</span>
      <p className="mr-auto whitespace-nowrap pr-2 text-[14px] font-semibold text-ink-1">Vault {isUnlocked ? "unlocked" : "locked"}</p>
      {VAULT_PAGES.map((r) => (
        <Link
          key={r.path} to={r.path} data-wb-item aria-current={isHere(r) ? "page" : undefined} onClick={onClose}
          onPointerEnter={onPoint && ((e) => e.pointerType === "mouse" && onPoint(r, e.currentTarget))}
          onFocus={onPoint && ((e) => onPoint(r, e.currentTarget, true))}
          className="wb-vault-link"
        >
          {r.title}
        </Link>
      ))}
      <Button
        variant={isUnlocked ? "secondary" : "accent"}
        className="!h-auto !min-h-[44px] !rounded-full !px-5 !font-semibold"
        data-wb-item
        onClick={() => { if (isUnlocked) logout(); else openLoginModal(); onClose(); }}
      >
        {isUnlocked ? "Log out" : "Unlock"}
      </Button>
    </div>
  );
}
