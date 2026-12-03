import emailjs from "@emailjs/browser";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import { Form, Input, Button, ConfigProvider, theme as antdTheme } from "antd";
import qrcode from "qrcode-generator";

import { Fox } from "../models";
import { Loader } from "../components";
import { notice } from "../lib/notice";
import Reveal from "../components/redesign/motion/Reveal";
import SplitHeading from "../components/redesign/motion/SplitHeading";
import MagneticButton from "../components/redesign/ui/MagneticButton";
import BigFooterCTA from "../components/redesign/sections/BigFooterCTA";

// ─── Support / Buy me a coffee ────────────────────────────────────
// Ko-fi only. UPI was removed at the user's request — the tip jar is
// international-only now.
const KOFI_URL = 'https://ko-fi.com/siddharthfulia';

// Tiny QR canvas — same qrcode-generator lib the /qr studio uses,
// but stripped down to plain square modules at a fixed size. Redraws
// whenever the payload changes.
function SupportQR({ payload, size = 220, fg = '#0a0a0e', bg = '#ffffff' }) {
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
    <div className='overflow-hidden rounded-xl bg-white p-2 shadow-elevated' style={{ width: size + 16, height: size + 16 }}>
      <canvas ref={canvasRef} className='block' />
    </div>
  );
}

const { useForm } = Form;

// Direct channels — same six links as before, restyled as labeled rows.
const CHANNEL_ROW =
  'min-h-[64px] flex items-center gap-3 rounded-xl border border-transparent px-3 py-3 transition-colors hover:border-line hover:bg-white/[0.04] group';
const CHANNEL_ICON =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-ink-2 transition-colors group-hover:border-line-strong group-hover:text-accent';

