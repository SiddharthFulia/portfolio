import { useState } from 'react'
import { Input, Modal, Popover } from 'antd'
import { BulbOutlined, InfoCircleOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { cinemaFixAction, patchCinemaProject, reviewCinemaShot } from '../../api/ai'
import { notice } from '../../lib/notice'
import { Button } from '../ui'
import { Roll } from '../redesign/motion'
import { TOUCH } from '../aiVideo/touch'

// ── ShotPromptRow ────────────────────────────────────────────────
// One row in the planner's shot list. Editable textarea with a
// save-on-blur PATCH to /api/cinema/:projectId, plus a "Check with
// AI" button that asks Groq (default) or Gemini to assess the prompt
// against the shot's duration budget. The review opens in a modal
// with the original prompt vs. AI suggestion side-by-side + an Apply
// button that writes the suggestion back into the textarea + saves.
// ── Continuity-risk legend ────────────────────────────────────────
// Hover (desktop) or tap (phone) the (i) next to a risk badge to
// open this. Three-row antd table with the threshold buckets +
// the six contributing factors. Lives outside ShotPromptRow so it
// can be reused on the render page later without duplicating JSX.
const RISK_LEGEND_CONTENT = (
  <div className="text-[12px] leading-relaxed text-fg-secondary max-w-[320px] sm:max-w-[420px]">
    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-accent mb-2">
      — Continuity risk score
    </p>
    <p className="text-[11px] text-ink-2 mb-3">
      Live-updates as you type. 0–100, higher = more likely to break continuity between shots.
    </p>

    <table className="w-full text-[11px] border-collapse">
      <thead>
        <tr className="border-b border-line">
          <th className="text-left font-mono uppercase tracking-wider text-ink-3 py-1.5 pr-2">Score</th>
          <th className="text-left font-mono uppercase tracking-wider text-ink-3 py-1.5 pr-2">Level</th>
          <th className="text-left font-mono uppercase tracking-wider text-ink-3 py-1.5">What it's saying</th>
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-line align-top">
          <td className="py-1.5 pr-2 font-mono text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]">0–19</td>
          <td className="py-1.5 pr-2"><span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]">safe</span></td>
          <td className="py-1.5 text-ink-2">Continuation-friendly. World locked, action fits budget, model + motion well-matched.</td>
        </tr>
        <tr className="border-b border-line align-top">
          <td className="py-1.5 pr-2 font-mono text-accent">20–44</td>
          <td className="py-1.5 pr-2"><span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 text-accent">medium</span></td>
          <td className="py-1.5 text-ink-2">Some risk — action a bit too wordy, weaker model, or hero missing. Often still renders OK.</td>
        </tr>
        <tr className="align-top">
          <td className="py-1.5 pr-2 font-mono text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]">45–100</td>
          <td className="py-1.5 pr-2"><span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-rose-500/40 bg-rose-500/10 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]">risky</span></td>
          <td className="py-1.5 text-ink-2">Likely to break. Drift words, action too complex, motion too high. Use "Fix with AI".</td>
        </tr>
      </tbody>
    </table>

    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-accent mt-3 mb-1.5">
      — Six factors that bump the score
    </p>
    <ul className="text-[11px] text-ink-2 space-y-0.5 list-disc pl-4">
      <li>Drift words detected (<span className="font-mono">teleport · surreal · whip pan · transforms · …</span>)</li>
      <li>Action too wordy for the duration (&gt; 6 words/sec)</li>
      <li>Weak model for continuity (LTX) or duration over model's max</li>
      <li>Motion strength too high (&gt; 0.65)</li>
      <li>Shot 1 with no hero image (T2V drift)</li>
      <li>Bible &lt; 3 / 6 fields filled</li>
    </ul>
    <p className="text-[10px] text-ink-3 italic mt-2">Hover the badge itself to see the exact warnings for this shot.</p>
  </div>
)

