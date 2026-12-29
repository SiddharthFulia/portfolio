// Help with writing a prompt: say it in plain words and get it back the way the
// model wants it, or start from a sample. The caller keeps the idea and the
// answer, so both are still there when the dialog is opened again.
//
//   <PromptCoach open onClose family="music" tip={{ label, blurb }} samples={[{ title, text, neg }]}
//     placeholder="…" model="…" current={prompt}
//     coach={coach} setCoach={setCoach}           { idea, result, error }
//     onApply={(text, negative) => …} onAppend={…} onApplyNegative={…} />
import { useState } from 'react'
import { Input, Modal } from 'antd'
import { CloseOutlined, CopyOutlined, PlusOutlined } from '@ant-design/icons'
import { promptCoach } from '../../api/ai'
import { notice } from '../../lib/notice'
import { Arrive } from '../redesign/motion'
import { Button } from '../ui'

export const NO_COACH = { idea: '', result: null, error: '' }

const copy = async (text) => {
  try {
    await navigator.clipboard.writeText(text)
    notice.success('Copied')
  } catch {
    notice.error('Your browser blocked the clipboard')
  }
}

const Copy = ({ text, label }) => (
  <Button variant="subtle" className="st-tool" icon={<CopyOutlined />} aria-label={label} onClick={() => copy(text)} />
)

export default function PromptCoach({
  open, onClose, family, model, tip = {}, samples = [], placeholder, current = '',
  coach, setCoach, onApply, onAppend, onApplyNegative,
}) {
  const [busy, setBusy] = useState(false)
  const { idea, result, error } = coach

  const ask = async () => {
    if (idea.trim().length < 3) { setCoach({ ...coach, error: 'Write a few words first.' }); return }
    setBusy(true)
    setCoach({ idea, result: null, error: '' })
    const { data, error: err } = await promptCoach({ idea: idea.trim(), family, model })
    setBusy(false)
    setCoach({ idea, result: err ? null : data, error: err || '' })
  }

  return (
    <Modal open={open} onCancel={onClose} footer={null} closable={false} centered width={720}
      styles={{ container: { padding: 0, borderRadius: 24, overflow: 'hidden' }, body: { padding: 0 }, mask: { backdropFilter: 'blur(6px)' } }}>
      <div className="studio st-dialog" role="document">
        <header className="flex items-start gap-3 p-5 pb-0 sm:p-7 sm:pb-0">
          <div className="min-w-0 flex-1">
            <h2>Help me write</h2>
            {tip.blurb && <p className="st-note mt-1.5">{tip.label}: {tip.blurb}</p>}
          </div>
          <Button variant="subtle" className="st-tool -mr-2 -mt-2" icon={<CloseOutlined />} aria-label="Close" onClick={onClose} />
        </header>

        <div data-lenis-prevent className="max-h-[72dvh] space-y-7 overflow-y-auto p-5 sm:p-7">
          <section className="space-y-3">
            <label className="st-label block" htmlFor="coach-idea">Say it in your own words</label>
            <Input.TextArea id="coach-idea" value={idea} disabled={busy} maxLength={500} showCount
              autoSize={{ minRows: 2, maxRows: 5 }} placeholder={placeholder}
              onChange={(e) => setCoach({ ...coach, idea: e.target.value, error: '' })}
              onPressEnter={(e) => { if (!e.shiftKey) { e.preventDefault(); ask() } }} />
            {error && <p key={error} role="alert" className="mo-nudge text-sm text-rose-brand">{error}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" className="min-h-[44px] !px-5 font-semibold" loading={busy} disabled={!idea.trim()} onClick={ask}>
                {busy ? 'Writing' : 'Write it for me'}
              </Button>
              {(idea || result) && !busy && <Button variant="subtle" className="st-link" onClick={() => setCoach(NO_COACH)}>Start over</Button>}
            </div>
          </section>

          {result && (
            <section className="mo-unfold rounded-2xl bg-accent/10 p-4 sm:p-5">
              <div className="flex items-start gap-2">
                <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-1">{result.prompt}</p>
                <Copy text={result.prompt} label="Copy the prompt" />
              </div>
              {result.negative && onApplyNegative && (
                <div className="mt-4 flex items-start gap-2 border-t border-line pt-4">
                  <p className="min-w-0 flex-1 break-words text-sm leading-relaxed text-ink-2"><b className="font-semibold text-ink-1">Avoid:</b> {result.negative}</p>
                  <Copy text={result.negative} label="Copy what to avoid" />
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="primary" className="min-h-[44px] !px-5 font-semibold" onClick={() => onApply(result.prompt, result.negative)}>
                  {result.negative ? 'Use both' : 'Use it'}
                </Button>
                {result.negative && onApplyNegative && (
                  <Button className="min-h-[44px]" onClick={() => { onApplyNegative(result.negative); notice.success('Added to what to avoid') }}>Only what to avoid</Button>
                )}
              </div>
            </section>
          )}

          {samples.length > 0 && (
            <section>
              <h3 className="st-label mb-1">Or start from one of these</h3>
              <Arrive how="row">
                <ul className="divide-y divide-line">
                  {samples.map((s) => (
                    <li key={s.title} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-5">
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-ink-1">{s.title.replace(/^[^\p{L}\p{N}]+/u, '')}</p>
                        <p className="mt-1 break-words text-sm leading-relaxed text-ink-2">{s.text}</p>
                        {s.neg && <p className="mt-1 break-words text-[13px] leading-relaxed text-ink-3">Avoid: {s.neg}</p>}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Copy text={s.text} label={`Copy ${s.title.replace(/^[^\p{L}\p{N}]+/u, '')}`} />
                        {onAppend && current.trim() && (
                          <Button variant="subtle" className="st-tool" icon={<PlusOutlined />} title="Add to what is there" aria-label="Add to what is there" onClick={() => onAppend(s.text)} />
                        )}
                        <Button className="min-h-[44px] !px-5 font-semibold" onClick={() => onApply(s.text, s.neg)}>Use</Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </Arrive>
            </section>
          )}
        </div>
      </div>
    </Modal>
  )
}