const Contact = () => {
  const [form] = useForm();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [currentAnimation, setCurrentAnimation] = useState("idle");

  const handleFocus = () => setCurrentAnimation("walk");
  const handleBlur  = () => setCurrentAnimation("idle");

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

  return (
    <ConfigProvider
      theme={{
        algorithm: antdTheme.darkAlgorithm,
        token: {
          colorPrimary: '#f6b23c',               // --accent
          colorBgContainer: '#111118',           // --surface-1
          colorBorder: 'rgba(255,255,255,0.16)', // --line-strong — visible at rest
          colorText: '#f4f4f6',                  // --text-1
          colorTextPlaceholder: '#7c7c88',       // --text-3
          borderRadius: 12,
          fontFamily: "'Geist', ui-sans-serif, system-ui, sans-serif",
          fontSize: 16,                          // 16px inputs — no iOS zoom
        },
        components: {
          Input: {
            activeBorderColor: '#f6b23c',
            hoverBorderColor: '#f6b23c',
            activeShadow: '0 0 0 3px rgba(246,178,60,0.12)',
            paddingBlock: 12,
            paddingInline: 14,
            fontSize: 16,
            fontSizeLG: 16,
          },
        },
      }}
    >
      <section className='relative min-h-screen bg-bg pt-28 text-ink-1 sm:pt-32'>
        <div className='mx-auto max-w-container px-4 pb-24 sm:px-6'>
          {/* Section header */}
          <Reveal className='mb-12 sm:mb-16'>
            <p className='eyebrow'>Contact</p>
            <SplitHeading
              as='h1'
              className='mt-4 text-h1 font-extrabold tracking-tight'
              text="Get in *touch*"
            />
            <p className='mt-5 max-w-2xl leading-relaxed text-ink-2'>
              Let's build something great together. Drop a note and I'll get back within 24 hours
              — or reach me directly on any of the channels below.
            </p>
          </Reveal>

          {/* Two-column layout */}
          <div className='grid grid-cols-1 items-start gap-10 lg:grid-cols-5 lg:gap-14'>
            {/* Form column */}
            <div className='flex flex-col gap-6 lg:col-span-3'>
              {submitted ? (
                /* ── Success state — replaces the form entirely so the
                       user gets clear positive feedback, no toast guesswork. ── */
                <Reveal y={16} className='flex flex-col items-center rounded-card border border-line bg-surface-1 p-6 text-center sm:p-10'>
                  <div className='mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-accent-emerald/40 bg-accent-emerald/10'>
                    <svg width='32' height='32' viewBox='0 0 24 24' fill='none' stroke='#34d399'
                         strokeWidth='3' strokeLinecap='round' strokeLinejoin='round'>
                      <polyline points='20 6 9 17 4 12' />
                    </svg>
                  </div>
                  <h2 className='text-h2 font-extrabold tracking-tight'>
                    Message <span className='serif-accent text-grad'>sent.</span>
                  </h2>
                  <p className='mt-3 max-w-md leading-relaxed text-ink-2'>
                    Thanks for reaching out — I'll get back to you within 24 hours.
                    In the meantime, feel free to connect on any of the channels below.
                  </p>
                  <button
                    type='button'
                    onClick={handleReset}
                    className='mt-8 inline-flex min-h-[48px] items-center rounded-full border border-line-strong px-6 py-3 text-[15px] font-semibold text-ink-1 transition-colors hover:bg-white/5'
                  >
                    Send another message
                  </button>
                </Reveal>
              ) : (
                <Reveal y={20} className='rounded-card border border-line bg-surface-1 p-5 sm:p-8'>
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
                        className='text-[16px]'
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
                        className='text-[16px]'
                        placeholder='your@email.com'
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                      />
                    </Form.Item>

                    <Form.Item
                      label={<span className='eyebrow'>Message</span>}
                      name='message'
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
                      <div className='mb-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200'>
                        <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor'
                             strokeWidth='2' strokeLinecap='round' className='mt-0.5 shrink-0'>
                          <circle cx='12' cy='12' r='10' /><line x1='12' y1='8' x2='12' y2='12' />
                          <line x1='12' y1='16' x2='12.01' y2='16' />
                        </svg>
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <Form.Item className='!mb-0'>
                      <Button
                        htmlType='submit'
                        type='primary'
                        size='large'
                        loading={loading}
                        block
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                        style={{
                          background: 'var(--accent)',
                          border: 'none',
                          color: 'var(--accent-ink)',
                          fontWeight: 600,
                          height: 52,
                          borderRadius: 999,
                          fontSize: 16,
                        }}
                      >
                        {loading ? 'Sending…' : 'Send message'}
                      </Button>
                    </Form.Item>
                  </Form>
                </Reveal>
              )}

              {/* Direct contacts — labeled rows so the actual handles +
                  email are visible at a glance, not buried behind icons. */}
              <Reveal y={20} delay={0.08} className='rounded-card border border-line bg-surface-1 p-5 sm:p-6'>
                <p className='eyebrow mb-4'>Find me here</p>
                <div className='grid auto-rows-fr grid-cols-1 items-stretch gap-2 sm:grid-cols-2'>
                  <a href='mailto:siddharthfulia7@gmail.com' className={CHANNEL_ROW}>
                    <span className={CHANNEL_ICON}>
                      <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                        <rect x='2' y='4' width='20' height='16' rx='2' /><path d='m22 7-10 5L2 7' />
                      </svg>
                    </span>
                    <span className='flex min-w-0 flex-col'>
                      <span className='text-[10px] uppercase tracking-wider text-ink-3'>Email</span>
                      <span className='truncate text-sm text-ink-2 transition-colors group-hover:text-ink-1'>
                        siddharthfulia7@gmail.com
                      </span>
                    </span>
                  </a>

                  <a href='https://wa.me/918104031595?text=Hi%20Siddharth!%20I%20found%20your%20portfolio%20and%20would%20love%20to%20connect.'
                    target='_blank' rel='noreferrer' className={CHANNEL_ROW}>
                    <span className={CHANNEL_ICON}>
                      <svg width='15' height='15' viewBox='0 0 24 24' fill='currentColor'>
                        <path d='M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.198.297-.768.967-.941 1.164-.173.198-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z' />
                      </svg>
                    </span>
                    <span className='flex min-w-0 flex-col'>
                      <span className='text-[10px] uppercase tracking-wider text-ink-3'>WhatsApp</span>
                      <span className='truncate text-sm text-ink-2 transition-colors group-hover:text-ink-1'>
                        +91 81040 31595
                      </span>
                    </span>
                  </a>

                  <a href='tel:+918104031595' className={CHANNEL_ROW}>
                    <span className={CHANNEL_ICON}>
                      <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                        <path d='M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z' />
                      </svg>
                    </span>
                    <span className='flex min-w-0 flex-col'>
                      <span className='text-[10px] uppercase tracking-wider text-ink-3'>Phone</span>
                      <span className='truncate text-sm text-ink-2 transition-colors group-hover:text-ink-1'>
                        +91 81040 31595
                      </span>
                    </span>
                  </a>

                  <a href='https://github.com/SiddharthFulia'
                    target='_blank' rel='noreferrer' className={CHANNEL_ROW}>
                    <span className={CHANNEL_ICON}>
                      <svg width='15' height='15' viewBox='0 0 24 24' fill='currentColor'>
                        <path d='M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1-.02-1.96-3.2.7-3.88-1.54-3.88-1.54-.52-1.34-1.27-1.69-1.27-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.67 1.24 3.32.95.1-.74.4-1.24.72-1.53-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56C20.71 21.39 24 17.08 24 12 24 5.73 18.77.5 12 .5z' />
                      </svg>
                    </span>
                    <span className='flex min-w-0 flex-col'>
                      <span className='text-[10px] uppercase tracking-wider text-ink-3'>GitHub</span>
                      <span className='truncate text-sm text-ink-2 transition-colors group-hover:text-ink-1'>
                        @SiddharthFulia
                      </span>
                    </span>
                  </a>

                  <a href='https://www.linkedin.com/in/siddharth-fulia/'
                    target='_blank' rel='noreferrer' className={CHANNEL_ROW}>
                    <span className={CHANNEL_ICON}>
                      <svg width='15' height='15' viewBox='0 0 24 24' fill='currentColor'>
                        <path d='M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.37V9h3.41v1.56h.05c.47-.9 1.64-1.85 3.37-1.85 3.6 0 4.26 2.37 4.26 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z' />
                      </svg>
                    </span>
                    <span className='flex min-w-0 flex-col'>
                      <span className='text-[10px] uppercase tracking-wider text-ink-3'>LinkedIn</span>
                      <span className='truncate text-sm text-ink-2 transition-colors group-hover:text-ink-1'>
                        siddharth-fulia
                      </span>
                    </span>
                  </a>

                  <a href='https://github.com/Sid-passion'
                    target='_blank' rel='noreferrer' className={CHANNEL_ROW}>
                    <span className={CHANNEL_ICON}>
                      <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                        <rect x='3' y='4' width='18' height='16' rx='2' /><path d='M9 9h6M9 13h6M9 17h4' />
                      </svg>
                    </span>
                    <span className='flex min-w-0 flex-col'>
                      <span className='text-[10px] uppercase tracking-wider text-ink-3'>Work · Private</span>
                      <span className='truncate text-sm text-ink-2 transition-colors group-hover:text-ink-1'>
                        @Sid-passion
                      </span>
                    </span>
                  </a>
                </div>
              </Reveal>
            </div>

            {/* 3D Fox column — hidden on mobile. Grounded with a soft radial
                base so the model reads as standing on the page, not floating.
                Placement/shadow only — scene props untouched. */}
            <div className='hidden lg:sticky lg:top-28 lg:col-span-2 lg:block'>
              <div className='relative h-[560px]'>
                {/* ground: warm pool of light + contact shadow under the fox */}
                <div aria-hidden className='pointer-events-none absolute inset-x-6 bottom-16 h-28 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(246,178,60,0.16),transparent_70%)] blur-2xl' />
                <div aria-hidden className='pointer-events-none absolute inset-x-14 bottom-20 h-10 rounded-[50%] bg-black/70 blur-xl' />
                <Canvas
                  camera={{
                    position: [0, 0, 5],
                    fov: 75,
                    near: 0.1,
                    far: 1000,
                  }}
                >
                  <directionalLight position={[0, 0, 1]} intensity={2.5} />
                  <ambientLight intensity={1} />
                  <pointLight position={[5, 10, 0]} intensity={2} />
                  <spotLight
                    position={[10, 10, 10]}
                    angle={0.15}
                    penumbra={1}
                    intensity={2}
                  />

                  <Suspense fallback={<Loader />}>
                    <Fox
                      currentAnimation={currentAnimation}
                      position={[0.5, 0.35, 0]}
                      rotation={[12.629, -0.6, 0]}
                      scale={[0.5, 0.5, 0.5]}
                    />
                  </Suspense>
                </Canvas>
              </div>
              <p className='mt-2 text-center text-caption text-ink-3'>
                He walks when you type. <span className='serif-accent'>Try it.</span>
              </p>
            </div>
          </div>

          {/* Support / Buy me a coffee — Ko-fi tip jar. */}
          <SupportPanel />
        </div>
      </section>

      <BigFooterCTA />
    </ConfigProvider>
  );
};

