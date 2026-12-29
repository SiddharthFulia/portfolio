import emailjs from "@emailjs/browser";
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Form, Input, ConfigProvider, theme as antdTheme } from "antd";
import { motion, useReducedMotion } from "framer-motion";
import qrcode from "qrcode-generator";

import { notice } from "../lib/notice";
import { Button } from "../components/ui";
import Reveal from "../components/redesign/motion/Reveal";
import MagneticButton from "../components/redesign/ui/MagneticButton";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import HyperspaceHero from "../components/effects/hyperspace/HyperspaceHero";
import { useSiteTheme, cssVar } from "../components/redesign/theme";
import { getTier } from "../lib/perfTier";
import { Arrive, still } from "../components/redesign/motion";

// ─── Support / Buy me a coffee ────────────────────────────────────
// Ko-fi only. UPI was removed at the user's request — the tip jar is
// international-only now.
const KOFI_URL = 'https://ko-fi.com/siddharthfulia';
const EMAIL = 'siddharthfulia7@gmail.com';

// Read a channel token ("R G B") and format it comma-separated so both
// antd's color parser and THREE.Color accept it. Re-resolved per render
// (cheap — getComputedStyle on <html>), re-run on theme flips.
const chan = (name) => cssVar(name).trim().split(/\s+/).join(', ');

// Tiny QR canvas — same qrcode-generator lib the /qr studio uses,
// but stripped down to plain square modules at a fixed size. Redraws
// whenever the payload changes. The draw colours are canvas-internal
// scanner requirements (QR must stay dark-on-light in BOTH themes or
// phone cameras fail) — not UI chrome, so they stay literal here.
function SupportQR({ payload, size = 200, fg = '#0a0a0e', bg = '#ffffff' }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !payload) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    try {
      // 0 = auto-fit version; 'H' = 30% ECC so a screenshot survives
      // camera glare + moderate cropping.
      const qr = qrcode(0, 'H');
      qr.addData(payload);
      qr.make();
      const N = qr.getModuleCount();
      const margin = 4;                // quiet zone in modules
      const total = N + margin * 2;
      const cell = size / total;
      const origin = margin * cell;
      ctx.fillStyle = fg;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (!qr.isDark(r, c)) continue;
          ctx.fillRect(origin + c * cell, origin + r * cell, cell + 0.5, cell + 0.5);
        }
      }
    } catch { /* payload too long / unsupported — leave the empty canvas */ }
  }, [payload, size, fg, bg]);
  return (
    <div
      className='overflow-hidden rounded-xl border border-line shadow-elevated'
      style={{ width: size + 2, height: size + 2 }}
    >
      <canvas ref={canvasRef} className='block' />
    </div>
  );
}

const { useForm } = Form;

// Solid, so the tunnel never runs behind anything you read or fill in.
const CARD = 'glass-surface rounded-card !bg-surface-1 ![backdrop-filter:none] ![-webkit-backdrop-filter:none]';

// Direct channels — labeled rows so the actual handles + email are
// visible at a glance, not buried behind icons.
const CHANNEL_ROW =
  'min-h-[56px] flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 transition-colors hover:border-line hover:bg-ink-1/[0.04] group/row';
const CHANNEL_ICON =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-ink-2 transition-colors group-hover/row:border-line-strong group-hover/row:text-accent';

