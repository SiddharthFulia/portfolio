// MultiLangCode — one algorithm, six views, a real Monaco IDE.
//
// Tabs across the top: Pseudocode / C / C++ / Python / Java / Rust. Each loads a Monaco editor (lazy-loaded — the
// ~500KB Monaco chunk only ships to `/algorithms/*` visitors) with:
//   - Editable source code (persisted per-topic-per-language)
//   - 8 hand-picked themes (default VS Code Dark+)
//   - Export to disk with the right extension
//   - Reset to the canonical implementation
//   - Auto-run toggle (debounced 800ms) with in-flight abort
//   - Runnable languages fire the same sandboxed exec API as before
//
// Props:
//   title        — panel title (bold)
//   code         — { pseudo, c, cpp, python, java, rust } — strings, one
//                  language per key. Missing keys just skip that tab.
//   activeLines  — { pseudo?, c?, cpp?, python?, java?, rust? } — 0-indexed
//                  line to highlight per language (only used when the
//                  editor value matches the canonical source — otherwise
//                  the user is editing and highlighting the wrong line
//                  would be misleading).
//   samples      — optional [{ name, description, stdin, expected }]

import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Select, Switch } from 'antd'
import { BugOutlined, CaretRightFilled, CheckOutlined, CloseOutlined, CopyOutlined, DownloadOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import { runCode } from '../../api/codeRun'
import { THEMES, DEFAULT_THEME_ID } from './monacoThemes'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Result } from '../redesign/motion'

// Monaco is heavy (~500KB gzipped) — code-split it out of the main
// bundle. Only algorithms-page visitors download this chunk.
const MonacoEditorPanel = lazy(() => import('./MonacoEditorPanel'))

// Analyze tab (step-through debugger) — Pyodide + js-interpreter are
// both CDN-loaded on first Trace click, so this chunk stays tiny and
// out of the main graph.
const Analyze = lazy(() => import('./Analyze'))

// Languages the Analyze tab supports in-browser today. Python via
// Pyodide, JavaScript via NeilFraser/JS-Interpreter (ES5). C / C++ /
// Java / Rust would need a GDB backend — the tab still opens on those,
// but shows a "coming soon" panel.
const ANALYZE_SUPPORTED = new Set(['python', 'js', 'javascript'])

const TABS = [
  { key: 'pseudo', label: 'Pseudocode', name: 'pseudocode', monacoLang: 'plaintext', ext: 'txt' },
  { key: 'c',      label: 'C',          name: 'c',          monacoLang: 'c',         ext: 'c'   },
  { key: 'cpp',    label: 'C++',        name: 'cpp',        monacoLang: 'cpp',       ext: 'cpp' },
  { key: 'python', label: 'Python',     name: 'python',     monacoLang: 'python',    ext: 'py'  },
  { key: 'java',   label: 'Java',       name: 'java',       monacoLang: 'java',      ext: 'java'},
  { key: 'rust',   label: 'Rust',       name: 'rust',       monacoLang: 'rust',      ext: 'rs'  },
]

// Languages the sandbox will actually compile + run. `pseudo` is
// documentation — the Run button stays disabled + shows a tooltip.
const RUNNABLE = new Set(['c', 'cpp', 'python', 'java', 'rust'])

const LANG_STORE_KEY = 'algo-lang'
const THEME_STORE_KEY = 'algo-monaco-theme'

function readStoredLang() {
  try {
    if (typeof window === 'undefined') return 'pseudo'
    const v = window.sessionStorage?.getItem(LANG_STORE_KEY)
    return TABS.some(t => t.key === v) ? v : 'pseudo'
  } catch { return 'pseudo' }
}

// Default Monaco theme follows the SITE theme unless the user has
// explicitly picked one from the dropdown (persisted pick wins).
function siteDefaultThemeId() {
  try {
    return document.documentElement.getAttribute('data-theme') === 'light'
      ? 'algo-github-light'
      : DEFAULT_THEME_ID
  } catch { return DEFAULT_THEME_ID }
}

function readStoredTheme() {
  try {
    if (typeof window === 'undefined') return DEFAULT_THEME_ID
    const v = window.localStorage?.getItem(THEME_STORE_KEY)
    return THEMES.some(t => t.id === v) ? v : siteDefaultThemeId()
  } catch { return siteDefaultThemeId() }
}