// ─── Support / Buy me a coffee ───────────────────────────────────
// Single Ko-fi tip jar. QR + copy link + open button.
function SupportPanel() {
  const copyShare = async () => {
    try {
      await navigator.clipboard.writeText(KOFI_URL);
      notice.success('Ko-fi link copied');
    } catch { notice.error('Could not copy'); }
  };

  return (
    <Reveal className='mt-12 sm:mt-16'>
      <div className='rounded-card border border-line bg-surface-1 p-5 sm:p-8'>
        <div className='mb-6'>
          <p className='eyebrow'>Support</p>
          <h2 className='mt-3 text-h2 font-extrabold tracking-tight'>
            Buy me a <span className='serif-accent text-grad'>coffee</span>
          </h2>
        </div>

        <div className='grid grid-cols-1 items-center gap-6 md:grid-cols-2'>
          <div className='flex justify-center md:justify-start'>
            <SupportQR payload={KOFI_URL} size={220} />
          </div>

          <div className='flex flex-col gap-4'>
            <p className='leading-relaxed text-ink-2'>
              One-off tips or monthly membership — either helps keep the experiments running.
            </p>
            <div className='break-all rounded-xl border border-line bg-surface-2 px-4 py-3 font-mono text-[12px] text-ink-2'>
              {KOFI_URL}
            </div>
            <div className='flex flex-wrap items-center gap-3'>
              <MagneticButton as='a' href={KOFI_URL} target='_blank' rel='noreferrer' className='min-h-[44px]'>
                Open Ko-fi
              </MagneticButton>
              <button
                type='button'
                onClick={copyShare}
                className='inline-flex min-h-[44px] items-center rounded-full border border-line-strong px-5 py-2.5 text-[15px] font-medium text-ink-1 transition-colors hover:bg-white/5'
              >
                Copy link
              </button>
            </div>
            <p className='text-caption leading-snug text-ink-3'>
              Every scan is optional — thank you for reading this far.
            </p>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

export default Contact;
