// Public share page for a saved QR — reached via /qr/s/:id. Anyone
// with the link (assuming the row is public) can view + scan. Owners
// see extra controls (toggle public, delete, open in editor).
//
// The rendered QR prefers the baked PNG preview stored server-side (it
// was already scan-tested on the source device). Rows saved without one
// (e.g. Tattoo Studio) are re-rendered live from payload + styleConfig
// and verified with jsQR before we claim they scan.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Switch, Tooltip } from 'antd';
import qrcode from '../lib/qrcode';
import jsQR from 'jsqr';
import { LuxeLoader } from '../components/loaders';
import {
  ArrowLeftOutlined, CopyOutlined, DeleteOutlined, DownloadOutlined,
  EditOutlined, LinkOutlined, EyeOutlined, WarningFilled,
  CheckCircleFilled, CloseCircleFilled,
} from '@ant-design/icons';
import { Button } from '../components/ui';
import { getQrSave, patchQrSave, deleteQrSave } from '../api/qrSaves';
import { notice } from '../lib/notice';
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop';
import { Arrive, Result, Roll } from '../components/redesign/motion';

// Payload kinds that contain a secret we shouldn't paste in the clear
// on the share page. Wi-Fi is the obvious one (contains the password).
// For everything else we surface the payload verbatim so the visitor
// knows exactly what will happen when they scan.
const SENSITIVE_KINDS = new Set(['wifi']);

function maskPayload(payload, kind) {
  if (!SENSITIVE_KINDS.has(kind)) return payload;
  if (kind === 'wifi') {
    // WIFI:S:MyNet;T:WPA;P:hunter2!@;H:false;;
    return payload.replace(/(P:)([^;]*)/, (_m, prefix) => `${prefix}••••••••`);
  }
  return payload;
}

