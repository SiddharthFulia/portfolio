// /ai/video/edit/library — finished exports of this browser's projects
// (components/editor/FinishedList.jsx), and below them the saved edits:
//
// - Anonymous: sees what was imported in this browser (lib/ownWork.js).
// - Vault-unlocked: sees everything + can delete (single + bulk).
// - Hover preview: each tile autoplays the MP4 muted on hover, falls
//   back to the lazy-extracted poster jpg in the resting state.
// - Bulk select via checkbox in tile corner → bottom action bar → POST
//   /api/edit/bulk-delete.

import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Modal } from "antd";
import { notice } from "../lib/notice";
import {
  AppstoreOutlined,
  CheckOutlined,
  DeleteOutlined,
  LockOutlined,
  ReloadOutlined,
  ScissorOutlined,
  PlayCircleOutlined,
  ImportOutlined,
  LoadingOutlined,
  DownloadOutlined,
  EyeOutlined,
} from "@ant-design/icons";
import { useVault } from "../contexts/VaultContext";
import { placeOrder } from "../api/order";
import { del, post } from "../api/request";
import { Button } from "../components/ui";
import VideoLightbox from "../components/aiVideo/VideoLightbox";
import saveVideo from "../components/aiVideo/saveVideo";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import EmptyState from "../components/redesign/studio/EmptyState";
import FinishedList from "../components/editor/FinishedList";
import { followText } from "../components/effects/follow-text";
import { keepOwn, ownWork } from "../lib/ownWork";
import { plain, readAnswer } from '../lib/plainError';

const BE_URL = import.meta.env.VITE_BE_URL || "http://localhost:4001";

