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
import { Popconfirm, Switch } from 'antd';
import qrcode from '../lib/qrcode';
import jsQR from 'jsqr';
import { LuxeLoader } from '../components/loaders';
import {
  ArrowLeftOutlined, CopyOutlined, DeleteOutlined, DownloadOutlined,
  EditOutlined, LinkOutlined,
  CheckCircleFilled, CloseCircleFilled,
} from '@ant-design/icons';
import { Button } from '../components/ui';
import { getQrSave, patchQrSave, deleteQrSave } from '../api/qrSaves';
import { notice } from '../lib/notice';
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop';
import { Arrive, Result, Roll } from '../components/redesign/motion';
import '../styles/bench.css';
import { followText } from '../components/effects/follow-text';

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

const KIND_NAMES = {
  url: 'a link', text: 'some text', wifi: 'a Wi-Fi network', vcard: 'a contact', sms: 'a text message',
  email: 'an email', geo: 'a place', upi: 'a UPI payment', kofi: 'a Ko-fi page',
};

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

  useEffect(() => { document.title = 'Scan · Siddharth Fulia'; }, []);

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
    } catch { notice.error('Could not copy. The address bar has the link too.'); }
  };

  const copyPayload = async () => {
    if (!item) return;
    try {
      await navigator.clipboard.writeText(item.payload);
      notice.success('Copied');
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

  const style = item?.styleConfig || {};
  const glow = style.gradientOn ? style.fgColor2 : style.fgColor;
  const code = item?.pngDataUrl
    ? <Result on how='scan'><img src={item.pngDataUrl} alt='QR code' className='block h-auto w-full' /></Result>
    : <canvas ref={liveCanvasRef} className='block !h-auto w-full' aria-label='QR code drawn from the saved design' />;

  return (
    <div className='bench relative min-h-screen overflow-x-clip bg-bg text-ink-1'>
      <AmbientBackdrop hues={['var(--cat-tool)', 'var(--accent)']} />
      <div className='relative mx-auto max-w-container px-4 pb-24 page-top sm:px-6'>
        <Link to='/qr' className='mb-8 inline-flex min-h-[44px] items-center gap-2 text-sm text-ink-2 transition-colors hover:text-ink-1'>
          <ArrowLeftOutlined /> QR editor
        </Link>

        {loading ? (
          <div className='grid min-h-[420px] place-items-center'>
            <LuxeLoader variant='qr' size='md' label='Fetching the code…' />
          </div>
        ) : err ? (
          <div className='max-w-xl py-10'>
            <h1 ref={followText} className='text-title font-semibold'>
              {err.missing ? <>This code is <span className='serif-accent text-grad'>gone</span></> : <>The code did not <span className='serif-accent text-grad'>load</span></>}
            </h1>
            <p className='mt-4 text-body text-ink-2'>
              {err.missing
                ? 'Its owner deleted it or keeps it private.'
                : `${err.message} The code itself is probably fine, so please try again.`}
            </p>
            <div className='mt-7 flex flex-wrap gap-2'>
              {!err.missing && <Button className='!min-h-[48px]' onClick={() => setAttempt((n) => n + 1)}>Try again</Button>}
              <Button variant='primary' className='!min-h-[48px] !px-6' onClick={() => nav('/qr')}>Make your own</Button>
            </div>
          </div>
        ) : item ? (
          <Arrive plain how='right'>
          <div className='grid grid-cols-1 items-start gap-x-16 gap-y-10 md:grid-cols-12'>
            <div className='relative mx-auto w-full max-w-[440px] md:col-span-6 md:mx-0'>
              <div aria-hidden className='absolute -inset-10 rounded-full opacity-40 blur-3xl' style={{ background: `radial-gradient(closest-side, ${glow || 'var(--cat-tool)'}, transparent)` }} />
              {item.payload && liveOk !== false ? (
                <div className='relative overflow-hidden rounded-3xl p-3 shadow-[0_40px_80px_-32px_rgb(0_0_0/0.7),inset_0_0_0_1px_rgb(var(--ink-1-c)/0.14)]' style={{ background: style.bgColor || '#fff' }}>{code}</div>
              ) : (
                <div className='relative grid aspect-square place-items-center rounded-3xl bg-surface-1 p-8 text-center text-body text-ink-2'>
                  {liveOk === false ? 'It holds too much text to draw here. Copy the text instead.' : 'There is no picture of this code.'}
                </div>
              )}
            </div>

            <div className='md:col-span-6'>
              <h1 className='break-words text-title font-semibold'>{item.title || 'Untitled'}</h1>
              <p className='mt-3 text-body text-ink-2'>Point a phone camera at it. It holds {KIND_NAMES[item.payloadKind] || 'some text'}.</p>
              {!item.pngDataUrl && liveOk && liveScan && (
                <p className='mo-pop mt-3 flex origin-left items-center gap-2 text-body font-medium text-ink-1'>
                  {liveScan.ok ? <CheckCircleFilled style={{ color: 'var(--cat-game)' }} /> : <CloseCircleFilled style={{ color: 'var(--rose)' }} />}
                  {liveScan.ok ? 'Drawn and read back just now' : 'Drawn just now, but it could not be read back'}
                </p>
              )}

              <p data-lenis-prevent className='mt-7 max-h-44 overflow-y-auto whitespace-pre-wrap break-all rounded-2xl bg-surface-1 p-4 font-mono text-sm leading-relaxed text-ink-1'>
                {displayPayload || 'Empty'}
              </p>
              {SENSITIVE_KINDS.has(item.payloadKind) && <p className='mt-2 text-sm text-ink-2'>The password is hidden here. Scanning still connects.</p>}

              <div className='mt-5 flex flex-wrap gap-2'>
                <Button variant='primary' className='!min-h-[48px] !px-6' icon={<DownloadOutlined />} onClick={downloadPng} disabled={!canDownload}>PNG</Button>
                <Button className='!min-h-[48px]' icon={<CopyOutlined />} onClick={copyPayload}>Copy the text</Button>
                <Button className='!min-h-[48px]' icon={<LinkOutlined />} onClick={copyLink}>Copy the link</Button>
              </div>

              <p className='mt-6 text-sm tabular-nums text-ink-2'>
                Saved {new Date(item.createdAt).toLocaleDateString()}, seen <Roll value={item.views} /> time{item.views === 1 ? '' : 's'}
              </p>

              {isOwner && (
                <div className='mt-8 border-t border-line pt-6'>
                  <h2 className='text-h3 font-semibold'>This one is yours</h2>
                  <label className='mt-3 flex min-h-[44px] cursor-pointer items-center gap-3 text-sm'>
                    <Switch checked={!!item.public} onChange={togglePublic} loading={busy} />
                    <span>{item.public ? 'Anyone with the link can see it' : 'Only you can see it'}</span>
                  </label>
                  <div className='mt-3 flex flex-wrap gap-2'>
                    <Button className='!min-h-[44px]' icon={<EditOutlined />} onClick={() => nav('/qr', { state: { restoreId: id } })}>Open in the editor</Button>
                    <Popconfirm title='Delete this code?' description='This page goes with it.' okText='Delete' cancelText='Keep' okButtonProps={{ danger: true }} onConfirm={handleDelete}>
                      <Button variant='subtle' className='!min-h-[44px]' icon={<DeleteOutlined />} loading={busy}>Delete</Button>
                    </Popconfirm>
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