function hasStoredTheme() {
  try { return THEMES.some(t => t.id === window.localStorage?.getItem(THEME_STORE_KEY)) }
  catch { return false }
}

// Best-effort topic slug — the URL for every algorithms page is
// `/algorithms/<slug>` so we can lift it straight off window.location.
// Falls back to `general` for anywhere else the component is used.
function currentTopicSlug() {
  try {
    if (typeof window === 'undefined') return 'general'
    const parts = window.location.pathname.split('/').filter(Boolean)
    const i = parts.indexOf('algorithms')
    if (i >= 0 && parts[i + 1]) return parts[i + 1]
    return parts.join('.') || 'general'
  } catch { return 'general' }
}

// A topic can show several snippets (insert / delete, BFS / DFS), so
// drafts and cached runs are stored per snippet: topic + a short
// fingerprint of the reference code.
function snippetSlot(topic, text) {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0
  return `${topic}.${h.toString(36)}`
}

// ─── localStorage: per-snippet-per-language code drafts ───────────
function codeKey(slot, lang) { return `algo.code.${slot}.${lang}` }
function readSavedCode(slot, lang) {
  try { return window.localStorage?.getItem(codeKey(slot, lang)) ?? null }
  catch { return null }
}
function writeSavedCode(slot, lang, value) {
  try { window.localStorage?.setItem(codeKey(slot, lang), value) }
  catch { /* private mode or quota */ }
}
function clearSavedCode(slot, lang) {
  try { window.localStorage?.removeItem(codeKey(slot, lang)) }
  catch { /* ignore */ }
}

// ─── sessionStorage: cached run results ─────────────────────────
function runCacheKey(slot, lang) { return `algo.run.${slot}.${lang}` }
function readCachedRun(slot, lang) {
  try {
    const raw = window.sessionStorage?.getItem(runCacheKey(slot, lang))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') return parsed
    return null
  } catch { return null }
}
function writeCachedRun(slot, lang, payload) {
  try { window.sessionStorage?.setItem(runCacheKey(slot, lang), JSON.stringify(payload)) }
  catch { /* private mode or quota */ }
}

// The sandbox reports no exit code when anything reached stderr, which
// includes harmless javac notes and rustc warnings.
function ranWithWarnings(p) {
  return p?.exit_code === null && !!p.stdout && !!p.stderr
    && !/\b(error|panicked|exception|traceback|fault|abort|aborted|signal|killed|timed out)\b/i.test(p.stderr)
}

function infoLine(payload) {
  if (!payload) return ''
  const bits = []
  if (payload.language) bits.push(payload.language.toUpperCase())
  if (payload.version) bits.push(`v${payload.version}`)
  if (typeof payload.runtime_ms === 'number') bits.push(`${payload.runtime_ms} ms`)
  if (payload.exit_code === 0) bits.push('exit 0')
  else if (ranWithWarnings(payload)) bits.push('ran with warnings')
  else if (payload.exit_code === null) bits.push('runtime issue')
  else if (typeof payload.exit_code === 'number') bits.push(`exit ${payload.exit_code}`)
  if (payload.cached) bits.push('cached')
  return bits.join(' · ')
}

const RUN_TABS = [
  { key: 'stdout', label: 'Output' },
  { key: 'stderr', label: 'Errors' },
  { key: 'info',   label: 'Details' },
]

function prefersReducedMotion() {
  try {
    return typeof window !== 'undefined'
      && window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch { return false }
}

function isMobileViewport() {
  try {
    return typeof window !== 'undefined'
      && window.matchMedia
      && window.matchMedia('(max-width: 47.9375em)').matches
  } catch { return false }
}

// Trigger a browser download of the given text as a file.
function downloadTextFile(filename, text) {
  try {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 500)
  } catch { /* ignore */ }
}