function RiskLegendButton() {
  return (
    <Popover
      content={RISK_LEGEND_CONTENT}
      trigger={['hover', 'click']}
      placement="bottom"
      classNames={{ root: 'risk-legend-popover' }}
      arrow={{ pointAtCenter: true }}
    >
      <button type="button" aria-label="What does the risk score mean?"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-ink-3 hover:text-accent hover:bg-amber-500/10 transition-colors">
        <InfoCircleOutlined className="text-[12px]" />
      </button>
    </Popover>
  )
}

// ── Director modes legend ─────────────────────────────────────────
// Mirrors the RiskLegendButton pattern — (i) icon next to "Director
// modes" header opens a Popover with a tone-colored table explaining
// what each of the three toggles (Continuity / Realism / Overlap)
// actually does + an honesty note that Overlap is still stubbed.
const DIRECTOR_MODES_LEGEND_CONTENT = (
  <div className="text-[12px] leading-relaxed text-fg-secondary max-w-[340px] sm:max-w-[460px]">
    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-accent mb-2">
      — Director modes
    </p>
    <p className="text-[11px] text-ink-2 mb-3">
      Three toggles that change how aggressive the continuity director is. All persist on the project row.
    </p>

    <table className="w-full text-[11px] border-collapse">
      <thead>
        <tr className="border-b border-line">
          <th className="text-left font-mono uppercase tracking-wider text-ink-3 py-1.5 pr-2">Mode</th>
          <th className="text-left font-mono uppercase tracking-wider text-ink-3 py-1.5">What it does</th>
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-line align-top">
          <td className="py-1.5 pr-2">
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]">Continuity</span>
            <p className="text-[9px] text-ink-3 mt-0.5">default ON</p>
          </td>
          <td className="py-1.5 text-ink-2">
            Glues the <span className="text-accent">bible + physical state + camera state + continuation language</span> to the front of every shot. Strips drift words like "teleport / surreal / whip pan", builds a tone-aware <span className="text-accent">negative prompt</span>, and shows the live risk badge per shot. Off = chain falls back to the old bible-only path.
          </td>
        </tr>
        <tr className="border-b border-line align-top">
          <td className="py-1.5 pr-2">
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 text-accent">Realism</span>
            <p className="text-[9px] text-ink-3 mt-0.5">default ON</p>
          </td>
          <td className="py-1.5 text-ink-2">
            Appends a documentary-cinematography line to every prompt: <span className="font-mono">"natural imperfect motion, subtle camera operator sway, real lens behaviour, no plastic AI texture, no over-smoothed AI look"</span>. Helps the model avoid the slick CGI look. Off = no realism line.
          </td>
        </tr>
        <tr className="align-top">
          <td className="py-1.5 pr-2">
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-cyan-500/40 bg-cyan-500/10 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">Overlap</span>
            <p className="text-[9px] text-ink-3 mt-0.5">default OFF</p>
          </td>
          <td className="py-1.5 text-ink-2">
            Render each shot a bit <span className="text-accent">longer than needed</span> (say 6s for a 5s budget), then ffmpeg-trim the wobbly first 0.5s + last 0.5s before stitching. AI models tend to jitter at clip starts + drift at clip ends; the trimmed middle is the cleanest part. Costs ~30% more GPU per shot.<br/>
            <span className="text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] text-[10px] italic">Not built yet, so the switch is off.</span>
          </td>
        </tr>
      </tbody>
    </table>

    <p className="text-[10px] text-ink-3 italic mt-2">Hover any of the three labels in the card for a one-line tooltip.</p>
  </div>
)

export function DirectorModesLegendButton() {
  return (
    <Popover
      content={DIRECTOR_MODES_LEGEND_CONTENT}
      trigger={['hover', 'click']}
      placement="bottom"
      arrow={{ pointAtCenter: true }}
    >
      <button type="button" aria-label="What do these director modes do?"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-ink-3 hover:text-accent hover:bg-amber-500/10 transition-colors">
        <InfoCircleOutlined className="text-[12px]" />
      </button>
    </Popover>
  )
}

