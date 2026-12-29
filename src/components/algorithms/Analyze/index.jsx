// Analyze — step-through debugger for the algorithms pages.
//
// Given a chunk of source (Python or ES5 JavaScript), this component:
//   1) Lazy-loads Pyodide (CDN, ~6 MB) or js-interpreter (CDN, ~200 KB)
//      on first Trace click.
//   2) Runs the code with a per-line tracer to build a list of frames.
//      Each frame captures the current line, event type ('line' | 'call'
//      | 'return' | 'exception'), and a shallow repr'd snapshot of local
//      variables.
//   3) Renders a three-pane UI:
//        left  = code with current-line highlight + hover-a-var-for-value
//        right = variables panel (delta-highlighted, expandable)
//        bottom = transport bar (play, pause, step, scrub, speed)
//   4) Caps traces at 5000 frames so infinite loops can't OOM the tab.
//
// C / C++ / Java / Rust: not supported yet — show "coming soon" panel.
//   Real step-through for those would need GDB output parsing on the BE.
//
// Reduced motion: autoplay disabled when the user prefers less motion.
//   Users can still Step + Scrub manually.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CaretRightFilled, ReloadOutlined, WarningFilled } from '@ant-design/icons'
import { Button } from '../../ui'
import VariablesPanel from './VariablesPanel'
import TransportBar from './TransportBar'
import HoverTooltip from './HoverTooltip'

// Lang keys the runners actually support.
const SUPPORTED = new Set(['python', 'javascript', 'js'])
function normalizeLang(lang) {
  if (lang === 'js') return 'javascript'
  return lang
}

