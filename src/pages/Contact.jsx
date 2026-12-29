import emailjs from "@emailjs/browser";
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Form, Input, ConfigProvider, theme as antdTheme } from "antd";
import { motion, useReducedMotion } from "framer-motion";
import qrcode from "qrcode-generator";
import { CheckOutlined, CopyOutlined } from "@ant-design/icons";

import { notice } from "../lib/notice";
import { Button } from "../components/ui";
import Reveal from "../components/redesign/motion/Reveal";
import AmbientBackdrop from "../components/redesign/ui/AmbientBackdrop";
import HyperspaceHero from "../components/effects/hyperspace/HyperspaceHero";
import { useSiteTheme, cssVar } from "../components/redesign/theme";
import { getTier } from "../lib/perfTier";
import { Arrive, Fill, still } from "../components/redesign/motion";
import "../styles/bench.css";
import { followText } from "../components/effects/follow-text";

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
      className='shrink-0 overflow-hidden rounded-2xl'
      style={{ width: size, height: size }}
    >
      <canvas ref={canvasRef} className='block' />
    </div>
  );
}

const { useForm } = Form;

// Solid, so the tunnel never runs behind anything you read or fill in.
const CARD = 'glass-surface rounded-card !bg-surface-1 ![backdrop-filter:none] ![-webkit-backdrop-filter:none]';

// Every channel with its handle written out, large enough to read and press.
const CHANNEL_ICON =
  'grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink-1/[0.07] text-ink-1 transition-[color,transform] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:text-accent motion-reduce:transform-none [&_svg]:h-5 [&_svg]:w-5';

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
    label: 'GitHub, for work',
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
// handle, is written out further down.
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
function FoxStage({ currentAnimation, accentLight, children }) {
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
      <div ref={box} className='relative h-[460px]'>
        {children}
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
    </div>
  );
}

// What the fox says: he asks for whatever is still missing and answers what you
// type. Only decoration, the form has its own labels and messages.
const isEmail = (s) => /^\S+@\S+\.\S+$/.test(s);
function foxLine({ name = '', email = '', message = '' }, field, state) {
  if (state) return { sending: 'Running with it.', sent: 'Delivered. Thank you.', failed: 'I dropped it. Try again?' }[state];
  const first = name.trim().split(/\s+/)[0].slice(0, 16);
  if (field === 'name' || !first) return first.length > 1 ? `Hello, ${first}.` : 'Hi. What is your name?';
  if (field === 'email' || !isEmail(email.trim())) return isEmail(email.trim()) ? 'Got it. I can find you there.' : `Where do I write back, ${first}?`;
  if (message.trim().length < 10) return 'And what is on your mind?';
  return field === 'message' ? 'I am listening.' : 'Ready when you are.';
}
function FoxSays({ form, field, state }) {
  const line = foxLine(Form.useWatch([], form) ?? {}, field, state);
  return (
    <p aria-hidden key={line} className='mo-pop absolute left-1/2 top-9 z-10 w-max max-w-[300px] -translate-x-1/2 rounded-3xl bg-surface-2 px-6 py-3.5 text-center text-lg font-medium shadow-elevated after:absolute after:-bottom-1.5 after:left-1/2 after:h-4 after:w-4 after:rotate-45 after:rounded-[3px] after:bg-surface-2'>
      {line}
    </p>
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
    <Reveal y={16} className={`${CARD} grid min-h-[460px] place-items-center p-6 text-center sm:p-10`}>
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
        <h2 className='text-h2 font-semibold'>
          Message <span className='serif-accent text-grad'>sent.</span>
        </h2>
        <p className='mt-3 max-w-md text-body text-ink-2'>
          Thank you. I will answer within 24 hours.
        </p>
        <Button
          variant='secondary'
          onClick={onReset}
          className='!mt-8 !min-h-[48px] !px-6'
        >
          Send another message
        </Button>
      </div>
    </Reveal>
  );
}

