// ThinkingOrbsGallery — an educational Lab experiment for the
// `thinking-orbs` React library by Jakub Antalik.
//
// Shows every state the library ships (nine), both size presets
// (64 for chat-avatar scale, 20 for inline-text scale), a live
// speed control, a theme switch, a global freeze switch, and a
// copy-paste code snippet. The point is UX literacy: every
// waiting state should announce what the agent is actually
// doing, and each orb is a verb.
//
// Repo:       github.com/Jakubantalik/thinking-orbs
// Playground: libraries.dev/orbs
// License:    MIT

import { useState, useMemo, useCallback } from 'react'
import { Segmented, Switch, message } from 'antd'
import { ThinkingOrb } from 'thinking-orbs'
import { Slider } from '../ui'

/* ── The nine tuned states, verbatim from the library guide ── */
const STATES = [
  {
    id: 'working',
    motion: 'Particles on tilted orbits.',
    use:    'The default "busy". Use when nothing more specific fits.',
  },
  {
    id: 'searching',
    motion: 'A scan meridian sweeps a dotted globe.',
    use:    'Retrieval, lookups, index scans, RAG queries.',
  },
  {
    id: 'solving',
    motion: 'Bands scramble in quarter turns, then click back solved.',
    use:    'Reasoning, planning, multi-step chains.',
  },
  {
    id: 'listening',
    motion: 'A waveform rolls through latitude rings.',
    use:    'Voice input, mic open, waiting for the user.',
  },
  {
    id: 'connecting',
    motion: 'A constellation wires itself, packets running the edges.',
    use:    'Handshakes, tools booting, MCP servers, external calls.',
  },
  {
    id: 'weaving',
    motion: 'Three strands plait around the sphere.',
    use:    'Merging sources, joining context, stitching results.',
  },
  {
    id: 'composing',
    motion: 'An undulating multi-band sash.',
    use:    'Writing, drafting, generating prose.',
  },
  {
    id: 'breathing',
    motion: 'A face-on ring slowly morphing.',
    use:    'Idle, standing by, warm but doing nothing right now.',
  },
  {
    id: 'shaping',
    motion: 'A dotted outline morphs circle → triangle → square.',
    use:    'Transforming, formatting, restructuring output.',
  },
]

/* ── Small "chip" wrapper that shows the size=20 inline orb ── */
const InlineOrb = ({ state, speed, theme, paused }) => (
  <span className='inline-flex items-center gap-1.5 text-[11px] text-fg-muted font-mono px-2 py-1 rounded-md bg-white/[0.04] border border-white/10'>
    <ThinkingOrb
      state={state}
      size={20}
      speed={speed}
      theme={theme}
      paused={paused}
      aria-hidden='true'
    />
    <span>size=20</span>
  </span>
)

/* ── One card in the 3×3 grid ── */
const OrbCard = ({ meta, speed, theme, globalPaused, sizePreview }) => {
  const [localPaused, setLocalPaused] = useState(false)
  const paused = globalPaused || localPaused

  const show64 = sizePreview === '64' || sizePreview === 'both'
  const show20 = sizePreview === '20' || sizePreview === 'both'

  return (
    <div className='luxe-glass rounded-2xl border border-white/10 p-5 flex flex-col gap-3'>
      {/* Header: name + pause toggle */}
      <div className='flex items-center justify-between gap-3'>
        <h3 className='font-bold text-fg-primary text-base leading-tight'>
          <span className='font-mono text-amber-300'>{meta.id}</span>
        </h3>
        <label className='flex items-center gap-1.5 text-[11px] text-fg-muted cursor-pointer'>
          <span>Pause</span>
          <Switch
            size='small'
            checked={localPaused}
            onChange={setLocalPaused}
            aria-label={`Pause ${meta.id} orb`}
          />
        </label>
      </div>

      {/* Live orb */}
      <div className='relative w-full h-32 rounded-xl border border-white/10 bg-black/30 flex items-center justify-center overflow-hidden'>
        <div
          aria-hidden
          className='absolute inset-0 opacity-40 pointer-events-none'
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(251,191,36,0.10), transparent 60%)',
          }}
        />
        {show64 && (
          <ThinkingOrb
            state={meta.id}
            size={64}
            speed={speed}
            theme={theme}
            paused={paused}
            aria-label={`${meta.id} orb, 64px`}
          />
        )}
        {!show64 && show20 && (
          <ThinkingOrb
            state={meta.id}
            size={20}
            speed={speed}
            theme={theme}
            paused={paused}
            aria-label={`${meta.id} orb, 20px`}
          />
        )}
      </div>

      {/* Descriptions */}
      <div className='space-y-1.5'>
        <div>
          <div className='text-[10px] font-mono uppercase tracking-widest text-fg-muted'>
            Motion
          </div>
          <div className='text-[13px] text-fg-secondary leading-snug'>
            {meta.motion}
          </div>
        </div>
        <div>
          <div className='text-[10px] font-mono uppercase tracking-widest text-fg-muted'>
            Use case
          </div>
          <div className='text-[13px] text-fg-secondary leading-snug'>
            {meta.use}
          </div>
        </div>
      </div>

      {/* Inline size=20 reference (only when 64 is the main preview) */}
      {show64 && show20 && (
        <div className='pt-1'>
          <InlineOrb
            state={meta.id}
            speed={speed}
            theme={theme}
            paused={paused}
          />
        </div>
      )}
    </div>
  )
}