function prefersReducedMotion() {
  try {
    return typeof window !== 'undefined'
      && window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch { return false }
}

// Tokenise a line into runs of identifiers vs. everything else so we can
// wire mouseenter handlers only onto identifier spans. Same regex as
// MultiLangCode.jsx tint fn — but we keep it simpler here since we don't
// need syntax colours (the runtime highlight is what matters).
const IDENT_RE = /([A-Za-z_][A-Za-z0-9_]*)/g

function CodePane({ code, activeLine, locals, onHoverVar, onLeaveVar }) {
  const lines = useMemo(() => code.replace(/\t/g, '  ').split('\n'), [code])
  const box = useRef(null)
  // Keep the running line in the middle of the pane; the page itself stays put.
  useEffect(() => {
    const pane = box.current, row = pane?.querySelector('[data-running]')
    if (row) pane.scrollTop = row.offsetTop - pane.offsetTop - pane.clientHeight / 2
  }, [activeLine])
  return (
    <div data-theme="dark" className="overflow-hidden rounded-2xl bg-bg">
      <pre ref={box} data-lenis-prevent tabIndex={0} className="max-h-[480px] overflow-auto py-4 font-mono text-sm leading-6 text-ink-1">
        {lines.map((raw, i) => {
          const lineNo = i + 1
          const isActive = activeLine === lineNo
          // Split each line into identifier + non-identifier chunks.
          const parts = []
          let last = 0
          const line = raw.length ? raw : ' '
          let m
          IDENT_RE.lastIndex = 0
          while ((m = IDENT_RE.exec(line)) !== null) {
            if (m.index > last) parts.push({ kind: 'txt', text: line.slice(last, m.index) })
            parts.push({ kind: 'id', text: m[0] })
            last = m.index + m[0].length
          }
          if (last < line.length) parts.push({ kind: 'txt', text: line.slice(last) })

          return (
            <div
              key={i}
              data-running={isActive || undefined}
              className={`flex w-max min-w-full items-start gap-4 px-4 transition-colors ${isActive ? 'bg-accent/20' : ''}`}
            >
              <span className={`select-none w-7 text-right shrink-0 ${
                isActive ? 'text-accent font-medium' : 'text-ink-3'
              }`}>{lineNo}</span>
              <span className="flex-1 whitespace-pre">
                {parts.map((p, j) => {
                  if (p.kind === 'txt') return <span key={j}>{p.text}</span>
                  const hasValue = locals && p.text in locals
                  return (
                    <span
                      key={j}
                      className={`${hasValue ? 'cursor-help underline decoration-dotted decoration-amber-400/40 underline-offset-2' : ''}`}
                      onMouseEnter={hasValue ? (e) => onHoverVar(p.text, e.clientX, e.clientY) : undefined}
                      onMouseLeave={hasValue ? onLeaveVar : undefined}
                    >
                      {p.text}
                    </span>
                  )
                })}
              </span>
            </div>
          )
        })}
      </pre>
    </div>
  )
}

export default function Analyze({ code, lang, topicSlug }) {
  const normalized = normalizeLang(lang)
  const supported = SUPPORTED.has(normalized)

  // Runtime state
  const [frames, setFrames] = useState([])
  const [step, setStep] = useState(0)
  const [status, setStatus] = useState('idle') // 'idle' | 'loading' | 'tracing' | 'ready' | 'error'
  const [statusMsg, setStatusMsg] = useState('')
  const [output, setOutput] = useState('')
  const [capped, setCapped] = useState(false)

  // The reference implementations in code snippets are usually just
  // `def foo(...)` — no call site. Users can append a demo invocation
  // here that gets concatenated to the source before tracing. Pre-fill
  // with a language-aware placeholder so first-time users see what to
  // type.
  const defaultDemo = useMemo(() => {
    if (normalized === 'python') return '# Optional: add a call to see it execute, e.g.:\n# print(fn(args))\n'
    return '// Optional: add a call to see it execute, e.g.:\n// console.log(fn(args));\n'
  }, [normalized])
  const [demoCall, setDemoCall] = useState(defaultDemo)
  useEffect(() => { setDemoCall(defaultDemo) }, [defaultDemo])

  // Combined source: user code + demo call, only if the demo call
  // has real content (not just the placeholder comment).
  const effectiveCode = useMemo(() => {
    const trimmed = (demoCall || '').split('\n')
      .filter(l => !/^\s*(#|\/\/)/.test(l))
      .join('\n').trim()
    if (!trimmed) return code
    return `${code}\n\n${demoCall}`
  }, [code, demoCall])

  // Playback
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const playTimerRef = useRef(null)
  const reducedMotion = useMemo(() => prefersReducedMotion(), [])

  // Hover tooltip
  const [hover, setHover] = useState({ name: null, x: 0, y: 0 })

  // Reset the trace when the code or language changes.
  useEffect(() => {
    setFrames([])
    setStep(0)
    setStatus('idle')
    setStatusMsg('')
    setOutput('')
    setCapped(false)
    setPlaying(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, normalized, topicSlug])

  // Stop autoplay when unmounted or trace resets.
  useEffect(() => () => {
    if (playTimerRef.current) clearInterval(playTimerRef.current)
  }, [])

  const runTrace = useCallback(async () => {
    if (!supported) return
    setStatus('loading')
    setStatusMsg(normalized === 'python'
      ? 'Loading Pyodide runtime (first run downloads ~6 MB — cached after)…'
      : 'Loading JS interpreter (small, cached after first run)…')
    try {
      let result
      if (normalized === 'python') {
        const { ensurePyodide, tracePython } = await import('./runPython.js')
        await ensurePyodide()
        setStatus('tracing')
        setStatusMsg('Executing your code with the line tracer attached…')
        result = await tracePython(effectiveCode, { maxSteps: 5000 })
      } else {
        const { traceJs } = await import('./runJs.js')
        setStatus('tracing')
        setStatusMsg('Stepping through the code node-by-node…')
        result = await traceJs(effectiveCode, { maxSteps: 5000 })
      }
      if (result.error) {
        setStatus('error')
        setStatusMsg(result.error)
        setFrames([])
        setOutput(result.output || '')
        setCapped(false)
        return
      }
      setFrames(result.frames)
      setOutput(result.output || '')
      setCapped(!!result.capped)
      setStep(0)
      setStatus('ready')
      setStatusMsg('')
    } catch (err) {
      setStatus('error')
      setStatusMsg(err?.message || String(err))
      setFrames([])
    }
  }, [effectiveCode, normalized, supported])

  // Playback tick — 1× = 250 ms/step. speed scales inversely.
  useEffect(() => {
    if (!playing) return undefined
    if (frames.length === 0) return undefined
    const interval = Math.max(30, Math.round(250 / speed))
    playTimerRef.current = setInterval(() => {
      setStep(s => {
        if (s >= frames.length - 1) {
          setPlaying(false)
          return frames.length - 1
        }
        return s + 1
      })
    }, interval)
    return () => {
      if (playTimerRef.current) clearInterval(playTimerRef.current)
      playTimerRef.current = null
    }
  }, [playing, speed, frames.length])

  const current = frames[step]
  const previous = step > 0 ? frames[step - 1] : null
  const activeLine = current?.line || 0
  const locals = current?.locals || {}
  const prevLocals = previous?.locals || {}

  const onHoverVar = useCallback((name, x, y) => setHover({ name, x, y }), [])
  const onLeaveVar = useCallback(() => setHover({ name: null, x: 0, y: 0 }), [])

  // Not-supported branch first (C, C++, Java, Rust, pseudo).
  if (!supported) {
    return (
      <p className="py-10 text-center text-body text-ink-2">Only Python and JavaScript can be stepped through. Pick the Python tab.</p>
    )
  }

  // Idle: user hasn't clicked Trace yet.
  if (status === 'idle') {
    return (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-10">
        <div>
          <h3 className="text-h3 font-semibold">Watch it run, line by line</h3>
          <p className="mt-2 text-body text-ink-2">
            Every line that runs is recorded with all its variables. Play it, drag through it, or point at a name in the code to see its value.
          </p>
          <Button variant="primary" className="mt-5 !min-h-[48px]" onClick={runTrace} icon={<CaretRightFilled />}>
            Trace this code
          </Button>
          <p className="mt-3 text-sm text-ink-2">
            {normalized === 'python' ? 'Python is fetched once, which takes 5 to 10 seconds.' : 'Older JavaScript only: no arrow functions, let or async.'}
          </p>
        </div>
        <div>
          <label htmlFor="analyze-demo-call" className="mb-1.5 block text-sm font-medium">Your own call, added at the end (optional)</label>
          <textarea
            id="analyze-demo-call"
            value={demoCall}
            onChange={e => setDemoCall(e.target.value.slice(0, 2048))}
            rows={5}
            spellCheck={false}
            placeholder={normalized === 'python' ? 'print(my_function(1, 2, 3))' : 'console.log(myFn(1, 2, 3));'}
            className="w-full resize-y rounded-xl border border-line-strong bg-ink-1/[0.03] px-3.5 py-2.5 font-mono text-base text-ink-1 placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </div>
      </div>
    )
  }

  // Loading Pyodide / interpreter, or actively tracing.
  if (status === 'loading' || status === 'tracing') {
    return (
      <div className="grid min-h-[240px] place-content-center justify-items-center gap-3 text-center" role="status">
        {!reducedMotion && (
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-accent/25 border-t-accent" />
        )}
        <p className="text-h3 font-semibold">{status === 'loading' ? 'Loading runtime' : 'Tracing execution'}</p>
        <p className="max-w-md text-sm text-ink-2">{statusMsg}</p>
      </div>
    )
  }

  // Error state.
  if (status === 'error') {
    return (
      <div role="alert">
        <p className="tone-rose text-h3 font-semibold">The trace stopped</p>
        <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-2xl bg-[color-mix(in_srgb,var(--rose)_10%,transparent)] px-5 py-4 font-mono text-sm text-ink-1">
          {statusMsg || 'Unknown error'}
        </pre>
        <Button className="mt-4 !min-h-[44px]" onClick={runTrace}>Try again</Button>
      </div>
    )
  }

  // Ready — show the full step-through UI.
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <p className="text-h3 font-semibold">{frames.length} steps recorded</p>
        {capped && (
          <p className="flex items-center gap-2 text-sm text-ink-1"><WarningFilled className="text-accent" /> Stopped at 5000. The code may loop forever.</p>
        )}
        <Button className="ml-auto !min-h-[44px]" onClick={runTrace} icon={<ReloadOutlined />}>Trace again</Button>
      </div>

      {output && (
        <div>
          <p className="mb-1.5 text-sm font-medium">What it printed</p>
          <pre data-lenis-prevent tabIndex={0} className="max-h-28 overflow-auto whitespace-pre-wrap break-words rounded-2xl bg-ink-1/[0.05] px-5 py-3 font-mono text-sm text-ink-1">
            {output}
          </pre>
        </div>
      )}

      {/* Main body: code + variables */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] gap-4">
        <CodePane
          code={effectiveCode}
          activeLine={activeLine}
          locals={locals}
          onHoverVar={onHoverVar}
          onLeaveVar={onLeaveVar}
        />
        <VariablesPanel
          locals={locals}
          prevLocals={prevLocals}
          event={current?.event}
          returnValue={current?.return}
          exception={current?.exception}
          step={step}
        />
      </div>

      {/* Transport */}
      <TransportBar
        playing={playing}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onStepBack={() => { setPlaying(false); setStep(s => Math.max(0, s - 1)) }}
        onStepForward={() => setStep(s => Math.min(frames.length - 1, s + 1))}
        onReset={() => { setPlaying(false); setStep(0) }}
        onScrub={s => { setPlaying(false); setStep(s) }}
        speed={speed}
        onSpeed={setSpeed}
        step={step}
        total={frames.length}
        reducedMotion={reducedMotion}
      />

      {/* Floating hover tooltip */}
      <HoverTooltip
        x={hover.x}
        y={hover.y}
        name={hover.name}
        value={hover.name ? locals[hover.name] : null}
      />
    </div>
  )
}
