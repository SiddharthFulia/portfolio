import { useState } from 'react'
import { Input, Modal, Popover, Switch } from 'antd'
import { ArrowRightOutlined, BulbOutlined, InfoCircleOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { cinemaFixAction, patchCinemaProject, reviewCinemaShot } from '../../api/ai'
import { notice } from '../../lib/notice'
import { Button } from '../ui'
import { Roll } from '../redesign/motion'
import '../../styles/video-studio.css'

// One shot of the storyboard. The text is saved on blur (PATCH
// /api/cinema/:projectId). "Check with AI" asks whether it fits the shot's
// seconds, "Fix with AI" rewrites it to follow on from the shot before.

// Groq reviews; the server also knows gemini-flash, gemini-flash-lite and
// gemini-pro when GEMINI_ENABLED=1 (off to save cost, §76).
const REVIEWER = { engine: 'groq', model: 'llama-3.3-70b' }

const RISK_NAME = { safe: 'Follows on well', medium: 'Might drift', risky: 'Likely to break' }
const RISK_HUE = { safe: '#34d399', medium: 'rgb(var(--accent-c))', risky: 'var(--rose)' }
const VERDICT = { too_detailed: 'Too much for one shot', too_vague: 'Too vague', good: 'Fits well', ok: 'Fits well' }

const RISK_LEGEND = [
  'Words that change the scene, such as "suddenly" or "teleport"',
  'More than six words per second of film',
  'LTX as the model, which holds a scene badly',
  'Motion above 0.55',
  'No picture for the first shot to start from',
  'Fewer than three of the six world facts',
]

function RiskLegendButton({ score }) {
  return (
    <Popover
      trigger={['hover', 'click']}
      placement="bottomRight"
      content={(
        <div className="max-w-[300px] p-1 text-[15px] leading-relaxed text-ink-1">
          <p className="font-semibold">Risk {score} of 100</p>
          <p className="mt-1">How likely this shot is to look like another film. It goes up with:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">{RISK_LEGEND.map((line) => <li key={line}>{line}</li>)}</ul>
        </div>
      )}
    >
      <button type="button" aria-label="What does the risk mean?"
        className="-my-2 grid h-11 w-11 place-items-center rounded-full text-base text-ink-2 transition-colors hover:text-ink-1">
        <InfoCircleOutlined />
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
  const [reviewResult, setReviewResult] = useState(null)
  // ─── Fix-with-AI modal state (separate from Review) ──────────────
  const [fixOpen, setFixOpen] = useState(false)
  const [fixLoading, setFixLoading] = useState(false)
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
    if (driftHits.length) { score += 25 + (driftHits.length - 1) * 5; warnings.push(`Changes the scene: ${driftHits.join(', ')}`) }
    const wc = a.trim().split(/\s+/).filter(Boolean).length
    if (wc / Math.max(1, durationPerShot) > 6) { score += 15; warnings.push(`A lot to happen in ${durationPerShot} seconds`) }
    if (model === 'ltx-video' || model === 'ltx-distilled') { score += 15; warnings.push('LTX holds a scene badly') }
    if (motionStrength > 0.65) { score += 20; warnings.push(`Motion of ${motionStrength} is high`) }
    else if (motionStrength > 0.55) score += 8
    if (shotIndex === 0 && !hasHeroImage) { score += 12; warnings.push('No first picture') }
    const filled = ['subject','wardrobe','environment','lighting','camera','palette'].filter(k => bible[k]).length
    if (filled < 3) { score += 15; warnings.push(`Only ${filled} of 6 world facts are set`) }
    score = Math.max(0, Math.min(100, Math.round(score)))
    return { score, level: score >= 45 ? 'risky' : score >= 20 ? 'medium' : 'safe', warnings }
  })()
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
      ...REVIEWER,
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
    notice.success('Rewrite saved')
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
      ...REVIEWER,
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
    notice.success('Suggestion saved')
  }

  const from = shotIndex * durationPerShot

  return (
    <li className="shot vs-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="shot-no text-ink-1">{shotIndex + 1}</span>
        <span className="text-sm tabular-nums text-ink-2">{from} to {from + durationPerShot} s</span>
        {continuityMode && (
          <span className="shot-risk ml-auto text-ink-1">
            <i aria-hidden style={{ '--score': riskScore.score, '--risk': RISK_HUE[riskScore.level] }} />
            {RISK_NAME[riskScore.level]}
            <span className="sr-only">, risk {riskScore.score} of 100</span>
            <RiskLegendButton score={riskScore.score} />
          </span>
        )}
      </div>

      <Input.TextArea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={saveIfChanged}
        aria-label={`Prompt of shot ${shotIndex + 1}`}
        autoSize={{ minRows: 2, maxRows: 6 }}
        className="!mt-4 !text-base !leading-relaxed"
      />
      {riskScore.level !== 'safe' && riskScore.warnings.length > 0 && (
        <p className="mt-2 text-sm leading-snug text-ink-2">{riskScore.warnings.join('. ')}.</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
        <label className="mr-auto inline-flex min-h-[44px] max-sm:w-full cursor-pointer items-center gap-3 text-[15px] font-medium text-ink-1">
          <Switch size="small" checked={!!musicOn} onChange={(v) => onToggleMusic?.(v)} aria-label={`Music on shot ${shotIndex + 1}`} />
          Music
          {saving && <span role="status" className="text-sm font-normal text-ink-2">Saving</span>}
        </label>
        <Button size="large" variant="subtle" className="max-sm:flex-1" icon={<BulbOutlined />} onClick={() => { setReviewOpen(true); setReviewResult(null) }}>Check with AI</Button>
        <Button size="large" variant="subtle" className="max-sm:flex-1" icon={<ThunderboltOutlined />} disabled={!continuityMode}
          title={continuityMode ? 'Rewrites the shot so it follows on from the one before' : 'Needs Continuity to be on'}
          onClick={() => { setFixOpen(true); setFixResult(null) }}>Fix with AI</Button>
      </div>

      <Modal
        title={`Check shot ${shotIndex + 1}`}
        open={reviewOpen}
        onCancel={() => setReviewOpen(false)}
        footer={null}
        centered
        width={640}
      >
        <div className="space-y-5 pt-2">
          <Said title="Your prompt">{text || 'Empty'}</Said>
          {!reviewResult && (
            <Button size="large" variant="primary" loading={reviewLoading} disabled={!(text || '').trim()} onClick={runReview}>
              {reviewLoading ? 'Checking' : `Does this fit ${durationPerShot} seconds?`}
            </Button>
          )}
          {reviewResult && (
            <>
              <div className="mo-rise">
                <p className="text-xl font-semibold text-ink-1">{VERDICT[reviewResult.assessment] || String(reviewResult.assessment || '').replace(/_/g, ' ')}</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-1">{reviewResult.feedback}</p>
              </div>
              <Said title="Suggestion" strong>{reviewResult.suggested}</Said>
              <div className="flex justify-end gap-2">
                <Button size="large" onClick={runReview} loading={reviewLoading}>Check again</Button>
                <Button size="large" variant="primary" onClick={applySuggestion}>Use the suggestion</Button>
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Fix with AI: a rewrite that respects the shared facts, with the risk before and after. */}
      <Modal
        title={`Fix shot ${shotIndex + 1}`}
        open={fixOpen}
        onCancel={() => setFixOpen(false)}
        footer={null}
        centered
        width={640}
      >
        <div className="space-y-5 pt-2">
          <Said title="Your prompt">{text || 'Empty'}</Said>
          {!fixResult && (
            <Button size="large" variant="primary" loading={fixLoading} disabled={!(text || '').trim()} onClick={runFixAction}>
              {fixLoading ? 'Rewriting' : 'Rewrite to follow on'}
            </Button>
          )}
          {fixResult && (
            <>
              <div className="flex items-baseline gap-4 text-ink-1">
                <span className="text-[15px] text-ink-2">Risk</span>
                <span className="text-3xl font-semibold tabular-nums"><Roll value={fixResult.riskBefore?.score ?? '?'} /></span>
                <ArrowRightOutlined aria-label="to" className="text-ink-2" />
                <span className="text-3xl font-semibold tabular-nums text-accent"><Roll value={fixResult.riskAfter?.score ?? '?'} /></span>
              </div>
              {fixResult.reason && <p className="text-[15px] leading-relaxed text-ink-1">{fixResult.reason}</p>}
              <Said title="Rewrite" strong>{fixResult.saferAction}</Said>
              <div className="flex justify-end gap-2">
                <Button size="large" onClick={runFixAction} loading={fixLoading}>Try again</Button>
                <Button size="large" variant="primary" onClick={applyFix}>Use the rewrite</Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </li>
  )
}

function Said({ title, strong, children }) {
  return (
    <div>
      <p className="mb-2 text-sm text-ink-2">{title}</p>
      <p className={`rounded-2xl p-4 text-[15px] leading-relaxed text-ink-1 ${strong ? 'mo-unfold bg-accent/10' : 'bg-ink-1/[0.05]'}`}>{children}</p>
    </div>
  )
}