// Watches the fields by itself, so a keystroke re-renders this button and not
// the whole page with the tunnel and the fox running on it.
// It says what is missing and fills up with every answer, then turns solid.
function SendButton({ form, loading, onFocus, onBlur }) {
  const { name, email, message } = Form.useWatch([], form) ?? {};
  const missing = [[name, 'Your name first'], [email, 'Your email next'], [message, 'Now the message']].filter(([v]) => !v?.trim());
  const empty = missing.length > 0;
  return (
    <div className={`relative overflow-hidden rounded-xl ${empty ? 'bg-ink-1/[0.08]' : ''}`}>
      {empty && <div aria-hidden className='absolute inset-0'><Fill pct={((3 - missing.length) / 3) * 100} className='h-full bg-accent/30' /></div>}
      <Button
        variant='primary'
        htmlType='submit'
        loading={loading}
        disabled={empty}
        block
        onFocus={onFocus}
        onBlur={onBlur}
        className={`relative !min-h-[56px] !rounded-xl !text-lg !font-semibold ${empty ? '!border-0 !bg-transparent !bg-none !text-ink-1 !opacity-100 !shadow-none' : ''}`}
      >
        {loading ? 'Sending' : empty ? missing[0][1] : 'Send message'}
      </Button>
    </div>
  );
}