// Live fallback renderer — rows saved without a baked PNG (e.g. Tattoo
// Studio saves) are re-rendered client-side from payload + styleConfig.
// A safe subset of the 2D editor's paint path: square / rounded / dot
// cells, optional two-stop linear gradient, module gap + corner radius.
function renderSavedQr(canvas, payload, style = {}, size = 560) {
  let qr;
  try {
    const ecc = ['L', 'M', 'Q', 'H'].includes(style.ecc) ? style.ecc : 'H';
    qr = qrcode(0, ecc);
    qr.addData(payload);
    qr.make();
  } catch { return false; }
  const N = qr.getModuleCount();
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = style.bgColor || '#ffffff';
  ctx.fillRect(0, 0, size, size);

  const cell = size / (N + 8); // 4 modules of quiet zone on each side
  const margin = cell * 4;

  let fill;
  if (style.gradientOn && style.fgColor2) {
    const angle = (((Number(style.gradientAngle) || 135) % 360) * Math.PI) / 180;
    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2;
    const g = ctx.createLinearGradient(
      cx - Math.cos(angle) * r, cy - Math.sin(angle) * r,
      cx + Math.cos(angle) * r, cy + Math.sin(angle) * r,
    );
    g.addColorStop(0, style.fgColor || '#0a0a0e');
    g.addColorStop(1, style.fgColor2);
    fill = g;
  } else {
    fill = style.fgColor || '#0a0a0e';
  }
  ctx.fillStyle = fill;

  const gap = Math.max(0, Math.min(0.3, Number(style.gap) || 0));
  const radiusPct = Math.max(0, Math.min(100, Number(style.radius ?? 60)));
  const shape = style.cellShape;
  for (let row = 0; row < N; row++) {
    for (let col = 0; col < N; col++) {
      if (!qr.isDark(row, col)) continue;
      const x = margin + col * cell;
      const y = margin + row * cell;
      const w = cell * (1 - gap);
      const off = (cell - w) / 2;
      // The three corner eyes stay solid, or decoders cannot find the code.
      const inEye = (row < 7 && (col < 7 || col >= N - 7)) || (row >= N - 7 && col < 7);
      if (inEye) {
        ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
      } else if (shape === 'Dot') {
        ctx.beginPath();
        ctx.arc(x + cell / 2, y + cell / 2, w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (shape === 'Rounded') {
        const rr = (w * radiusPct) / 200;
        ctx.beginPath();
        ctx.moveTo(x + off + rr, y + off);
        ctx.arcTo(x + off + w, y + off, x + off + w, y + off + w, rr);
        ctx.arcTo(x + off + w, y + off + w, x + off, y + off + w, rr);
        ctx.arcTo(x + off, y + off + w, x + off, y + off, rr);
        ctx.arcTo(x + off, y + off, x + off + w, y + off, rr);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
      }
    }
  }
  return true;
}

function KindPill({ kind }) {
  const label = (kind || '').toUpperCase();
  // Category hues from the token system — readable in both themes.
  const hue = {
    url:   'var(--accent)',
    text:  'rgb(var(--ink-2-c))',
    wifi:  'var(--cat-eng)',
    vcard: 'var(--cat-game)',
    sms:   'var(--cat-sim)',
    email: 'var(--cat-ai)',
    geo:   'var(--cat-game)',
    upi:   'var(--cat-tool)',
    kofi:  'var(--rose)',
  }[kind] || 'rgb(var(--ink-2-c))';
  return (
    <span className='inline-block text-[10px] uppercase tracking-widest font-bold' style={{ color: hue }}>
      {label}
    </span>
  );
}

export default function QRShare() {
  const { id } = useParams();
  const nav = useNavigate();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null); // { missing, message }
  const [attempt, setAttempt] = useState(0);
  const [item, setItem] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [busy, setBusy] = useState(false);

  // Live-render state for rows without a baked PNG. `liveOk` is null while
  // nothing has rendered, true/false once the canvas paint settled.
  // `liveScan` is the jsQR verification of that canvas.
  const liveCanvasRef = useRef(null);
  const [liveOk, setLiveOk] = useState(null);
  const [liveScan, setLiveScan] = useState(null);

  useEffect(() => { document.title = 'Scan · Sid'; }, []);

  useEffect(() => {
    let cancel = false;
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const data = await getQrSave(id);
        if (cancel) return;
        setItem(data?.item || null);
        setIsOwner(!!data?.isOwner);
      } catch (e) {
        if (!cancel) setErr({ missing: [400, 403, 404].includes(e.status), message: e.status ? e.message : 'The server did not answer.' });
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => { cancel = true; };
  }, [id, attempt]);

  useEffect(() => {
    setLiveOk(null);
    setLiveScan(null);
    if (!item || item.pngDataUrl || !item.payload) return;
    const canvas = liveCanvasRef.current;
    if (!canvas) return;
    const ok = renderSavedQr(canvas, item.payload, item.styleConfig || {});
    setLiveOk(ok);
    if (!ok) return;
    try {
      const ctx = canvas.getContext('2d');
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const res = jsQR(img.data, img.width, img.height);
      setLiveScan({ ok: !!res && res.data === item.payload, data: res?.data || '' });
    } catch {
      setLiveScan({ ok: false, data: '' });
    }
  }, [item]);

  const downloadPng = () => {
    if (!item) return;
    const name = `qr-${(item.title || 'shared').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${id}.png`;
    const a = document.createElement('a');
    if (item.pngDataUrl) {
      a.href = item.pngDataUrl;
    } else if (liveOk && liveCanvasRef.current) {
      a.href = liveCanvasRef.current.toDataURL('image/png');
    } else {
      return;
    }
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const canDownload = !!(item && (item.pngDataUrl || liveOk));

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/qr/s/${id}`;
  }, [id]);

  const displayPayload = useMemo(() => {
    if (!item) return '';
    return maskPayload(item.payload, item.payloadKind);
  }, [item]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      notice.success('Share link copied');
    } catch { notice.error('Could not copy — long-press the URL bar instead'); }
  };

  const copyPayload = async () => {
    if (!item) return;
    try {
      await navigator.clipboard.writeText(item.payload);
      notice.success('Payload copied');
    } catch { notice.error('Could not copy'); }
  };

  const togglePublic = async (checked) => {
    if (!item) return;
    setBusy(true);
    try {
      const res = await patchQrSave(id, { public: checked });
      setItem((prev) => ({ ...prev, public: res?.item?.public ?? checked }));
      notice.success(checked ? 'Now public' : 'Now private');
    } catch (e) {
      notice.error(e.message || 'Could not update');
    } finally { setBusy(false); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this saved QR? This cannot be undone.')) return;
    setBusy(true);
    try {
      await deleteQrSave(id);
      notice.success('Deleted');
      nav('/qr');
    } catch (e) {
      notice.error(e.message || 'Could not delete');
      setBusy(false);
    }
  };

  return (
    <div className='relative min-h-screen bg-bg text-ink-1 overflow-hidden'>
      <AmbientBackdrop hues={['var(--cat-tool)', 'var(--accent)']} />
      <div className='relative max-w-4xl mx-auto pt-24 md:pt-28 px-4 md:px-6 pb-16'>
        {/* Back link */}
        <div className='mb-4 flex items-center justify-between gap-3'>
          <Link to='/qr' className='inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink-1 transition-colors'>
            <ArrowLeftOutlined /> QR Compiler
          </Link>
        </div>

        {loading ? (
          <div className='glass-surface rounded-card p-6 md:p-8 flex items-center justify-center min-h-[240px]'>
            <LuxeLoader variant='qr' size='md' label='Fetching your QR…' />
          </div>
        ) : err ? (
          <div className='glass-surface rounded-card p-8 text-center'>
            <WarningFilled className='text-4xl text-rose-brand mb-3' />
            <h1 className='font-bold text-2xl mb-2'>{err.missing ? 'QR not found' : 'Could not load this QR'}</h1>
            <p className='text-ink-2'>
              {err.missing
                ? 'This link may be private or was deleted by its owner.'
                : `${err.message} The QR itself is probably fine, so please try again.`}
            </p>
            <div className='mt-6 flex flex-wrap justify-center gap-2'>
              {!err.missing && <Button onClick={() => setAttempt((n) => n + 1)}>Try again</Button>}
              <Button variant='primary' onClick={() => nav('/qr')}>Design your own QR</Button>
            </div>
          </div>
        ) : item ? (
          <Arrive plain how='right'>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
            {/* Preview */}
            <div className='glass-surface rounded-card p-5 md:p-6 flex flex-col items-center'>
              <div className='mb-3 self-stretch flex items-center justify-between gap-3'>
                <div>
                  <KindPill kind={item.payloadKind} />
                  <h1 className='font-bold text-xl md:text-2xl mt-1 leading-tight'>
                    {item.title || 'Untitled QR'}
                  </h1>
                </div>
                <div className='text-right text-[11px] text-ink-2 flex items-center gap-1'>
                  <EyeOutlined /> <Roll value={item.views} />
                </div>
              </div>
              {item.pngDataUrl ? (
                <div
                  className='relative rounded-2xl p-3 border border-line-strong'
                  style={{
                    background: 'linear-gradient(180deg, rgb(var(--surface-2-c) / 0.7), rgb(var(--bg-c) / 0.6))',
                    boxShadow: '0 0 0 1px color-mix(in srgb, var(--cat-tool) 25%, transparent), 0 18px 48px -18px color-mix(in srgb, var(--cat-tool) 45%, transparent)',
                  }}>
                  {/* bg-white stays — it is the QR's own quiet zone, required for scanning. */}
                  <div className='relative rounded-lg overflow-hidden bg-white'>
                    <Result on how='scan'>
                    <img
                      src={item.pngDataUrl}
                      alt='QR code'
                      className='block w-full max-w-[420px] h-auto'
                    />
                    </Result>
                  </div>
                  <div
                    aria-hidden
                    className='absolute -bottom-2 left-1/2 -translate-x-1/2 h-2 w-3/4 rounded-full blur-md opacity-60'
                    style={{ background: 'color-mix(in srgb, var(--cat-tool) 55%, transparent)' }}
                  />
                </div>
              ) : item.payload ? (
                <>
                  <div
                    className={`relative rounded-2xl p-3 border border-line-strong ${liveOk === false ? 'hidden' : ''}`}
                    style={{
                      background: 'linear-gradient(180deg, rgb(var(--surface-2-c) / 0.7), rgb(var(--bg-c) / 0.6))',
                      boxShadow: '0 0 0 1px color-mix(in srgb, var(--cat-tool) 25%, transparent), 0 18px 48px -18px color-mix(in srgb, var(--cat-tool) 45%, transparent)',
                    }}>
                    <div className='rounded-lg overflow-hidden bg-white'>
                      <canvas
                        ref={liveCanvasRef}
                        className='block w-full max-w-[420px] h-auto'
                        aria-label='QR code rendered from the saved style'
                      />
                    </div>
                    <div
                      aria-hidden
                      className='absolute -bottom-2 left-1/2 -translate-x-1/2 h-2 w-3/4 rounded-full blur-md opacity-60'
                      style={{ background: 'color-mix(in srgb, var(--cat-tool) 55%, transparent)' }}
                    />
                  </div>
                  {liveOk === false && (
                    <div className='w-full max-w-[420px] aspect-square rounded-lg bg-ink-1/[0.04] border border-line flex items-center justify-center text-ink-2 text-sm'>
                      Payload too large to render here — copy it instead.
                    </div>
                  )}
                  {liveOk && liveScan && (
                    <div className={`mo-pop mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs border
                      ${liveScan.ok
                        ? 'border-accent-emerald/30 bg-accent-emerald/10 text-accent-emerald'
                        : 'border-rose-brand/30 bg-rose-brand/10 text-rose-brand'}`}>
                      {liveScan.ok ? <CheckCircleFilled /> : <CloseCircleFilled />}
                      {liveScan.ok ? 'Rendered live · scan-verified' : 'Rendered live · could not verify decode'}
                    </div>
                  )}
                </>
              ) : (
                <div className='w-full max-w-[420px] aspect-square rounded-lg bg-ink-1/[0.04] border border-line flex items-center justify-center text-ink-2 text-sm'>
                  No preview available
                </div>
              )}
              <div className='mt-3 text-xs text-ink-2 text-center'>
                Point your phone camera at the code to scan.
              </div>
            </div>

            {/* Meta */}
            <div className='glass-surface rounded-card p-5 md:p-6 flex flex-col gap-4'>
              <div>
                <div className='text-xs uppercase tracking-widest text-ink-2 mb-1'>Encoded payload</div>
                <div data-lenis-prevent className='rounded-lg border border-line bg-ink-1/[0.03] p-3 font-mono text-[12px] break-all max-h-40 overflow-y-auto'>
                  {displayPayload || <span className='opacity-60'>—</span>}
                </div>
                {SENSITIVE_KINDS.has(item.payloadKind) && (
                  <p className='text-[11px] text-ink-2 mt-1 leading-snug'>
                    Wi-Fi password is masked. Scanning the QR still connects normally.
                  </p>
                )}
              </div>

              <div className='flex flex-wrap gap-2'>
                <Button variant='primary' icon={<CopyOutlined />} onClick={copyPayload}>
                  Copy payload
                </Button>
                <Button variant='ghost' icon={<LinkOutlined />} onClick={copyLink}>
                  Copy share link
                </Button>
                <Button variant='ghost' icon={<DownloadOutlined />} onClick={downloadPng} disabled={!canDownload}>
                  Download PNG
                </Button>
              </div>

              <div className='text-[11px] text-ink-2 leading-relaxed'>
                Saved {new Date(item.createdAt).toLocaleString()} · viewed {item.views} time{item.views === 1 ? '' : 's'}
              </div>

              {isOwner && (
                <div className='mt-3 pt-4 border-t border-line space-y-3'>
                  <div className='text-xs uppercase tracking-widest text-ink-2'>Owner controls</div>

                  <div className='flex items-center justify-between gap-3'>
                    <div>
                      <div className='text-sm font-bold'>Public share</div>
                      <div className='text-[11px] text-ink-2'>
                        Off = only you can view this link.
                      </div>
                    </div>
                    <Tooltip title={item.public ? 'Public — anyone with the link' : 'Private — you only'}>
                      <Switch checked={!!item.public} onChange={togglePublic} loading={busy} />
                    </Tooltip>
                  </div>

                  <div className='flex flex-wrap gap-2'>
                    <Button variant='subtle' icon={<EditOutlined />} onClick={() => nav('/qr', { state: { restoreId: id } })}>
                      Open in editor
                    </Button>
                    <Button variant='danger' icon={<DeleteOutlined />} onClick={handleDelete} loading={busy}>
                      Delete
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
          </Arrive>
        ) : null}
      </div>
    </div>
  );
}