/* ── Code snippet — copy-paste ready ── */
const SNIPPET = `import { ThinkingOrb } from 'thinking-orbs'

function LoadingAnalysis() {
  return (
    <ThinkingOrb
      state="searching"
      size={64}
      aria-label="Analysing repository..."
    />
  )
}`

const CodeSnippet = () => {
  const [copied, setCopied] = useState(false)
  const copy = useCallback(() => {
    navigator.clipboard.writeText(SNIPPET).then(
      () => {
        setCopied(true)
        message.success('Snippet copied')
        setTimeout(() => setCopied(false), 1600)
      },
      () => message.error('Copy failed'),
    )
  }, [])

  return (
    <div className='luxe-glass rounded-2xl border border-white/10 overflow-hidden'>
      <div className='flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-white/[0.03]'>
        <div className='flex items-center gap-2'>
          <span className='w-2 h-2 rounded-full bg-rose-400/80' />
          <span className='w-2 h-2 rounded-full bg-amber-300/80' />
          <span className='w-2 h-2 rounded-full bg-emerald-400/80' />
          <span className='ml-2 text-[11px] font-mono text-fg-muted'>
            LoadingAnalysis.jsx
          </span>
        </div>
        <button
          type='button'
          onClick={copy}
          className='px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-fg-secondary hover:text-fg-primary transition-colors'
        >
          {copied ? 'Copied ✓' : 'Copy'}
        </button>
      </div>
      <pre className='p-4 text-[12.5px] leading-relaxed text-fg-secondary overflow-x-auto font-mono bg-black/30'>
        <code>{SNIPPET}</code>
      </pre>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
 * Main gallery
 * ────────────────────────────────────────────────────────── */
const ThinkingOrbsGallery = () => {
  const [speed, setSpeed] = useState(1)
  const [theme, setTheme] = useState('auto') // auto | dark | light
  const [globalPaused, setGlobalPaused] = useState(false)
  const [sizePreview, setSizePreview] = useState('both') // '64' | '20' | 'both'

  const speedLabel = useMemo(() => `${speed.toFixed(2)}x`, [speed])

  return (
    <div className='space-y-6'>
      {/* ── Header ── */}
      <header className='space-y-2'>
        <div className='eyebrow-mono text-fg-muted text-[11px] tracking-widest uppercase'>
          // Educational · library: thinking-orbs v0.3.2 · MIT
        </div>
        <h2 className='font-poppins font-black text-2xl md:text-3xl leading-tight'>
          <span className='gradient-text-amber'>Thinking Orbs</span>
          <span className='text-fg-secondary'> · UI/UX Guide for AI Loading States</span>
        </h2>
        <p className='text-fg-muted text-sm max-w-3xl'>
          Every waiting state should announce what&rsquo;s actually happening. Nine
          orbs, nine verbs an agent can be doing — pick the one that matches the
          work, not the generic spinner. Hover a card to read its motion and
          canonical use case; toggle any orb individually or freeze the whole
          row from the controls above.
        </p>
      </header>

      {/* ── Controls panel ── */}
      <section
        aria-label='Playground controls'
        className='luxe-glass rounded-2xl border border-white/10 p-5 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5'
      >
        {/* Speed */}
        <div>
          <div className='flex items-center justify-between mb-1'>
            <label htmlFor='orbs-speed' className='text-xs font-semibold text-fg-secondary'>
              Speed multiplier
            </label>
            <span className='text-[11px] font-mono text-amber-300'>{speedLabel}</span>
          </div>
          <Slider
            id='orbs-speed'
            accent='amber'
            min={0.25}
            max={2.5}
            step={0.05}
            value={speed}
            onChange={setSpeed}
            marks={{ 0.25: '0.25x', 1: '1x', 2.5: '2.5x' }}
            tooltip={{ formatter: (v) => `${Number(v).toFixed(2)}x` }}
          />
          <p className='text-[11px] text-fg-muted mt-1'>
            Applied on top of each mode&rsquo;s baked-in tempo.
          </p>
        </div>

        {/* Theme */}
        <div>
          <div className='text-xs font-semibold text-fg-secondary mb-1.5'>Theme</div>
          <Segmented
            block
            value={theme}
            onChange={setTheme}
            options={[
              { label: 'Auto',  value: 'auto'  },
              { label: 'Dark',  value: 'dark'  },
              { label: 'Light', value: 'light' },
            ]}
          />
          <p className='text-[11px] text-fg-muted mt-1'>
            Auto follows the surrounding <code className='text-amber-300'>data-theme</code> or OS preference.
          </p>
        </div>

        {/* Global pause */}
        <div className='flex items-center justify-between gap-4'>
          <div>
            <div className='text-xs font-semibold text-fg-secondary'>Global freeze</div>
            <p className='text-[11px] text-fg-muted mt-0.5'>
              Halts every orb on the current frame — good for screenshots.
            </p>
          </div>
          <Switch
            checked={globalPaused}
            onChange={setGlobalPaused}
            aria-label='Freeze all orbs'
          />
        </div>

        {/* Size preview */}
        <div>
          <div className='text-xs font-semibold text-fg-secondary mb-1.5'>
            Size preview
          </div>
          <Segmented
            block
            value={sizePreview}
            onChange={setSizePreview}
            options={[
              { label: '64 only',  value: '64'   },
              { label: '20 only',  value: '20'   },
              { label: 'Both',     value: 'both' },
            ]}
          />
          <p className='text-[11px] text-fg-muted mt-1'>
            64 is chat-avatar scale · 20 is inline-text scale · both share one clock.
          </p>
        </div>
      </section>

      {/* ── 3 × 3 orb grid ── */}
      <section aria-label='Nine orb states' className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
        {STATES.map((s) => (
          <OrbCard
            key={s.id}
            meta={s}
            speed={speed}
            theme={theme}
            globalPaused={globalPaused}
            sizePreview={sizePreview}
          />
        ))}
      </section>

      {/* ── Code snippet ── */}
      <section aria-label='Copy-paste example'>
        <h3 className='text-fg-primary font-bold text-sm mb-2'>Drop it in</h3>
        <p className='text-fg-muted text-xs mb-3 max-w-2xl'>
          One import, one component. Pass <code className='text-amber-300'>state</code>, an
          optional <code className='text-amber-300'>size</code>, and an{' '}
          <code className='text-amber-300'>aria-label</code> that names the actual work.
          Assistive tech announces the work; sighted users see the verb.
        </p>
        <CodeSnippet />
      </section>

      {/* ── Meta / credits ── */}
      <section
        aria-label='About the library'
        className='luxe-glass rounded-2xl border border-white/10 p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]'
      >
        <div>
          <div className='text-[10px] font-mono uppercase tracking-widest text-fg-muted mb-1.5'>
            Credits
          </div>
          <ul className='space-y-1 text-fg-secondary'>
            <li>
              <span className='text-fg-muted'>Author:</span>{' '}
              <span className='text-fg-primary font-semibold'>Jakub Antalik</span>
            </li>
            <li>
              <span className='text-fg-muted'>License:</span>{' '}
              <span className='font-mono text-emerald-300'>MIT</span>
            </li>
            <li>
              <span className='text-fg-muted'>Repo:</span>{' '}
              <a
                href='https://github.com/Jakubantalik/thinking-orbs'
                target='_blank'
                rel='noreferrer'
                className='text-amber-300 hover:text-amber-200 underline underline-offset-2'
              >
                github.com/Jakubantalik/thinking-orbs
              </a>
            </li>
            <li>
              <span className='text-fg-muted'>Playground:</span>{' '}
              <a
                href='https://libraries.dev/orbs'
                target='_blank'
                rel='noreferrer'
                className='text-amber-300 hover:text-amber-200 underline underline-offset-2'
              >
                libraries.dev/orbs
              </a>
            </li>
          </ul>
        </div>
        <div>
          <div className='text-[10px] font-mono uppercase tracking-widest text-fg-muted mb-1.5'>
            Runtime behaviour
          </div>
          <ul className='space-y-1 text-fg-secondary list-disc pl-4'>
            <li>One shared clock across every instance on the page — a row stays in phase.</li>
            <li>Animation auto-pauses when the orb is offscreen or the tab is hidden.</li>
            <li>Device-pixel ratio capped at 2 so retina panels don&rsquo;t melt.</li>
            <li>Respects <code className='text-amber-300'>prefers-reduced-motion</code> (freezes instead of spinning).</li>
          </ul>
        </div>
      </section>
    </div>
  )
}

export default ThinkingOrbsGallery
