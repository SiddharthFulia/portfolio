// Work on a photo, or make a picture from words: the stage on one side, what to
// do with it on the other. Both tabs of the image tool are this component; the
// page above keeps the state.
import { useEffect, useRef, useState } from 'react'
import { Input, Select } from 'antd'
import { BulbOutlined } from '@ant-design/icons'
import {
  CHECKPOINTS, GOALS, MADE, PRESETS, SHAPES, ATELIER_WORKFLOWS, FAMILY_TIPS,
  checkpointMeta, groupedTemplates, resolvePromptFamily,
} from '../../data/imageStudio'
import CategoryRail from '../redesign/ui/CategoryRail'
import { play, send, still } from '../redesign/motion'
import { Choices, More } from '../studio/Studio'
import { Button, Slider } from '../ui'
import ImageStage, { Made, PickPhoto } from './ImageStage'

const AVOID = {
  pony: 'score_4, score_3, score_2, score_1, worst quality, low quality, blurry, deformed, bad anatomy, watermark, text',
  'sdxl-hyper': 'blurry, deformed, watermark',
  sdxl: 'low quality, blurry, distorted, plastic skin, oversmoothed, watermark, text, deformed hands',
}

// How far "Your own mix" may go from the photo.
const TOUCH = [
  { key: '0.25', label: 'Subtle' }, { key: '0.5', label: 'Balanced' }, { key: '0.75', label: 'Heavy' }, { key: '1', label: 'Wild' },
]

function Dial({ label, value, show = value, ...slider }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="st-label">{label}</span>
        <span className="text-sm tabular-nums text-ink-2">{show}</span>
      </div>
      <Slider {...slider} value={value} tooltip={{ open: false }} ariaLabelForHandle={label} />
    </div>
  )
}