const CHANNELS = [
  {
    label: 'WhatsApp',
    value: '+91 81040 31595',
    href: 'https://wa.me/918104031595?text=Hi%20Siddharth!%20I%20found%20your%20portfolio%20and%20would%20love%20to%20connect.',
    external: true,
    icon: (
      <svg width='15' height='15' viewBox='0 0 24 24' fill='currentColor'>
        <path d='M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.198.297-.768.967-.941 1.164-.173.198-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z' />
      </svg>
    ),
  },
  {
    label: 'Phone',
    value: '+91 81040 31595',
    href: 'tel:+918104031595',
    external: false,
    icon: (
      <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
        <path d='M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z' />
      </svg>
    ),
  },
  {
    label: 'GitHub',
    value: '@SiddharthFulia',
    href: 'https://github.com/SiddharthFulia',
    external: true,
    icon: (
      <svg width='15' height='15' viewBox='0 0 24 24' fill='currentColor'>
        <path d='M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1-.02-1.96-3.2.7-3.88-1.54-3.88-1.54-.52-1.34-1.27-1.69-1.27-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.67 1.24 3.32.95.1-.74.4-1.24.72-1.53-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56C20.71 21.39 24 17.08 24 12 24 5.73 18.77.5 12 .5z' />
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    value: 'siddharth-fulia',
    href: 'https://www.linkedin.com/in/siddharth-fulia/',
    external: true,
    icon: (
      <svg width='15' height='15' viewBox='0 0 24 24' fill='currentColor'>
        <path d='M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.37V9h3.41v1.56h.05c.47-.9 1.64-1.85 3.37-1.85 3.6 0 4.26 2.37 4.26 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z' />
      </svg>
    ),
  },
  {
    label: 'Work · Private',
    value: '@Sid-passion',
    href: 'https://github.com/Sid-passion',
    external: true,
    icon: (
      <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
        <rect x='3' y='4' width='18' height='16' rx='2' /><path d='M9 9h6M9 13h6M9 17h4' />
      </svg>
    ),
  },
];

const EMAIL_ICON = (
  <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
    <rect x='2' y='4' width='20' height='16' rx='2' /><path d='m22 7-10 5L2 7' />
  </svg>
);

// The quickest ways to reach me, on the first screen. Every channel, with its
// handle, is in the Direct channels card.
const QUICK_LINKS = [
  { label: 'Email', href: `mailto:${EMAIL}`, icon: EMAIL_ICON },
  ...['WhatsApp', 'Phone', 'LinkedIn', 'GitHub'].map((label) => CHANNELS.find((c) => c.label === label)),
];
const QUICK_LINK =
  'flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-full border border-line-strong bg-surface-1 text-[14px] font-medium text-ink-1 transition-colors hover:border-accent/60 hover:text-accent sm:px-4';

// The fox is a bonus. Without WebGL he is left out from the start, and if his
// model fails to load he leaves without taking the contact form down with him.
const hasWebGL = () => {
  const gl = document.createElement('canvas').getContext('webgl');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
};
class IfItLoads extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

// three.js and the fox are big, so they arrive after the page and its form are
// up, and he only runs while he is on screen.
const FoxScene = lazy(async () => {
  const [{ Canvas }, { Fox }] = await Promise.all([import("@react-three/fiber"), import("../models/Fox")]);
  return {
    default: ({ currentAnimation, accentLight, frameloop }) => (
      <Canvas camera={{ position: [0, 0, 5], fov: 75, near: 0.1, far: 1000 }} frameloop={frameloop}>
        <directionalLight position={[0, 0, 1]} intensity={2.5} />
        <ambientLight intensity={1} />
        <pointLight position={[5, 10, 0]} intensity={2} />
        {/* stage uplight — warm accent bounce from the plinth */}
        <pointLight position={[0, -2, 2]} intensity={1.2} color={accentLight} />
        <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={2} color={accentLight} />
        <Suspense fallback={null}>
          <Fox
            currentAnimation={currentAnimation}
            position={[0.5, 0.35, 0]}
            rotation={[12.629, -0.6, 0]}
            scale={[0.5, 0.5, 0.5]}
          />
        </Suspense>
      </Canvas>
    ),
  };
});

// Plinth = two stacked ellipse tiers + an accent light pool, so the model
// reads as staged, not floating. Hidden below lg, where he is not loaded at all.
function FoxStage({ currentAnimation, accentLight }) {
  const box = useRef(null);
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    let idle = 0;
    const io = new IntersectionObserver(([entry]) => {
      setOnScreen(entry.isIntersecting);
      if (entry.isIntersecting && !idle) idle = setTimeout(() => setReady(true), 700);
    });
    io.observe(box.current);
    return () => { io.disconnect(); clearTimeout(idle); };
  }, []);

  // With reduced motion he stands still, and walks only while you type.
  const calm = reduce || getTier() === 'low';
  const frameloop = !onScreen ? 'never' : calm && currentAnimation === 'idle' ? 'demand' : 'always';

  return (
    <div className='hidden lg:block'>
      <div ref={box} className='relative h-[420px]'>
        {/* base tier */}
        <div
          aria-hidden
          className='pointer-events-none absolute inset-x-6 bottom-8 h-20 rounded-[50%] border border-line bg-surface-1 shadow-elevated'
        />
        {/* top tier with accent sheen */}
        <div
          aria-hidden
          className='pointer-events-none absolute inset-x-12 bottom-12 h-14 rounded-[50%] border border-accent/30 bg-surface-2'
          style={{ backgroundImage: 'radial-gradient(ellipse at 50% 30%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 70%)' }}
        />
        {/* light pool spilling off the stage */}
        <div
          aria-hidden
          className='pointer-events-none absolute inset-x-8 bottom-6 h-28 rounded-[50%] blur-2xl'
          style={{ background: 'radial-gradient(ellipse at center, color-mix(in srgb, var(--accent) 20%, transparent), transparent 70%)' }}
        />
        {ready && (
          <Suspense fallback={null}>
            <FoxScene currentAnimation={currentAnimation} accentLight={accentLight} frameloop={frameloop} />
          </Suspense>
        )}
      </div>
      <p className='mt-2 text-center text-caption text-ink-3'>
        He walks when you type. <span className='serif-accent'>Try it.</span>
      </p>
    </div>
  );
}