const Contact = () => {
  const [form] = useForm();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [currentAnimation, setCurrentAnimation] = useState("idle");
  const [field, setField] = useState(null); // the one being filled in
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [foxFits] = useState(hasWebGL);
  const writing = currentAnimation === "walk"; // the fox walks, the tunnel eases off
  const mode = useSiteTheme();
  const reduce = useReducedMotion();
  const formCard = useRef(null);

  const handleFocus = (e) => { setCurrentAnimation("walk"); setField(e.target.id); };
  const handleBlur  = () => { setCurrentAnimation("idle"); setField(null); };

  // antd theme resolved from the live design tokens so inputs flip with
  // html[data-theme] instead of being locked to one palette.
  const antConfig = useMemo(() => {
    const accent = `rgb(${chan('--accent-c')})`;
    return {
      algorithm: mode === 'light' ? antdTheme.defaultAlgorithm : antdTheme.darkAlgorithm,
      token: {
        colorPrimary: accent,
        colorError: mode === 'light' ? '#c2263a' : '#ff7a88', // readable as text on the card
        colorBgContainer: `rgb(${chan('--surface-1-c')})`,
        colorBorder: `rgba(${chan('--line-c')}, ${mode === 'light' ? 0.22 : 0.18})`, // visible at rest
        colorText: `rgb(${chan('--ink-1-c')})`,
        colorTextPlaceholder: `rgb(${chan('--ink-3-c')})`,
        borderRadius: 12,
        fontFamily: 'inherit',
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
      setErrorMsg("The message did not go through. Try again, or");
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
      <section className='bench relative min-h-screen overflow-x-clip bg-bg text-ink-1'>
        <AmbientBackdrop />
        <HyperspaceHero slow={writing}>
          <h1 ref={followText} className='text-h1'>
            Get in <span className='serif-accent text-grad'>touch</span>
          </h1>
          <p className='mx-auto mt-4 text-body text-ink-2'>
            Write me a note and I will answer within 24 hours.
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

          {/* The form, and the fox who talks you through it. */}
          <div className='grid grid-cols-1 items-center gap-10 lg:grid-cols-5 lg:gap-14'>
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
                    <div className='grid gap-x-4 sm:grid-cols-2'>
                    <Form.Item
                      label='Name'
                      name='name'
                      rules={[
                        { required: true, message: 'Please tell me your name' },
                        { min: 2, message: 'Name must be at least 2 characters' },
                      ]}
                    >
                      <Input
                        size='large'
                        className='min-h-[52px] text-[16px]'
                        placeholder='Your name'
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                      />
                    </Form.Item>

                    <Form.Item
                      label='Email'
                      name='email'
                      rules={[
                        { required: true, message: 'I need an email to reply to' },
                        { type: 'email', message: 'That doesn\'t look like a valid email' },
                      ]}
                    >
                      <Input
                        size='large'
                        className='min-h-[52px] text-[16px]'
                        placeholder='your@email.com'
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                      />
                    </Form.Item>

                    </div>

                    <Form.Item
                      label='Message'
                      name='message'
                      className='!mb-9' // room for the counter above the button
                      rules={[
                        { required: true, message: 'Please write a short message' },
                        { min: 10, message: 'At least 10 characters so I have context' },
                      ]}
                    >
                      <Input.TextArea
                        rows={6}
                        className='text-[16px]'
                        placeholder='What are you working on?'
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
                            email me directly
                          </a>.
                        </span>
                      </motion.div>
                    )}

                    <Form.Item className='!mb-0'>
                      <SendButton form={form} loading={loading} onFocus={handleFocus} onBlur={handleBlur} />
                    </Form.Item>
                  </Form>
                </div>
              )}
            </div>

            <div className='lg:col-span-2'>
              {foxFits && (
                <IfItLoads>
                  <FoxStage currentAnimation={currentAnimation} accentLight={accentLight}>
                    <FoxSays form={form} field={field} state={loading ? 'sending' : submitted ? 'sent' : errorMsg ? 'failed' : null} />
                  </FoxStage>
                </IfItLoads>
              )}
            </div>
          </div>

          <div className='mt-24'>
            <h2 className='text-h2 font-semibold'>Or reach me <span className='serif-accent text-grad'>directly</span></h2>
            <div className='mt-8 flex flex-wrap items-center gap-x-6 gap-y-4'>
              <a href={`mailto:${EMAIL}`} className='min-w-0 py-2 font-serif text-[clamp(1.75rem,4.6vw,4rem)] italic leading-tight underline decoration-accent/50 decoration-1 underline-offset-[0.18em] transition-colors hover:text-accent [overflow-wrap:anywhere]'>
                {EMAIL.split('@')[0]}<wbr />@{EMAIL.split('@')[1]}
              </a>
              <Button onClick={copyEmail} className='!min-h-[48px] !px-5' icon={copiedEmail ? <CheckOutlined className='mo-pop text-accent-emerald' /> : <CopyOutlined />}>
                {copiedEmail ? 'Email copied' : 'Copy email'}
              </Button>
            </div>
            <Arrive how='right'>
              <ul className='mt-8 grid gap-x-10 border-t border-line sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 xl:gap-x-6'>
                {CHANNELS.map((c) => (
                  <li key={c.label} className='border-b border-line'>
                    <a href={c.href} {...(c.external ? { target: '_blank', rel: 'noreferrer' } : {})} className='group flex min-h-[88px] items-center gap-4 py-4 xl:flex-col xl:items-start xl:py-6'>
                      <span aria-hidden className={CHANNEL_ICON}>{c.icon}</span>
                      <span className='min-w-0'>
                        <span className='block text-[15px] text-ink-2'>{c.label}</span>
                        <span className='block text-lg font-semibold leading-snug [overflow-wrap:anywhere] transition-colors group-hover:text-accent'>{c.value}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </Arrive>
          </div>

          <SupportPanel />
        </div>
      </section>
    </ConfigProvider>
  );
};

// ─── Support / Buy me a coffee ───────────────────────────────────
// Ko-fi only: the code to scan, a button that opens it and one that copies it.
function SupportPanel() {
  const copyShare = async () => {
    try {
      await navigator.clipboard.writeText(KOFI_URL);
      notice.success('Ko-fi link copied');
    } catch { notice.error('Could not copy'); }
  };

  return (
    <Reveal y={20} className='mt-20 flex flex-col gap-8 rounded-3xl bg-surface-1 p-6 sm:flex-row sm:items-center sm:gap-10 sm:p-9'>
      <SupportQR payload={KOFI_URL} size={168} />
      <div className='min-w-0'>
        <h2 className='text-h2 font-semibold'>
          Buy me a <span className='serif-accent text-grad'>coffee</span>
        </h2>
        <p className='mt-3 max-w-[52ch] text-body text-ink-2'>
          Once or every month, it keeps the experiments running. Scan the code or open Ko-fi.
        </p>
        <div className='mt-6 flex flex-wrap gap-3'>
          <Button href={KOFI_URL} target='_blank' rel='noreferrer' className='!min-h-[48px] !px-6'>Open Ko-fi</Button>
          <Button variant='ghost' onClick={copyShare} className='!min-h-[48px]'>Copy link</Button>
        </div>
      </div>
    </Reveal>
  );
}

export default Contact;