export default function MultiLangCode({
  title = 'Implementation',
  code = {},
  activeLines = {},
  samples = null,
}) {
  const available = TABS.filter(t => typeof code[t.key] === 'string' && code[t.key].length > 0)
  const fallback = available[0]?.key || 'pseudo'
  const [lang, setLang] = useState(() => {
    const stored = readStoredLang()
    return available.some(t => t.key === stored) ? stored : fallback
  })
  const [theme, setTheme] = useState(() => readStoredTheme())
  const [copied, setCopied] = useState(false)

  const topic = useMemo(() => currentTopicSlug(), [])
  const reducedMotion = useMemo(() => prefersReducedMotion(), [])
  const [mobile, setMobile] = useState(() => isMobileViewport())

  // Canonical (reference implementation) source for the current tab —
  // used as the baseline for Reset and as the initial value when there
  // is no saved draft.
  const canonical = code[lang] || ''
  const slot = useMemo(() => snippetSlot(topic, canonical), [topic, canonical])
  const stdinId = useId()
  const panelId = useId()
  const outId = useId()

  // The editor's current value. Seeded from localStorage first, falling
  // back to canonical.
  const [source, setSource] = useState(() => {
    const saved = readSavedCode(slot, lang)
    return saved != null ? saved : canonical
  })

  // Run state
  const [runResult, setRunResult] = useState(() => readCachedRun(slot, lang))
  const [runPhase, setRunPhase] = useState('idle')     // 'idle' | 'compiling' | 'running' | 'auto'
  const [runElapsed, setRunElapsed] = useState(0)
  const [runTab, setRunTab] = useState('stdout')
  const [stdin, setStdin] = useState('')
  const [showStdin, setShowStdin] = useState(false)
  const [autoRun, setAutoRun] = useState(false)
  const [activeSample, setActiveSample] = useState(null)
  const runTimerRef = useRef(null)
  const abortRef = useRef(null)
  const autoRunDebounceRef = useRef(null)

  // Analyze mode — swaps the Monaco editor + Run panels for the
  // step-through debugger. Stays off by default (opt-in on click).
  const [analyzeOn, setAnalyzeOn] = useState(false)

  // As tall as the original code needs, within limits; typing never moves the page.
  const editorHeight = Math.min(460, Math.max(200, String(canonical).split('\n').length * 20 + 44))

  // ─── viewport tracking (for auto-disabling auto-run on mobile) ──
  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 47.9375em)')
    if (!mq) return
    const on = () => setMobile(mq.matches)
    on()
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])

  // ─── re-hydrate cached run + saved source when the language or the
  // snippet flips (pages swap `code` when the user picks another mode).
  // `slot` and `canonical` are plain strings, so a parent re-render with
  // a fresh `code` object does not clobber the user's edits.
  useEffect(() => {
    setRunResult(readCachedRun(slot, lang))
    setRunPhase('idle')
    setRunElapsed(0)
    setRunTab('stdout')
    setActiveSample(null)
    const saved = readSavedCode(slot, lang)
    setSource(saved != null ? saved : canonical)
    // A run started for the previous snippet must not land in this one.
    return () => { try { abortRef.current?.abort() } catch { /* ignore */ } }
  }, [slot, lang, canonical])

  useEffect(() => {
    if (!available.some(t => t.key === lang)) setLang(fallback)
  }, [available, lang, fallback])

  useEffect(() => {
    try { window.sessionStorage?.setItem(LANG_STORE_KEY, lang) } catch { /* ignore */ }
  }, [lang])

  // Persist only EXPLICIT picks (select onChange) — not the site-theme
  // default — so the editor keeps following light/dark toggles until
  // the user chooses a theme themselves.
  const pickTheme = (id) => {
    setTheme(id)
    try { window.localStorage?.setItem(THEME_STORE_KEY, id) } catch { /* ignore */ }
  }
  useEffect(() => {
    const onThemeFlip = () => { if (!hasStoredTheme()) setTheme(siteDefaultThemeId()) }
    window.addEventListener('themechange', onThemeFlip)
    return () => window.removeEventListener('themechange', onThemeFlip)
  }, [])

  // active-line resolution: only meaningful when the user hasn't diverged
  // from the canonical source (otherwise "line 12" points at a different
  // instruction after edits).
  const activeIdx = useMemo(() => {
    if (source !== canonical) return -1
    if (activeLines && typeof activeLines[lang] === 'number') return activeLines[lang]
    return -1
  }, [source, canonical, activeLines, lang])

  const onCopy = useCallback(async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(source)
      } else {
        const ta = document.createElement('textarea')
        ta.value = source
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.focus(); ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch { /* clipboard blocked */ }
  }, [source])

  const isRunnable = RUNNABLE.has(lang) && source.trim().length > 0

  // Core run function — used by both the Run button and auto-run. The
  // `silent` flag lets auto-run avoid stealing the output-tab focus.
  const doRun = useCallback(async ({ silent = false } = {}) => {
    if (!isRunnable) return
    // Cancel any in-flight run first (auto-run rapid-fire case).
    if (abortRef.current) {
      try { abortRef.current.abort() } catch { /* ignore */ }
    }
    const ctrl = new AbortController()
    abortRef.current = ctrl

    setRunPhase(silent ? 'auto' : 'compiling')
    setRunElapsed(0)
    if (!silent) setRunTab('stdout')
    const started = Date.now()

    if (runTimerRef.current) clearInterval(runTimerRef.current)
    runTimerRef.current = setInterval(() => {
      const ms = Date.now() - started
      setRunElapsed(ms)
      if (!silent) {
        setRunPhase(prev => (prev === 'compiling' && ms > 800 ? 'running' : prev))
      }
    }, 100)

    try {
      const { data, error } = await runCode({ language: lang, code: source, stdin, signal: ctrl.signal })
      if (ctrl.signal.aborted) return
      const payload = data || {
        stdout: '',
        stderr: error || 'Run failed.',
        exit_code: null,
        compile_output: '',
        runtime_ms: Date.now() - started,
        cached: false,
        language: lang,
      }
      setRunResult(payload)
      writeCachedRun(slot, lang, payload)
      if (!silent) {
        if ((payload.exit_code === 0 && payload.stdout) || ranWithWarnings(payload)) setRunTab('stdout')
        else if (payload.stderr || payload.compile_output) setRunTab('stderr')
        else setRunTab('info')
      }
    } finally {
      // Skip the clean-up when a newer run has taken over.
      if (abortRef.current === ctrl) {
        abortRef.current = null
        if (runTimerRef.current) { clearInterval(runTimerRef.current); runTimerRef.current = null }
        setRunPhase('idle')
      }
    }
  }, [isRunnable, lang, source, stdin, slot])

  const onRun = useCallback(() => {
    if (runPhase !== 'idle') return
    doRun({ silent: false })
  }, [doRun, runPhase])

  // ─── save every edit straight away, so nothing is lost when the user
  // switches language or leaves the page right after typing ─────────
  const onEdit = useCallback((next) => {
    setSource(next)
    // Only persist a draft when it diverges from the canonical value.
    if (next === canonical) clearSavedCode(slot, lang)
    else writeSavedCode(slot, lang, next)
  }, [canonical, slot, lang])

  // ─── auto-run: debounce 800ms after keystrokes, abort in-flight ─
  useEffect(() => {
    if (!autoRun || !isRunnable || mobile) return
    if (autoRunDebounceRef.current) clearTimeout(autoRunDebounceRef.current)
    autoRunDebounceRef.current = setTimeout(() => {
      doRun({ silent: true })
    }, 800)
    return () => {
      if (autoRunDebounceRef.current) clearTimeout(autoRunDebounceRef.current)
    }
  // Intentionally reacts to source / stdin / autoRun / lang. Rebuilding
  // the timer on every render is exactly the debounce behaviour we want.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, stdin, autoRun, isRunnable, mobile, lang])

  // Auto-disable auto-run when the viewport goes mobile.
  useEffect(() => {
    if (mobile && autoRun) setAutoRun(false)
  }, [mobile, autoRun])

  // Stop timers + abort in-flight on unmount.
  useEffect(() => () => {
    if (runTimerRef.current) clearInterval(runTimerRef.current)
    if (autoRunDebounceRef.current) clearTimeout(autoRunDebounceRef.current)
    if (abortRef.current) { try { abortRef.current.abort() } catch { /* ignore */ } }
  }, [])

  // ─── Export: download current source with the right extension ──
  const onExport = useCallback(() => {
    const t = TABS.find(x => x.key === lang)
    const ext = t?.ext || 'txt'
    const filename = `${topic || 'algorithm'}.${ext}`
    downloadTextFile(filename, source)
  }, [lang, topic, source])

  // ─── Reset: revert to canonical + clear the localStorage draft ──
  const onReset = useCallback(() => {
    clearSavedCode(slot, lang)
    setSource(canonical)
  }, [slot, lang, canonical])

  // The debugger knows Python and JavaScript. From any other language it opens
  // with the Python version of the same code.
  const canTrace = ANALYZE_SUPPORTED.has(lang) || available.some(t => t.key === 'python')
  const toggleTrace = () => {
    if (!analyzeOn && !ANALYZE_SUPPORTED.has(lang)) setLang('python')
    setAnalyzeOn(v => !v)
  }

  const plain = title.replace(/^Implementation( — )?/, '').replace(/ — /g, ', ')
  const name = plain && plain[0].toUpperCase() + plain.slice(1)
  const currentTab = TABS.find(t => t.key === lang)
  const monacoLang = currentTab?.monacoLang || 'plaintext'
  const running = runPhase !== 'idle'
  const isDirty = source !== canonical
  const exitOk = runResult?.exit_code === 0 || ranWithWarnings(runResult)
  const sample = Array.isArray(samples) ? samples.find(s => s.name === activeSample) : null
  const verdict = sample?.expected && runResult
    ? (runResult.stdout || '').trim() === String(sample.expected).trim() ? 'match' : 'differs'
    : null
  const pickSample = (name) => {
    const s = samples.find(x => x.name === name)
    setActiveSample(s ? s.name : null)
    if (s?.stdin) { setStdin(s.stdin); setShowStdin(true) }
    else if (sample?.stdin) { setStdin(''); setShowStdin(false) }
  }

  const outputBody = useMemo(() => {
    if (!runResult) return ''
    if (runTab === 'stdout') return runResult.stdout || ''
    if (runTab === 'stderr') {
      return runResult.compile_output || runResult.stderr || ''
    }
    if (runTab === 'info') {
      const lines = [infoLine(runResult)]
      if (runResult.limits) {
        lines.push(
          `Runtime cap: ${(runResult.limits.run_timeout_ms || 0) / 1000}s`,
          `Compile cap: ${(runResult.limits.compile_timeout_ms || 0) / 1000}s`,
          `Memory cap: ${Math.round((runResult.limits.memory_bytes || 0) / 1024 / 1024)} MB`,
          `Source cap: ${Math.round((runResult.limits.source_bytes || 0) / 1024)} KB`,
        )
      }
      return lines.filter(Boolean).join('\n')
    }
    return ''
  }, [runResult, runTab])


  return (
    <section aria-label={title}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <h2 className="text-h2 font-semibold">{name ? `${name} in ` : 'The '}<span className="serif-accent text-grad">code</span></h2>
        <CategoryRail
          label="Language" kind="tabs" panelId={panelId} marks={false} small
          options={available.map(t => ({ key: t.key, label: t.label }))}
          value={lang}
          onChange={(key) => { setLang(key); if (analyzeOn) setAnalyzeOn(false) }}
        />
      </div>

      <div id={panelId} role="tabpanel" className="mt-5 overflow-hidden rounded-3xl bg-surface-1 shadow-[inset_0_0_0_1px_var(--line)]">
        <div className="flex flex-wrap items-center gap-2 p-3">
          {canTrace && (
            <Button className="!min-h-[44px] max-sm:flex-1" variant={analyzeOn ? 'tonal' : 'secondary'} icon={<BugOutlined />} onClick={toggleTrace} aria-pressed={analyzeOn} title="Run the code line by line and watch every variable">
              {analyzeOn ? 'Back to the editor' : 'Step through'}
            </Button>
          )}
          <Select
            className="ml-auto h-[44px] min-w-[150px] max-sm:order-last max-sm:w-full" popupMatchSelectWidth={false}
            value={theme} onChange={pickTheme} aria-label="Editor colours"
            options={THEMES.map(t => ({ value: t.id, label: t.label }))}
          />
          <Button className="!min-h-[44px] max-sm:flex-1" onClick={onCopy} data-success={copied ? 'true' : undefined} icon={copied ? <CheckOutlined className="mo-pop" /> : <CopyOutlined />} aria-label="Copy code">
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button className="!min-h-[44px] !min-w-[44px] !px-0" onClick={onExport} disabled={!source.trim()} icon={<DownloadOutlined />} title={`Save as .${currentTab?.ext || 'txt'}`} aria-label="Export code as file" />
        </div>

        {analyzeOn ? (
          <div className="border-t border-line p-4 sm:p-6">
            <Suspense fallback={<p className="grid h-[240px] place-items-center text-sm text-ink-2">Getting the debugger</p>}>
              <Analyze code={source} lang={lang} topicSlug={topic} />
            </Suspense>
          </div>
        ) : (
          <div data-theme={theme === 'algo-github-light' ? 'light' : 'dark'} className="bg-bg" style={{ minHeight: editorHeight }}>
            <Suspense fallback={<p className="grid place-items-center text-sm text-ink-2" style={{ height: editorHeight }}>Loading the editor</p>}>
              <MonacoEditorPanel
                value={source}
                language={monacoLang}
                theme={theme}
                onChange={onEdit}
                activeLine={activeIdx}
                height={editorHeight}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          </div>
        )}

        {!analyzeOn && (
          <div className="space-y-4 p-4 sm:p-6">
            {/* None of the reference programs read stdin, so a case is explained;
                stdin is only filled when the case has some. */}
            {Array.isArray(samples) && samples.length > 0 && (
              <div>
                <CategoryRail
                  label="Cases to try" marks={false} small
                  options={[{ key: '', label: 'As written' }, ...samples.map(s => ({ key: s.name, label: s.name }))]}
                  value={activeSample ?? ''} onChange={pickSample}
                />
                {sample && (
                  <p className="mt-3 text-sm text-ink-2">
                    {sample.description ? `${sample.description}. ` : ''}
                    {!sample.stdin && 'Change the input in the code, then run it.'}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
              <Button
                variant="primary" className="!min-h-[48px] min-w-[140px] max-sm:w-full" icon={<CaretRightFilled />}
                onClick={onRun} loading={running && runPhase !== 'auto'} disabled={!isRunnable || running}
                title={lang === 'pseudo' ? 'Pick a language to run the code' : undefined}
              >
                {runPhase === 'compiling' ? `Compiling ${(runElapsed / 1000).toFixed(1)} s` : runPhase === 'running' ? `Running ${(runElapsed / 1000).toFixed(1)} s` : 'Run'}
              </Button>
              <Button variant="ghost" className="!min-h-[48px] max-sm:flex-1" onClick={() => setShowStdin(v => !v)} aria-expanded={showStdin} aria-controls={stdinId}>
                {showStdin ? 'Remove input' : 'Add input'}
              </Button>
              <Button variant="ghost" className="!min-h-[48px] max-sm:flex-1" onClick={onReset} disabled={!isDirty} aria-label="Reset to reference implementation" title="Back to the original code">
                Undo my edits
              </Button>
              {!mobile && (
                <label className="ml-auto flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-ink-1">
                  Run while I type
                  <Switch checked={autoRun} onChange={setAutoRun} disabled={!RUNNABLE.has(lang)} aria-label="Auto-run on change" />
                </label>
              )}
            </div>

            {showStdin && (
              <div className="mo-unfold">
                <label htmlFor={stdinId} className="mb-1.5 block text-sm font-medium">Input for the program, one line each</label>
                <textarea
                  id={stdinId}
                  value={stdin}
                  onChange={e => setStdin(e.target.value.slice(0, 4096))}
                  rows={3}
                  spellCheck={false}
                  className="w-full resize-y rounded-xl border border-line-strong bg-ink-1/[0.03] px-3.5 py-2.5 font-mono text-base text-ink-1 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
              </div>
            )}

            <p className="text-sm text-ink-2" role="status">
              {lang === 'pseudo' ? 'Pseudocode is for reading. Pick a language to run it.'
                : isDirty ? 'Your edits stay in this browser.'
                : 'Runs in a sandbox: 5 seconds, 256 MB, ten runs a minute.'}
            </p>
          </div>
        )}

        {!analyzeOn && runResult && (
          <Result on={runResult} how="open" quiet={runPhase === 'idle' && !runElapsed}>
            <div className="border-t border-line p-4 sm:p-6">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <p className={`flex items-center gap-2 text-h3 font-semibold ${exitOk ? 'tone-game' : 'tone-rose'}`}>
                  {exitOk ? <CheckOutlined /> : <CloseOutlined />}
                  {verdict === 'match' ? 'As expected' : verdict === 'differs' ? 'Not what the case expects' : exitOk ? 'It ran' : 'It stopped'}
                </p>
                <CategoryRail label="Output" kind="tabs" panelId={outId} marks={false} small options={RUN_TABS} value={runTab} onChange={setRunTab} />
                <span className="ml-auto text-sm text-ink-2">{infoLine(runResult)}</span>
              </div>
              <pre id={outId} role="tabpanel" tabIndex={0} data-lenis-prevent className="mt-4 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-2xl bg-ink-1/[0.05] px-5 py-4 font-mono text-sm leading-6 text-ink-1">
                {outputBody || <span className="text-ink-2">Nothing here.</span>}
              </pre>
            </div>
          </Result>
        )}
      </div>
    </section>
  )
}