export default function ImageWorkspace({
  make = false, engine, workflow: wf, setWorkflow, preset, setPreset, showPreset,
  source, setSource, onFile, clear, job, working, error, enhance, back, download, openLog, openCoach,
  tunings, setTunings, prompt, setPrompt, negative, setNegative, checkpoint, setCheckpoint,
}) {
  const box = useRef(null)
  const stage = useRef(null)
  const [ask, setAsk] = useState(false)
  const cloud = !make && engine === 'cloud'
  const goal = make ? null : GOALS.find((g) => g.key === wf.family) || GOALS[0]
  const [started, setStarted] = useState(MADE[0])

  const family = resolvePromptFamily(wf, checkpoint)
  const tune = (patch) => setTunings((t) => ({ ...t, ...patch }))
  const has = (key) => wf.defaults?.[key] != null
  const avoids = wf.needsPrompt && wf.family !== 'edit'
  const asks = !cloud && wf.needsPrompt
  const takesCheckpoint = ['img2img', 't2i', 'edit'].includes(wf.family)
  const mix = wf.id.startsWith('custom')
  const meta = checkpointMeta(checkpoint)
  const fits = CHECKPOINTS.filter((c) => (wf.family === 'edit' ? c.family === 'flux' : c.family !== 'flux'))
  const usual = checkpointMeta(wf.checkpoint)?.label || wf.checkpoint
  const shape = `${tunings.width}x${tunings.height}`

  // Flux edits take no list of things to avoid; one that is left over is dropped.
  useEffect(() => { if (wf.family === 'edit' && negative) setNegative('') }, [wf.family]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (prompt.trim()) setAsk(false) }, [prompt])

  const go = () => {
    if (asks && !prompt.trim()) {
      setAsk(true)
      box.current?.querySelector('textarea')?.focus()
      play(box.current, [{ translate: '0' }, { translate: '-6px' }, { translate: '5px' }, { translate: '-3px' }, { translate: '0' }], { duration: 320, id: 'nudge' })
      return
    }
    enhance()
    show()
  }
  // On a phone the button is far below the picture it changes.
  const show = () => {
    const { top } = stage.current.getBoundingClientRect()
    if (top < 60) window.scrollBy({ top: top - 100, behavior: still() ? 'instant' : 'smooth' })
  }
  const add = (text) => setPrompt(prompt.trim() ? `${prompt.trim()}, ${text}` : text)

  const startFrom = (m, from) => {
    setStarted(m)
    back()
    setPrompt(m.text)
    tune({ width: m.w, height: m.h })
    send(from, box.current)
  }

  const action = make ? 'Make the picture' : cloud ? 'Enhance photo' : goal.button
  const waits = !make && !source
  const button = (
    <Button variant={waits ? 'secondary' : 'primary'} className="st-go" disabled={working} onClick={waits ? undefined : go}>
      {working ? 'Working on it' : action}{!working && !cloud && <span className="st-time ml-2">about {wf.eta}</span>}
    </Button>
  )

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] lg:gap-12">
      <div ref={stage} className="min-w-0 lg:sticky lg:top-24">
        <ImageStage
          make={make} frame={tunings.width / tunings.height}
          sample={make ? { src: `/cards/image/${started.id}.webp`, alt: started.name, by: started.by } : cloud ? undefined : goal.sample}
          source={source} setSource={setSource} onFile={onFile} clear={clear}
          job={job} working={working} error={error} onRetry={enhance} back={back} download={download} openLog={openLog} />
        {make && <Made items={MADE} value={prompt === started.text ? started.id : null} onPick={startFrom} />}
      </div>

      <div className="min-w-0 space-y-6">
        {!make && !cloud && (
          <CategoryRail label="What to do with the photo" options={GOALS} value={goal.key}
            onChange={(key) => setWorkflow(ATELIER_WORKFLOWS.find((w) => w.family === key).id)} />
        )}

        {cloud ? (
          <>
            <Choices label="Look" value={preset.id} onChange={setPreset}
              options={PRESETS.map((p) => ({ value: p.id, label: p.name, text: p.short }))} />
            <Button variant="subtle" className="st-link -ml-2" onClick={() => showPreset(preset.id)}>Read the whole prompt</Button>
          </>
        ) : (
            <div key={wf.family} className="mo-rise space-y-6">
              {asks && (
                <div ref={box}>
                  <label className="st-label" htmlFor="image-prompt">{make ? 'Describe the picture' : goal.ask}</label>
                  <Input.TextArea id="image-prompt" className="mt-2.5" value={prompt} onChange={(e) => setPrompt(e.target.value)}
                    autoSize={{ minRows: make ? 4 : 3, maxRows: 9 }} maxLength={2000} showCount
                    aria-invalid={ask || undefined} aria-describedby="image-prompt-note"
                    placeholder={{ t2i: 'A wolf in a misty forest, golden hour, 35mm film', edit: 'Make the shirt red, keep everything else the same' }[wf.family] || 'Sharpen the face, natural skin and light'} />
                  <p id="image-prompt-note" className={`mt-2 text-[13px] leading-relaxed ${ask ? 'text-rose-brand' : 'text-ink-2'}`}>
                    {ask ? 'Write a few words first.' : FAMILY_TIPS[family]?.blurb}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Select className="min-w-[150px] flex-1" placeholder="Templates" value={null} aria-label="Start from a template"
                      options={groupedTemplates(make ? ['New picture', 'Look and light'] : goal.templates)} showSearch
                      popupMatchSelectWidth={false} optionFilterProp="label"
                      filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                      onChange={(_, option) => option && add(option._text)} />
                    <Button className="min-h-[44px]" icon={<BulbOutlined />} onClick={openCoach}>Help me write</Button>
                    {prompt && <Button variant="subtle" className="st-link" onClick={() => setPrompt('')}>Clear</Button>}
                  </div>
                </div>
              )}

              {wf.family === 't2i' && (
                <CategoryRail small label="Shape of the picture" value={shape} onChange={(key) => { const s = SHAPES.find((x) => x.key === key); tune({ width: s.w, height: s.h }) }} options={SHAPES} />
              )}

              <Choices label="Model" value={wf.id} onChange={setWorkflow}
                options={ATELIER_WORKFLOWS.filter((w) => w.family === wf.family).map((w) => ({ value: w.id, label: w.name, side: w.label, text: w.say }))} />

              {mix && takesCheckpoint && <Checkpoint value={checkpoint} onChange={setCheckpoint} options={fits} usual={usual} meta={meta} />}

              {has('denoise') && (
                <div>
                  <Dial label="How much may change" min={0} max={1} step={0.05} value={tunings.denoise} show={`${Math.round(tunings.denoise * 100)}%`} onChange={(v) => tune({ denoise: v })} />
                  {wf.id === 'custom-sdxl' && (
                    <CategoryRail small label="How much may change" className="mt-2" options={TOUCH}
                      value={TOUCH.find((t) => Math.abs(tunings.denoise - t.key) < 0.02)?.key} onChange={(key) => tune({ denoise: +key })} />
                  )}
                </div>
              )}

              {(has('steps') || has('cfg') || avoids) && (
                <More label="Fine tuning" note={[has('steps') && `${tunings.steps} steps`, has('cfg') && `guidance ${tunings.cfg}`].filter(Boolean).join(', ')}>
                  {has('steps') && <Dial label="Steps" min={1} max={50} step={1} value={tunings.steps} onChange={(v) => tune({ steps: v })} />}
                  {has('cfg') && <Dial label="Guidance" min={1} max={wf.defaults.cfg > 15 ? 40 : 15} step={0.5} value={tunings.cfg} onChange={(v) => tune({ cfg: v })} />}
                  {wf.family === 't2i' && (
                    <div className="grid grid-cols-2 gap-6">
                      <Dial label="Width" min={512} max={1536} step={64} value={tunings.width} onChange={(v) => tune({ width: v })} />
                      <Dial label="Height" min={512} max={1536} step={64} value={tunings.height} onChange={(v) => tune({ height: v })} />
                    </div>
                  )}
                  {avoids && (
                    <div>
                      <label className="st-label" htmlFor="image-avoid">What to avoid</label>
                      <Input.TextArea id="image-avoid" className="mt-2.5" value={negative} onChange={(e) => setNegative(e.target.value)} maxLength={1000} showCount
                        autoSize={{ minRows: 2, maxRows: 5 }} placeholder="Blurry, watermark, deformed hands" />
                      <div className="mt-1 flex gap-1">
                        <Button variant="subtle" className="st-link -ml-2" onClick={() => setNegative(AVOID[family] || AVOID.sdxl)}>Use the usual list</Button>
                        {negative && <Button variant="subtle" className="st-link" onClick={() => setNegative('')}>Clear</Button>}
                      </div>
                    </div>
                  )}
                  {!mix && takesCheckpoint && <Checkpoint value={checkpoint} onChange={setCheckpoint} options={fits} usual={usual} meta={meta} />}
                </More>
              )}
            </div>
        )}

        <div className="st-goes">
          {waits && !working ? <PickPhoto onFile={onFile}>{button}</PickPhoto> : button}
          {waits && !working && <p className="st-note mt-3 text-center">Choose a photo first, then it can start.</p>}
        </div>
      </div>
    </div>
  )
}

function Checkpoint({ value, onChange, options, usual, meta }) {
  return (
    <div>
      <label className="st-label" htmlFor="image-checkpoint">Checkpoint</label>
      <Select id="image-checkpoint" className="mt-2.5 w-full" value={value || undefined} onChange={(v) => onChange(v || '')} allowClear
        placeholder={usual} options={options.map((c) => ({ value: c.value, label: c.label, blurb: c.blurb }))}
        optionRender={(o) => (
          <span className="block whitespace-normal py-1">
            <b className="block text-[15px] font-semibold leading-tight text-ink-1">{o.data.label}</b>
            <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">{o.data.blurb}</span>
          </span>
        )} />
      {meta && <p className="st-note mt-2">Set to {meta.defaults.steps} steps and guidance {meta.defaults.cfg}. {meta.note}</p>}
    </div>
  )
}
