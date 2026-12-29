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

import { useState } from 'react'
import { CaretRightFilled, PauseOutlined } from '@ant-design/icons'
import { ThinkingOrb } from 'thinking-orbs'
import CopyButton from './CopyButton'
import { Act, Choice, Deck, Dial } from './kit'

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

/* ── One orb: it holds still while you press on it, and its two texts ── */
const OrbCard = ({ meta, speed, theme, globalPaused, sizePreview }) => {
  const [localPaused, setLocalPaused] = useState(false)
  const paused = globalPaused || localPaused
  const sizes = sizePreview === 'both' ? [64, 20] : [Number(sizePreview)]
  const orb = (size) => <ThinkingOrb key={size} state={meta.id} size={size} speed={speed} theme={theme} paused={paused} aria-label={`${meta.id} orb, ${size}px`} />
  return (
    <div className='flex min-w-0 flex-col rounded-2xl bg-bg p-3.5 sm:p-5'>
      <div className={`flex h-24 items-center justify-center gap-4 sm:h-28 sm:gap-6 rounded-xl ${theme === 'light' ? 'bg-white' : ''}`}>{sizes.map(orb)}</div>
      <div className='mt-3 flex items-center justify-between gap-1'>
        <h3 className='text-base sm:text-lg font-semibold first-letter:uppercase'>{meta.id}</h3>
        <Act variant='ghost' className='!min-h-[44px] !w-11 !px-0' icon={paused ? <CaretRightFilled /> : <PauseOutlined />} aria-label={`${localPaused ? 'Move' : 'Hold'} ${meta.id}`} disabled={globalPaused} onClick={() => setLocalPaused((v) => !v)} />
      </div>
      <p className='mt-1 text-[15px] leading-snug text-ink-1'>{meta.use}</p>
      <p className='mt-2 text-[15px] leading-snug text-ink-2'>{meta.motion}</p>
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

/* ─────────────────────────────────────────────────────────────
 * Main gallery
 * ────────────────────────────────────────────────────────── */
const ThinkingOrbsGallery = () => {
  const [speed, setSpeed] = useState(1)
  const [theme, setTheme] = useState('auto') // auto | dark | light
  const [globalPaused, setGlobalPaused] = useState(false)
  const [sizePreview, setSizePreview] = useState('both') // '64' | '20' | 'both'

  return (
    <div>
      <Deck
        side={
          <>
            <Dial label='Speed' say={`${speed.toFixed(2)}x`} min={0.25} max={2.5} step={0.05} value={speed} onChange={setSpeed} />
            <Choice label='Size' cell={80} value={sizePreview} onChange={setSizePreview} options={[{ key: '64', label: '64 px' }, { key: '20', label: '20 px' }, { key: 'both', label: 'Both' }]} />
            <Choice label='Theme' cell={80} value={theme} onChange={setTheme} options={[{ key: 'auto', label: 'Auto' }, { key: 'dark', label: 'Dark' }, { key: 'light', label: 'Light' }]} />
            <Act variant='primary' icon={globalPaused ? <CaretRightFilled /> : <PauseOutlined />} onClick={() => setGlobalPaused((v) => !v)}>{globalPaused ? 'Let them move' : 'Hold all nine'}</Act>
            <p className='text-[15px] leading-relaxed text-ink-2'>
              A waiting screen should say what is going on. Each orb stands for one kind of work: pick the one that fits
              instead of a plain spinner. All of them run on one clock and stop off screen or when the visitor asked for
              less motion.
            </p>
            <p className='text-[15px] leading-relaxed text-ink-2'>
              Made by Jakub Antalik, free under the MIT licence.{' '}
              <a href='https://github.com/Jakubantalik/thinking-orbs' target='_blank' rel='noreferrer' className='font-medium text-accent underline underline-offset-4'>Code</a>{' '}and{' '}
              <a href='https://libraries.dev/orbs' target='_blank' rel='noreferrer' className='font-medium text-accent underline underline-offset-4'>playground</a>
            </p>
          </>
        }
      >
        <section aria-label='Nine orb states' className='grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-3'>
          {STATES.map((s) => (
            <OrbCard key={s.id} meta={s} speed={speed} theme={theme} globalPaused={globalPaused} sizePreview={sizePreview} />
          ))}
        </section>
      </Deck>

      <section aria-label='Copy-paste example' className='mt-10'>
        <div className='mb-4 flex flex-wrap items-center justify-between gap-4'>
          <h2 className='text-h3 font-semibold'>One import, one component</h2>
          <CopyButton getText={() => SNIPPET} label='Copy code' />
        </div>
        <pre data-lenis-prevent tabIndex={0} className='overflow-x-auto rounded-2xl bg-bg px-5 py-5 font-mono text-sm leading-[1.75] text-ink-1'>
          <code>{SNIPPET}</code>
        </pre>
      </section>
    </div>
  )
}

export default ThinkingOrbsGallery