export default function ShotRow({
  projectId, shotIndex, durationPerShot, initialPrompt, allPrompts, onShotsChange,
  // Per-shot music toggle — model is render-level now (single model for
  // the whole chain so continuity holds).
  musicOn = false, onToggleMusic,
  // §69 director context — used for local risk scoring + Fix-with-AI.
  bible = {}, directorState = {},
  model = 'wan-2.2', motionStrength = 0.5,
  hasHeroImage = false, continuityMode = true, realismMode = true,
}) {
  const [text, setText] = useState(initialPrompt)
  const [savedText, setSavedText] = useState(initialPrompt)
  const [saving, setSaving] = useState(false)
  // Review modal state — all local so opening shot 2's review doesn't
  // unmount shot 1's editor.
  const [reviewOpen, setReviewOpen] = useState(false)
  const [reviewLoading, setReviewLoading] = useState(false)
  // engineId is a flat picker covering Groq + the three Gemini sizes AI
  // Chat exposes. We translate it to { engine, model } at submit time.
  const [reviewEngineId, setReviewEngineId] = useState('groq')
  const [reviewResult, setReviewResult] = useState(null)
  // §76 — Gemini disabled to save cost. Groq is the only review engine
  // now. The 3 Gemini entries are kept here as commented references in
  // case the user re-enables Gemini via GEMINI_ENABLED=1 on the BE.
  const ENGINE_OPTIONS = [
    { id: 'groq',              engine: 'groq',   model: 'llama-3.3-70b',   label: 'Groq · 70b (fast)' },
    // { id: 'gemini-flash',      engine: 'gemini', model: 'gemini-flash',    label: 'Gemini 2.5 Flash' },
    // { id: 'gemini-flash-lite', engine: 'gemini', model: 'gemini-flash-lite', label: 'Gemini Flash-Lite' },
    // { id: 'gemini-pro',        engine: 'gemini', model: 'gemini-pro',      label: 'Gemini 2.5 Pro' },
  ]
  const selectedEngine = ENGINE_OPTIONS.find(o => o.id === reviewEngineId) || ENGINE_OPTIONS[0]

  // ─── Fix-with-AI modal state (separate from Review) ──────────────
  const [fixOpen, setFixOpen] = useState(false)
  const [fixLoading, setFixLoading] = useState(false)
  const [fixEngineId, setFixEngineId] = useState('groq')
  const [fixResult, setFixResult] = useState(null)

  // ─── Local continuity risk score (cheap, runs on every keystroke) ─
  // Mirrors the BE's calculateContinuityRisk so the user sees the
  // same number without a round-trip. Re-implemented inline because
  // we can't import a BE module from the FE.
  const riskScore = (() => {
    if (!continuityMode) return { score: 0, level: 'safe', warnings: [] }
    const a = (text || '').toLowerCase()
    let score = 0; const warnings = []
    const DRIFT = [
      'different location','new world','suddenly','transforms','changes into','different animal',
      'new character','teleport','surreal','dreamlike','fantasy transformation','whip pan','crash zoom',
      'rapid zoom','camera flies above','moonlight','new place','different scene',
    ]
    const driftHits = DRIFT.filter(d => a.includes(d))
    if (driftHits.length) { score += 25 + (driftHits.length - 1) * 5; warnings.push(`drift: ${driftHits.join(', ')}`) }
    const wc = a.trim().split(/\s+/).filter(Boolean).length
    if (wc / Math.max(1, durationPerShot) > 6) { score += 15; warnings.push(`action may be too complex for ${durationPerShot}s`) }
    if (model === 'ltx-video' || model === 'ltx-distilled') { score += 15; warnings.push('LTX weak for multi-shot continuity') }
    if (motionStrength > 0.65) { score += 20; warnings.push(`motionStrength ${motionStrength} is high`) }
    else if (motionStrength > 0.55) score += 8
    if (shotIndex === 0 && !hasHeroImage) { score += 12; warnings.push('no hero image — shot 1 will T2V') }
    const filled = ['subject','wardrobe','environment','lighting','camera','palette'].filter(k => bible[k]).length
    if (filled < 3) { score += 15; warnings.push(`bible only ${filled}/6 filled`) }
    score = Math.max(0, Math.min(100, Math.round(score)))
    return { score, level: score >= 45 ? 'risky' : score >= 20 ? 'medium' : 'safe', warnings }
  })()
  const riskTone = riskScore.level === 'risky' ? 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] bg-rose-500/10 border-rose-500/40'
                  : riskScore.level === 'medium' ? 'text-accent bg-amber-500/10 border-amber-500/40'
                  : 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] bg-emerald-500/10 border-emerald-500/40'

  // §76 — Gemini disabled (cost). Same comment as ENGINE_OPTIONS.
  const FIX_ENGINE_OPTIONS = [
    { id: 'groq',              engine: 'groq',   model: 'llama-3.3-70b',     label: 'Groq · 70b' },
    // { id: 'gemini-flash',      engine: 'gemini', model: 'gemini-flash',      label: 'Gemini Flash' },
    // { id: 'gemini-flash-lite', engine: 'gemini', model: 'gemini-flash-lite', label: 'Flash-Lite' },
    // { id: 'gemini-pro',        engine: 'gemini', model: 'gemini-pro',        label: 'Gemini Pro' },
  ]
  const selectedFixEngine = FIX_ENGINE_OPTIONS.find(o => o.id === fixEngineId) || FIX_ENGINE_OPTIONS[0]

  // The API replaces the whole list, so hand the edit to the parent too:
  // otherwise saving shot 2 would put back shot 1's old text.
  const withPrompt = (value) => {
    const next = [...allPrompts]
    next[shotIndex] = value
    onShotsChange?.(next)
    return next
  }

  const runFixAction = async () => {
    setFixLoading(true); setFixResult(null)
    const { data, error: err } = await cinemaFixAction(projectId, shotIndex, {
      engine: selectedFixEngine.engine,
      model:  selectedFixEngine.model,
    })
    setFixLoading(false)
    if (err) { notice.error(`Fix failed: ${err}`); return }
    setFixResult(data)
  }
  const applyFix = async () => {
    if (!fixResult?.saferAction) return
    setText(fixResult.saferAction)
    const nextPrompts = withPrompt(fixResult.saferAction)
    const { error: err } = await patchCinemaProject(projectId, { shotPrompts: nextPrompts })
    if (err) { notice.error(`Apply failed: ${err}`); return }
    setSavedText(fixResult.saferAction)
    setFixOpen(false)
    notice.success('Continuity-safe rewrite applied.')
  }

  // Push the edit when the textarea loses focus AND the value differs
  // from what's already on the server. Cuts down PATCH spam while the
  // user is still typing.
  const saveIfChanged = async () => {
    if (text.trim() === savedText.trim()) return
    if (!text.trim()) {
      // the server drops empty shots, which would shift every later one
      setText(savedText)
      notice.warning('A shot needs a prompt, so the last one was kept.')
      return
    }
    setSaving(true)
    const nextPrompts = withPrompt(text.trim())
    const { error: err } = await patchCinemaProject(projectId, { shotPrompts: nextPrompts })
    setSaving(false)
    if (err) {
      notice.error(`Save failed: ${err}`)
      return
    }
    setSavedText(text.trim())
  }

  const runReview = async () => {
    setReviewLoading(true)
    setReviewResult(null)
    const { data, error: err } = await reviewCinemaShot(projectId, shotIndex, {
      currentPrompt: text,
      engine: selectedEngine.engine,
      model:  selectedEngine.model,
    })
    setReviewLoading(false)
    if (err) {
      notice.error(`Review failed: ${err}`)
      return
    }
    setReviewResult(data)
  }

  const applySuggestion = async () => {
    if (!reviewResult?.suggested) return
    setText(reviewResult.suggested)
    // Save immediately so the planner's allPrompts is in sync next
    // time the user opens a review modal.
    const nextPrompts = withPrompt(reviewResult.suggested)
    const { error: err } = await patchCinemaProject(projectId, { shotPrompts: nextPrompts })
    if (err) { notice.error(`Apply failed: ${err}`); return }
    setSavedText(reviewResult.suggested)
    setReviewOpen(false)
    notice.success('Applied AI suggestion')
  }

  const assessmentTone =
    reviewResult?.assessment === 'too_detailed' ? 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'
    : reviewResult?.assessment === 'too_vague'   ? 'text-accent'
    : 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'

  return (
    <li className="luxe-card p-3">
      <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
        <p className="text-[10px] font-mono text-accent font-bold tabular-nums inline-flex items-center gap-2 flex-wrap">
          <span>SHOT {String(shotIndex + 1).padStart(2, '0')} <span className="text-ink-3 font-normal normal-case tracking-normal">· action only</span> <span className="text-ink-3">· {durationPerShot}s budget</span></span>
          {/* Continuity risk badge — live-updates as the user types.
              The (i) next to it opens a Popover with the full
              legend (hover on desktop, tap on phone). */}
          {continuityMode && (
            <span className="inline-flex items-center gap-1">
              <span title={riskScore.warnings.join('\n') || 'continuity looks safe'}
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${riskTone} inline-flex items-center gap-1`}>
                risk <Roll quiet value={riskScore.score} /> · {riskScore.level}
              </span>
              <RiskLegendButton />
            </span>
          )}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          {saving && <span className="text-[10px] font-mono text-ink-3">saving…</span>}
          <button type="button" onClick={() => { setFixOpen(true); setFixResult(null) }}
            disabled={!continuityMode}
            title={continuityMode ? 'Rewrite as a continuation-safe action' : 'Turn Continuity mode on to use Fix with AI'}
            className="text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded border border-cyan-400/40 bg-cyan-500/10 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))] hover:bg-cyan-500/20 disabled:opacity-40 inline-flex items-center gap-1.5">
            <ThunderboltOutlined /> Fix with AI
          </button>
          <button
            type="button"
            onClick={() => { setReviewOpen(true); setReviewResult(null) }}
            className="text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded border border-amber-400/40 bg-amber-500/10 text-accent hover:bg-amber-500/20 inline-flex items-center gap-1.5">
            <BulbOutlined /> Check with AI
          </button>
        </div>
      </div>
      <Input.TextArea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={saveIfChanged}
        autoSize={{ minRows: 2, maxRows: 6 }}
        className="!font-mono !text-[12px]"
      />

      {/* Per-shot music toggle — model + seed + bible all live at the
          render level so continuity holds across the chain. */}
      <div className="mt-2 flex flex-wrap items-center gap-3 pt-2 border-t border-line">
        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
          <span className="text-[10px] font-mono uppercase tracking-wider text-ink-3">Music</span>
          <input
            type="checkbox"
            checked={!!musicOn}
            onChange={(e) => onToggleMusic?.(e.target.checked)}
            className="accent-amber-400"
          />
          <span className={`text-[10px] font-mono ${musicOn ? 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-3'}`}>
            {musicOn ? 'ON · MusicGen' : 'off'}
          </span>
        </label>
      </div>

      <Modal
        className={TOUCH}
        title={`Review · Shot ${shotIndex + 1}`}
        open={reviewOpen}
        onCancel={() => setReviewOpen(false)}
        footer={null}
        centered
        width={620}
      >
        {/* Engine + model picker. Groq is the only review engine right
            now — Gemini was previously offered but is disabled on BE per
            §76 (cost). See ENGINE_OPTIONS above for commented entries. */}
        <div data-mo-tabs className="flex items-center gap-2 mb-3 flex-wrap">
          <span className="text-[10px] font-mono uppercase tracking-wider text-ink-3">Engine</span>
          {ENGINE_OPTIONS.map(opt => (
            <button key={opt.id} type="button"
              onClick={() => setReviewEngineId(opt.id)} aria-pressed={reviewEngineId === opt.id}
              disabled={reviewLoading}
              className={`text-[11px] px-2 py-1 rounded border ${
                reviewEngineId === opt.id
                  ? 'border-amber-400/60 bg-amber-500/15 text-accent'
                  : 'border-line text-ink-2 hover:border-gray-700'
              }`}>
              {opt.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">Current prompt</p>
            <div className="p-2.5 rounded-md border border-line bg-surface-1/40 text-[12px] font-mono leading-relaxed text-ink-1">
              {text || <span className="text-ink-3 italic">empty</span>}
            </div>
          </div>

          {!reviewResult && (
            <Button variant="primary" loading={reviewLoading} disabled={!(text || '').trim()} onClick={runReview}>
              {reviewLoading ? 'Checking…' : `Check this prompt against ${durationPerShot}s budget`}
            </Button>
          )}

          {reviewResult && (
            <>
              <div className="mo-rise">
                <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">
                  Assessment · <span className={assessmentTone}>{reviewResult.assessment.replace('_', ' ')}</span>
                  <span className="text-ink-3 ml-2">({reviewResult.engine})</span>
                </p>
                <p className="text-[12px] text-ink-2 leading-relaxed">{reviewResult.feedback}</p>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">AI suggestion</p>
                <div className="mo-unfold p-2.5 rounded-md border border-amber-400/40 bg-amber-500/8 text-[12px] font-mono leading-relaxed text-accent">
                  {reviewResult.suggested}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={runReview} disabled={reviewLoading}>
                  Re-run
                </Button>
                <Button variant="primary" onClick={applySuggestion}>
                  Apply suggestion
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Fix-with-AI modal — rewrites the action as a continuation-safe
          version that respects bible + director state. Shows risk
          before vs after so the user sees the win. */}
      <Modal
        className={TOUCH}
        title={`Fix · Shot ${shotIndex + 1}`}
        open={fixOpen}
        onCancel={() => setFixOpen(false)}
        footer={null}
        centered
        width={640}
      >
        <div data-mo-tabs className="flex items-center gap-2 mb-3 flex-wrap">
          <span className="text-[10px] font-mono uppercase tracking-wider text-ink-3">Engine</span>
          {FIX_ENGINE_OPTIONS.map(opt => (
            <button key={opt.id} type="button"
              onClick={() => setFixEngineId(opt.id)} aria-pressed={fixEngineId === opt.id} disabled={fixLoading}
              className={`text-[11px] px-2 py-1 rounded border ${
                fixEngineId === opt.id
                  ? 'border-cyan-400/60 bg-cyan-500/15 text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'
                  : 'border-line text-ink-2 hover:border-gray-700'
              }`}>
              {opt.label}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">Current action</p>
            <div className="p-2.5 rounded-md border border-line bg-surface-1/40 text-[12px] font-mono leading-relaxed text-ink-1">
              {text || <span className="text-ink-3 italic">empty</span>}
            </div>
          </div>
          {!fixResult && (
            <Button variant="primary" loading={fixLoading} disabled={!(text || '').trim()} onClick={runFixAction}>
              {fixLoading ? 'Rewriting…' : 'Rewrite as continuation-safe'}
            </Button>
          )}
          {fixResult && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] mb-1">Risk before</p>
                  <p className="text-lg font-bold text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] tabular-nums">
                    <Roll value={fixResult.riskBefore?.score ?? '—'} />
                    <span className="text-[10px] text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] ml-1">{fixResult.riskBefore?.level}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] mb-1">Risk after</p>
                  <p className="text-lg font-bold text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] tabular-nums">
                    <Roll value={fixResult.riskAfter?.score ?? '—'} />
                    <span className="text-[10px] text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] ml-1">{fixResult.riskAfter?.level}</span>
                  </p>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">Why</p>
                <p className="text-[12px] text-ink-2 leading-relaxed">{fixResult.reason}</p>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1">Safer action</p>
                <div className="mo-unfold p-2.5 rounded-md border border-cyan-400/40 bg-cyan-500/10 text-[12px] font-mono leading-relaxed text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]">
                  {fixResult.saferAction}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={runFixAction} disabled={fixLoading}>Re-run</Button>
                <Button variant="primary" onClick={applyFix}>Apply</Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </li>
  )
}