const fmtBytes = (b) => {
  if (!b && b !== 0) return "—";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

const fmtDate = (iso) => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString([], {
      year: "numeric", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch { return iso; }
};

function vaultHeaders() {
  try {
    const t = localStorage.getItem("sid-vault-token");
    return t ? { Authorization: `Bearer ${t}` } : {};
  } catch { return {}; }
}

export default function VideoLibrary() {
  const { isUnlocked, requireUnlock } = useVault();

  const [items, setItems]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]       = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [importing, setImporting] = useState(false);
  const importInputRef = useRef(null);
  const [viewing, setViewing] = useState(null);   // {url, title} | null

  // `loading` only covers the first load: a refresh keeps the grid on screen
  const fetchList = async () => {
    setRefreshing(true);
    setError(null);
    try {
      // The server lists them for the Vault only.
      let list = ownWork("edit");
      if (isUnlocked) {
        const res = await fetch(`${BE_URL}/api/edit/list`, { headers: vaultHeaders() });
        const body = await readAnswer(res);
        if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`);
        list = body?.data?.items || [];
      }
      setItems(list);
      // rows that are gone can't stay selected
      setSelected((s) => new Set(list.filter((it) => s.has(it.id)).map((it) => it.id)));
    } catch (e) {
      setError(plain(e.message) || "The list did not load. Try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Re-fetch whenever vault state changes: unlocked shows everything,
  // locked only what was imported here.
  useEffect(() => { fetchList(); /* eslint-disable-next-line */ }, [isUnlocked]);

  // Manual import path — any MP4 sitting on the user's machine
  // (e.g. a download from Montage's Export, or anywhere
  // else) gets dropped into the same library used by Splice.
  const onImportFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > 500 * 1024 * 1024) {
      notice.error("File is over the 500 MB limit");
      return;
    }
    if (!f.type?.startsWith("video/")) {
      notice.error("Pick a video file");
      return;
    }
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("video", f);
      const baseName = f.name.replace(/\.[^.]+$/, "").slice(0, 80);
      fd.append("title", baseName || "Imported video");
      const res = await placeOrder("/api/edit/upload", f, (key) => fetch(`${BE_URL}/api/edit/upload`, {
        method:  "POST",
        body:    fd,
        headers: { ...vaultHeaders(), ...key },
      }));
      const body = await readAnswer(res);
      if (!res.ok) throw new Error(body?.message || `Import failed: ${res.status}`);
      if (!body?.data?.vault) keepOwn("edit", body?.data);
      notice.success(`Imported ${baseName}`);
      fetchList();
    } catch (err) {
      notice.error(err.message || "Import failed");
    } finally {
      setImporting(false);
    }
  };

  const allSelected = useMemo(
    () => items.length > 0 && items.every((it) => selected.has(it.id)),
    [items, selected]
  );

  const toggleOne = (id) => {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(items.map((it) => it.id)));
  };

  // Deleting is offered with the Vault open. Silent gate for a login that ran
  // out since then: we do NOT prompt before the user has actually
  // tried to delete something. Once they confirm the delete dialog,
  // if their token is missing/expired we open the login modal, wait
  // for unlock, then run the request. If they cancel the login modal
  // the delete just doesn't happen — no toast, no banner, no nag.
  const deleteOne = (id, title) => {
    Modal.confirm({
      title: `Delete "${title}"?`,
      content: "The video is deleted for everybody. This cannot be undone.",
      okText: "Delete",
      okButtonProps: { danger: true },
      onOk: async () => {
        const ok = await requireUnlock();
        if (!ok) return;
        try {
          await del(`/api/edit/${id}`);
          notice.success("Deleted");
          fetchList();
        } catch (e) {
          notice.error(e.message || "Delete failed");
        }
      },
    });
  };

  const deleteBulk = () => {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    Modal.confirm({
      title: `Delete ${ids.length} video${ids.length === 1 ? "" : "s"}?`,
      content: "The selected videos are deleted for everybody. This cannot be undone.",
      okText: "Delete all",
      okButtonProps: { danger: true },
      onOk: async () => {
        const ok = await requireUnlock();
        if (!ok) return;
        try {
          const body = await post("/api/edit/bulk-delete", { ids });
          notice.success(`Deleted ${body.data.ok} / ${body.data.total}`);
          setSelected(new Set());
          fetchList();
        } catch (e) {
          notice.error(e.message || "Bulk delete failed");
        }
      },
    });
  };

  const total = items.length;
  const publicCount  = items.filter((i) => !i.vault).length;
  const vaultCount   = items.filter((i) => i.vault).length;

  return (
    <div className="relative min-h-screen w-full bg-bg text-ink-1 page-top pb-32 px-4 sm:px-6 overflow-hidden">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />

      <div className="relative z-10 max-w-6xl mx-auto">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 ref={followText} className="text-h1 text-ink-1">
              Finished <span className="serif-accent text-grad">videos</span>
            </h1>
          </div>
          <Link
            to="/ai/video/edit"
            className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2 rounded-xl bg-accent text-accent-ink hover:opacity-90 text-sm font-semibold transition-opacity"
          >
            <ScissorOutlined /> Projects
          </Link>
        </header>

        <FinishedList />

        <div className="mt-14 mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-ink-1">Saved edits</h2>
            <p className="mt-2 text-sm text-ink-2 flex items-center gap-3 flex-wrap">
              {isUnlocked ? (
                <>
                  <span>{total} total</span>
                  <span>·</span>
                  <span>{publicCount} public</span>
                  <span>·</span>
                  <span className="text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]">{vaultCount} private (vault)</span>
                </>
              ) : (
                <span>Videos you import in this browser.</span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              ref={importInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={onImportFile}
            />
            <button
              onClick={() => importInputRef.current?.click()}
              disabled={importing}
              title="Import any MP4 from your device (e.g. an Export from the timeline editor)"
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-xl border border-accent-rose/40 bg-accent-rose/10 hover:bg-accent-rose/20 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {importing ? <LoadingOutlined /> : <ImportOutlined />}
              {importing ? "Importing…" : "Import from device"}
            </button>
            <button
              onClick={fetchList}
              title="Refresh"
              aria-label="Refresh"
              disabled={refreshing}
              className="inline-flex items-center justify-center h-11 w-11 rounded-xl border border-line-strong bg-ink-1/[0.04] hover:bg-ink-1/[0.08] text-ink-1 text-sm transition-colors"
            >
              <ReloadOutlined spin={refreshing} />
            </button>
          </div>
        </div>

        {/* Multi-select control row */}
        {isUnlocked && items.length > 0 && (
          <div className="mb-4 flex items-center gap-3 text-xs">
            <button
              onClick={toggleAll}
              className="inline-flex items-center gap-2 px-3 py-1.5 min-h-[44px] rounded-lg ring-1 ring-line-strong text-ink-2 hover:text-ink-1 hover:bg-ink-1/[0.04]"
            >
              <span className={`w-3.5 h-3.5 rounded grid place-items-center ring-1 ${
                allSelected ? "bg-accent-rose ring-accent-rose" : "ring-line-strong"
              }`}>
                {allSelected && <CheckOutlined className="text-[8px] text-ink-1" />}
              </span>
              {allSelected ? "Deselect all" : "Select all"}
            </button>
            <span className="text-ink-3">
              {selected.size} of {items.length} selected
            </span>
          </div>
        )}

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-label="Loading">
            {[1, 2, 3].map((i) => <div key={i} className="aspect-video rounded-2xl bg-surface-1/60 motion-safe:animate-pulse" />)}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-line bg-surface-1/60 p-6 text-center">
            <p className="text-sm font-semibold text-ink-1">Couldn’t load your library</p>
            <p className="mt-1 mb-4 text-sm text-ink-2">{error}</p>
            <Button size="large" onClick={fetchList} loading={refreshing}>Try again</Button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<AppstoreOutlined />}
            title="No saved edits yet"
            hint={isUnlocked ? "Videos imported from a device are kept here." : "Import one from your device and it is kept here."}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((it) => (
              <Tile
                key={it.id}
                item={it}
                selected={selected.has(it.id)}
                onToggle={isUnlocked ? () => toggleOne(it.id) : undefined}
                onDelete={isUnlocked ? () => deleteOne(it.id, it.title) : undefined}
                onView={() => setViewing({ url: `${BE_URL}${it.url}`, title: it.title })}
              />
            ))}
          </div>
        )}
      </div>

      <VideoLightbox video={viewing} onClose={() => setViewing(null)} />

      {/* Floating bulk-action bar */}
      {selected.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 rounded-2xl px-4 py-3 backdrop-blur-xl bg-bg/70 ring-1 ring-line-strong shadow-2xl flex items-center gap-3 whitespace-nowrap sm:gap-4">
          <span className="text-sm text-ink-1 font-semibold">{selected.size} selected</span>
          <button
            onClick={() => setSelected(new Set())}
            className="min-h-[44px] px-2 text-xs text-ink-2 hover:text-ink-1"
          >
            Clear
          </button>
          <span className="w-px h-5 bg-surface-2" />
          <button
            onClick={deleteBulk}
            className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-rose hover:opacity-90 text-gray-950 text-xs font-bold"
          >
            <DeleteOutlined /> Delete {selected.size}
            {!isUnlocked && <LockOutlined className="ml-1 opacity-80" />}
          </button>
        </div>
      )}
    </div>
  );
}

function Tile({ item, selected, onToggle, onDelete, onView }) {
  const videoRef = useRef(null);
  const fullUrl  = `${BE_URL}${item.url}`;
  const posterUrl = `${BE_URL}${item.poster}`;

  const onEnter = () => {
    const v = videoRef.current;
    if (!v) return;
    try { v.currentTime = 0; v.play().catch(() => {}); } catch {}
  };
  const onLeave = () => {
    const v = videoRef.current;
    if (!v) return;
    try { v.pause(); v.currentTime = 0; } catch {}
  };

  return (
    <div
      className={`group relative rounded-2xl overflow-hidden ring-1 transition-[box-shadow] ${
        selected
          ? "ring-accent-rose shadow-[0_0_40px_-8px_rgba(244,63,94,0.5)]"
          : "ring-line hover:ring-line-strong"
      }`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      {/* Video / poster */}
      <div className="aspect-video bg-bg relative">
        <video
          ref={videoRef}
          src={fullUrl}
          poster={posterUrl}
          preload="metadata"
          muted
          loop
          playsInline
          className="w-full h-full object-cover"
        />
        {/* Play glyph in resting state */}
        <div className="absolute inset-0 grid place-items-center pointer-events-none opacity-100 group-hover:opacity-0 transition-opacity bg-gradient-to-t from-black/50 via-black/10 to-transparent">
          <PlayCircleOutlined className="text-4xl text-white/80" />
        </div>

        <button type="button" onClick={onView} aria-label={`Play ${item.title || "video"}`} className="absolute inset-0" />
        {/* Vault badge */}
        {item.vault ? (
          <div className="pointer-events-none absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent-fuchsia/20 ring-1 ring-accent-fuchsia/40 text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))] text-[10px] font-mono uppercase tracking-[0.18em]">
            <LockOutlined className="text-[9px]" /> vault
          </div>
        ) : null}

        {/* Size badge (top-right of the media area, per user ask) */}
        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-bg/80 text-ink-1 text-[10px] font-mono">
          {fmtBytes(item.bytes)}
        </div>

        {/* Selection checkbox (bottom-left, doesn't overlap badges) */}
        {onToggle && <button
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          className={`absolute bottom-2 left-2 w-11 h-11 sm:w-8 sm:h-8 rounded-md grid place-items-center transition-[background-color,box-shadow,opacity] ${
            selected
              ? "bg-accent-rose ring-2 ring-accent-rose"
              : "bg-bg/70 ring-1 ring-line-strong [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          }`}
          aria-label={selected ? "Deselect" : "Select"}
        >
          {selected && <CheckOutlined className="text-ink-1 text-[12px]" />}
        </button>}
      </div>

      {/* Footer */}
      <div className="px-3 py-2.5 bg-bg/40 backdrop-blur-sm">
        <p className="text-sm font-semibold text-ink-1 line-clamp-2 leading-tight" title={item.title}>{item.title}</p>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className="text-[11px] text-ink-3 leading-snug flex-1 min-w-0">
            {[item.aspectRatio, item.durationSec ? `${Math.round(item.durationSec)}s` : null, fmtDate(item.createdAt)]
              .filter(Boolean).join(" · ")}
          </p>
          <div className="shrink-0 flex items-center gap-0.5">
            <button
              onClick={(e) => { e.stopPropagation(); onView?.(); }}
              title="View"
              className="inline-flex items-center justify-center w-11 h-11 sm:w-8 sm:h-8 rounded-md text-ink-2 hover:text-ink-1 hover:bg-surface-2"
            >
              <EyeOutlined className="text-[12px]" />
            </button>
            <button
              onClick={() => saveVideo(fullUrl, `${item.title || item.id}.mp4`).catch((e) => notice.error(e.message))}
              title="Download"
              className="inline-flex items-center justify-center w-11 h-11 sm:w-8 sm:h-8 rounded-md text-ink-2 hover:text-ink-1 hover:bg-surface-2"
            >
              <DownloadOutlined className="text-[12px]" />
            </button>
            {onDelete && <button
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              title="Delete"
              className="inline-flex items-center justify-center w-11 h-11 sm:w-8 sm:h-8 rounded-md text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:text-ink-1 hover:bg-accent-rose/20"
            >
              <DeleteOutlined className="text-[12px]" />
            </button>}
          </div>
        </div>
      </div>
    </div>
  );
}