// The sent form folds into a letter and leaves, while the answer comes up in
// its place. A drawing on top of the page: nothing waits for it.
function postLetter(card) {
  if (!card || still()) return;
  const r = card.getBoundingClientRect();
  const wide = Math.min(220, r.width * 0.5);
  const tall = wide * 0.64;
  const letter = document.createElement('div');
  letter.setAttribute('aria-hidden', 'true');
  letter.style.cssText = `position:fixed;z-index:40;pointer-events:none;left:${r.left + (r.width - wide) / 2}px;top:${Math.max(90, r.top) + 60}px;width:${wide}px;height:${tall}px;color:rgb(var(--accent-c))`;
  letter.innerHTML = '<svg viewBox="0 0 100 64" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="1" y="1" width="98" height="62" rx="6" fill="rgb(var(--surface-1-c))"/><path d="M2 5l48 33L98 5"/></svg>';
  document.body.append(letter);
  const run = letter.animate([
    { scale: `${r.width / wide} ${Math.min(r.height, window.innerHeight) / tall}`, opacity: 0.2, translate: '0 0', rotate: '0deg' },
    { scale: '1 1', opacity: 1, translate: '0 0', rotate: '0deg', offset: 0.42, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
    { scale: '0.45 0.45', opacity: 0, translate: `${Math.min(420, window.innerWidth * 0.4)}px -${Math.max(280, r.top + 200)}px`, rotate: '16deg' },
  ], { duration: 780, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  run.onfinish = () => letter.remove();
  run.oncancel = () => letter.remove();
}

// ─── Send-success — check draws itself (circle sweep → tick), with a
// soft emerald pulse. Reduced-motion users see the finished mark. ────
function SuccessCard({ onReset }) {
  const reduce = useReducedMotion();
  return (
    <Reveal y={16} className='glass-surface rounded-card p-6 text-center sm:p-10'>
      <div className='flex flex-col items-center' role='status'>
        <div className='relative mb-5'>
          {!reduce && (
            <motion.span
              aria-hidden
              className='absolute inset-0 rounded-full bg-accent-emerald/25'
              initial={{ scale: 0.6, opacity: 0.9 }}
              animate={{ scale: 2, opacity: 0 }}
              transition={{ duration: 0.9, ease: 'easeOut', delay: 0.2 }}
            />
          )}
          <div className='flex h-16 w-16 items-center justify-center rounded-full border border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald'>
            <svg width='34' height='34' viewBox='0 0 52 52' fill='none' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round'>
              <motion.circle
                cx='26' cy='26' r='22' strokeWidth='2.5' opacity='0.45'
                initial={reduce ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              />
              <motion.path
                d='M15 27.5l7.5 7.5L37 19'
                strokeWidth='4'
                initial={reduce ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.35, delay: 0.4, ease: 'easeOut' }}
              />
            </svg>
          </div>
        </div>
        <h2 className='text-h2 font-extrabold tracking-tight'>
          Message <span className='serif-accent text-grad'>sent.</span>
        </h2>
        <p className='mt-3 max-w-md leading-relaxed text-ink-2'>
          Thanks for reaching out — I'll get back to you within 24 hours.
          In the meantime, feel free to connect on any of the channels alongside.
        </p>
        <Button
          variant='secondary'
          onClick={onReset}
          className='!mt-8 !min-h-[48px] !rounded-full !px-6 !text-[15px]'
          style={{ color: 'var(--text-1)', borderColor: 'var(--line-strong)' }}
        >
          Send another message
        </Button>
      </div>
    </Reveal>
  );
}

// Watches the fields by itself, so a keystroke re-renders this button and not
// the whole page with the tunnel and the fox running on it.
function SendButton({ form, loading, onFocus, onBlur }) {
  const values = Form.useWatch([], form);
  const empty = !values?.name?.trim() || !values?.email?.trim() || !values?.message?.trim();
  return (
    <Button
      variant='primary'
      htmlType='submit'
      loading={loading}
      disabled={empty}
      block
      onFocus={onFocus}
      onBlur={onBlur}
      className='!min-h-[52px] !rounded-full !text-[16px] !font-semibold'
    >
      {loading ? 'Sending…' : 'Send message'}
    </Button>
  );
}

const Contact = () => {
  const [form] = useForm();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [currentAnimation, setCurrentAnimation] = useState("idle");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [foxFits] = useState(hasWebGL);
  const writing = currentAnimation === "walk"; // the fox walks, the tunnel eases off
  const mode = useSiteTheme();
  const reduce = useReducedMotion();
  const formCard = useRef(null);

  const handleFocus = () => setCurrentAnimation("walk");
  const handleBlur  = () => setCurrentAnimation("idle");

  // antd theme resolved from the live design tokens so inputs flip with
  // html[data-theme] instead of being locked to one palette.
  const antConfig = useMemo(() => {
    const accent = `rgb(${chan('--accent-c')})`;
    return {
      algorithm: mode === 'light' ? antdTheme.defaultAlgorithm : antdTheme.darkAlgorithm,
      token: {
        colorPrimary: accent,
        colorBgContainer: `rgb(${chan('--surface-1-c')})`,
        colorBorder: `rgba(${chan('--line-c')}, ${mode === 'light' ? 0.22 : 0.18})`, // visible at rest
        colorText: `rgb(${chan('--ink-1-c')})`,
        colorTextPlaceholder: `rgb(${chan('--ink-3-c')})`,
        borderRadius: 12,
        fontFamily: 'var(--font-sans)',
        fontSize: 16,                          // 16px inputs — no iOS zoom
      },
      components: {
        Input: {
          activeBorderColor: accent,
          hoverBorderColor: accent,
          activeShadow: `0 0 0 3px rgba(${chan('--accent-c')}, 0.14)`,
          paddingBlock: 12,
          paddingInline: 14,
          fontSize: 16,
          fontSizeLG: 16,
        },
      },
    };
  }, [mode]);

  // Warm accent lights for the fox stage — THREE parses comma rgb().
  const accentLight = useMemo(() => `rgb(${chan('--accent-c')})`, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (values) => {
    setLoading(true);
    setErrorMsg("");
    setCurrentAnimation("hit");

    try {
      await emailjs.send(
        import.meta.env.VITE_APP_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_APP_EMAILJS_TEMPLATE_ID,
        {
          from_name: values.name,
          from_email: values.email,
          to_name: "Siddharth",
          to_email: "siddharthfulia7@gmail.com",
          message: values.message,
          time: new Date().toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" }),
        },
        import.meta.env.VITE_APP_EMAILJS_PUBLIC_KEY
      );
      postLetter(formCard.current);
      setSubmitted(true);
      setCurrentAnimation("idle");
      form.resetFields();
    } catch (err) {
      console.error(err);
      setErrorMsg("Message failed to send. Please email directly or try again.");
      setCurrentAnimation("idle");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSubmitted(false);
    setErrorMsg("");
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      notice.success('Email copied');
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1600);
    } catch { notice.error('Could not copy'); }
  };

  return (
    <ConfigProvider theme={antConfig}>
      <section className='relative min-h-screen overflow-x-clip bg-bg text-ink-1'>
        <AmbientBackdrop />
        <HyperspaceHero slow={writing}>
          <h1 className='text-[clamp(2.5rem,4.4vw,4rem)] font-extrabold leading-[1.05] tracking-tight'>
            Get in <span className='serif-accent text-grad pr-[0.06em]'>touch</span>
          </h1>
          <p className='mx-auto mt-4 leading-relaxed text-ink-2'>
            Let's build something great together. Drop a note and I'll get back within 24 hours
            — or reach me directly on any of the channels below.
          </p>
          <ul className='mt-6 flex flex-wrap justify-center gap-2.5'>
            {QUICK_LINKS.map((l) => (
              <li key={l.label}>
                <a href={l.href} title={l.label} {...(l.external ? { target: '_blank', rel: 'noreferrer' } : {})} className={QUICK_LINK}>
                  <span aria-hidden className='text-ink-2'>{l.icon}</span>
                  <span className='max-sm:sr-only'>{l.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </HyperspaceHero>

        <div className='relative mx-auto max-w-container px-4 pb-24 sm:px-6'>

          {/* Two-column layout: form + tip jar left, fox + channels right */}
          <div className='grid grid-cols-1 items-start gap-10 lg:grid-cols-5 lg:gap-14'>
            {/* ── Form column ───────────────────────────────────────── */}
            <div className='lg:col-span-3'>
              {submitted ? (
                <SuccessCard onReset={handleReset} />
              ) : (
                <div ref={formCard} className={`${CARD} p-5 sm:p-8`}>
                  <Form
                    form={form}
                    layout='vertical'
                    onFinish={handleSubmit}
                    requiredMark={false}
                    autoComplete='off'
                    onFieldsChange={() => { if (errorMsg) setErrorMsg(""); }}
                  >
                    <Form.Item
                      label={<span className='eyebrow'>Name</span>}
                      name='name'
                      rules={[
                        { required: true, message: 'Please tell me your name' },
                        { min: 2, message: 'Name must be at least 2 characters' },
                      ]}
                    >
                      <Input
                        size='large'
                        className='min-h-[48px] text-[16px]'
                        placeholder='Your name'
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                      />
                    </Form.Item>

                    <Form.Item
                      label={<span className='eyebrow'>Email</span>}
                      name='email'
                      rules={[
                        { required: true, message: 'I need an email to reply to' },
                        { type: 'email', message: 'That doesn\'t look like a valid email' },
                      ]}
                    >
                      <Input
                        size='large'
                        className='min-h-[48px] text-[16px]'
                        placeholder='your@email.com'
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                      />
                    </Form.Item>

                    <Form.Item
                      label={<span className='eyebrow'>Message</span>}
                      name='message'
                      className='!mb-9' // room for the counter above the button
                      rules={[
                        { required: true, message: 'Please write a short message' },
                        { min: 10, message: 'At least 10 characters so I have context' },
                      ]}
                    >
                      <Input.TextArea
                        rows={5}
                        className='text-[16px]'
                        placeholder='What are you working on? What would you like to build together?'
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                        showCount
                        maxLength={1000}
                      />
                    </Form.Item>

                    {errorMsg && (
                      <motion.div
                        role='alert'
                        initial={reduce ? false : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className='mo-nudge mb-4 flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-ink-1'
                        style={{
                          border: '1px solid color-mix(in srgb, var(--rose) 40%, transparent)',
                          background: 'color-mix(in srgb, var(--rose) 12%, transparent)',
                        }}
                      >
                        <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor'
                             strokeWidth='2' strokeLinecap='round' className='mt-0.5 shrink-0 text-rose-brand'>
                          <circle cx='12' cy='12' r='10' /><line x1='12' y1='8' x2='12' y2='12' />
                          <line x1='12' y1='16' x2='12.01' y2='16' />
                        </svg>
                        <span>
                          {errorMsg}{' '}
                          <a href={`mailto:${EMAIL}`} className='font-semibold text-accent underline underline-offset-2'>
                            Email me directly
                          </a>
                        </span>
                      </motion.div>
                    )}

                    <Form.Item className='!mb-0'>
                      <SendButton form={form} loading={loading} onFocus={handleFocus} onBlur={handleBlur} />
                    </Form.Item>
                  </Form>
                </div>
              )}

              {/* Support / Buy me a coffee — Ko-fi tip jar. Lives under the
                  form so on desktop it sits beside the Direct channels card
                  instead of stacking below it in the right rail. */}
              <div className='mt-6'>
                <SupportPanel />
              </div>
            </div>

            {/* ── Right rail: staged fox, direct channels ───────────── */}
            <div className='flex flex-col gap-6 lg:col-span-2'>
              {foxFits && (
                <IfItLoads>
                  <FoxStage currentAnimation={currentAnimation} accentLight={accentLight} />
                </IfItLoads>
              )}

              {/* Direct channels */}
              <div className={`${CARD} p-5 sm:p-6`}>
                <p className='eyebrow mb-4'>Direct channels</p>
                <Arrive how='right'>
                <div className='grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1'>
                  {/* Email — row + dedicated copy button */}
                  <div className={`${CHANNEL_ROW} sm:col-span-2 lg:col-span-1`}>
                    <span className={CHANNEL_ICON}>
                      {EMAIL_ICON}
                    </span>
                    <a href={`mailto:${EMAIL}`} className='flex min-h-[44px] min-w-0 flex-1 flex-col justify-center'>
                      <span className='text-[10px] uppercase tracking-wider text-ink-3'>Email</span>
                      <span className='text-sm leading-snug text-ink-2 [overflow-wrap:anywhere] transition-colors group-hover/row:text-ink-1'>
                        {EMAIL.split('@')[0]}@<wbr />{EMAIL.split('@')[1]}
                      </span>
                    </a>
                    <Button
                      variant='subtle'
                      shape='circle'
                      onClick={copyEmail}
                      aria-label={copiedEmail ? 'Email copied' : 'Copy email address'}
                      className='!flex !min-h-[44px] !w-11 !shrink-0 !items-center !justify-center !rounded-full !border !border-line hover:!border-line-strong'
                      icon={copiedEmail ? (
                        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.5' strokeLinecap='round' strokeLinejoin='round' className='mo-pop text-accent-emerald'>
                          <polyline points='20 6 9 17 4 12' />
                        </svg>
                      ) : (
                        <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                          <rect x='9' y='9' width='13' height='13' rx='2' />
                          <path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' />
                        </svg>
                      )}
                    />
                  </div>

                  {CHANNELS.map((c) => (
                    <a
                      key={c.label}
                      href={c.href}
                      {...(c.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                      className={CHANNEL_ROW}
                    >
                      <span className={CHANNEL_ICON}>{c.icon}</span>
                      <span className='flex min-w-0 flex-col'>
                        <span className='text-[10px] uppercase tracking-wider text-ink-3'>{c.label}</span>
                        <span className='text-sm leading-snug text-ink-2 [overflow-wrap:anywhere] transition-colors group-hover/row:text-ink-1'>
                          {c.value}
                        </span>
                      </span>
                    </a>
                  ))}
                </div>
                </Arrive>
              </div>
            </div>
          </div>
        </div>
      </section>
    </ConfigProvider>
  );
};

// ─── Support / Buy me a coffee ───────────────────────────────────
// Single Ko-fi tip jar. QR + copy link + open button, glass chrome,
// stacked vertically so it slots into the right rail.
function SupportPanel() {
  const copyShare = async () => {
    try {
      await navigator.clipboard.writeText(KOFI_URL);
      notice.success('Ko-fi link copied');
    } catch { notice.error('Could not copy'); }
  };

  return (
    <Reveal y={20} delay={0.12} className='glass-surface rounded-card p-5 sm:p-6'>
      <p className='eyebrow'>Support</p>
      <h2 className='mt-3 text-h3 font-extrabold tracking-tight'>
        Buy me a <span className='serif-accent text-grad'>coffee</span>
      </h2>
      <p className='mt-2 leading-relaxed text-ink-2'>
        One-off tips or monthly membership — either helps keep the experiments running.
      </p>

      <div className='mt-5 flex justify-center'>
        <SupportQR payload={KOFI_URL} size={180} />
      </div>

      <div className='mt-5 break-all rounded-xl border border-line bg-surface-2 px-4 py-3 text-center font-mono text-[12px] text-ink-2'>
        {KOFI_URL}
      </div>

      <div className='mt-4 flex flex-wrap items-center justify-center gap-3'>
        <MagneticButton as='a' href={KOFI_URL} target='_blank' rel='noreferrer' className='min-h-[44px]'>
          Open Ko-fi
        </MagneticButton>
        <Button
          variant='secondary'
          onClick={copyShare}
          className='!min-h-[44px] !rounded-full !px-5 !text-[15px]'
          style={{ color: 'var(--text-1)', borderColor: 'var(--line-strong)' }}
        >
          Copy link
        </Button>
      </div>

      <p className='mt-4 text-center text-caption leading-snug text-ink-3'>
        Every scan is optional — thank you for reading this far.
      </p>
    </Reveal>
  );
}

export default Contact;
