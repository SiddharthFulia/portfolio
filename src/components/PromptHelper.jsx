import { useState } from 'react'
import { Modal, Input } from 'antd'
import { notice } from '../lib/notice'
import { CheckOutlined, CopyOutlined, PlusOutlined } from '@ant-design/icons'
import { promptCoach } from '../api/ai'
import StudioTheme from './aiVideo/StudioTheme'
import { TOUCH } from './aiVideo/touch'
import { Result } from './redesign/motion'
import { Button } from './ui'

// ─── Family catalog ───────────────────────────────────────────────
// Each family maps to a BE system prompt (services/controllers/v1/ai.js
// PROMPT_COACH_SYSTEMS). FE adds: one sentence on what works, and ready prompts.
//
// Image families (sdxl / pony / sdxl-hyper / flux) live in ImageEnhancer's
// PROMPT_SAMPLES — kept there for back-compat with that page's existing
// flow. THIS catalog covers the NEW studio tabs (audio + cinema).
const FAMILY_TIPS = {
  music: 'Name the genre, the tempo, the instruments and the mood in one or two sentences.',
  sfx: 'One sound or one place. Say what it is, where it is and how it ends.',
  tts: 'The text is read aloud. Full stops, commas and question marks set the pauses.',
  cinema: 'One sentence for the whole story: who, where, and what changes. It is then split into shots.',
  video: 'One short clip: who or what, how it moves, the light and the camera. 15 to 40 words work best.',
  mesh: 'One object in 5 to 15 words, with its material and style. Leave out light and camera.',
}

// What stands in the empty field.
const ASK = {
  music: 'High-energy synthwave for a coding montage',
  sfx: 'A rainy cyberpunk alley at 3 in the morning',
  tts: 'An intro with a calm voice that explains',
  cinema: 'A samurai finds an abandoned shrine in misty bamboo',
  video: 'A cat dancing on a wooden floor at sunset',
  mesh: 'A low-poly fox',
}

const PROMPT_SAMPLES = {
  music: [
    { title: 'Synthwave',
      text: 'upbeat synthwave with driving analog bass, shimmering pads, gated reverb snares, 120 BPM, nostalgic 80s mood' },
    { title: 'Cinematic strings',
      text: 'soaring cinematic strings with deep brass swells, slow build, emotional crescendo, film-score quality, hopeful tone' },
    { title: 'Lofi hip hop',
      text: 'mellow lofi hip hop beat with dusty vinyl crackle, soft Rhodes piano, jazzy chords, late-night studying vibe' },
    { title: 'Indie rock',
      text: 'energetic indie rock with chiming reverb-soaked guitars, driving drums, anthemic hooks, summer festival mood' },
    { title: 'Ambient drone',
      text: 'slow evolving ambient drone, warm pad textures, distant bell chimes, contemplative cinematic atmosphere' },
  ],
  sfx: [
    { title: 'Thunderclap',
      text: 'thunderclap echoing in a cathedral, deep low-end rumble, long reverb tail fading to silence' },
    { title: 'Heavy door',
      text: 'heavy iron door creaking open then slamming shut, dungeon ambience, dust settling' },
    { title: 'Rainy street',
      text: 'gentle rain falling on a quiet city street at night, distant traffic, occasional puddle splash, melancholy mood' },
    { title: 'Crackling fire',
      text: 'fireplace crackling, wood popping, soft warm whoosh, intimate living-room atmosphere' },
    { title: 'Sci-fi engine',
      text: 'massive sci-fi spaceship engine powering up, low hum building to thrumming bass, mechanical clicks, ready-for-launch' },
  ],
  tts: [
    { title: 'Trailer voice',
      text: 'In a world where pixels became dreams... one developer dared to build the impossible.' },
    { title: 'Tutorial intro',
      text: 'Hey everyone, welcome back to the channel! Today we are diving into something really fun — let me show you.' },
    { title: 'Robot dialogue',
      text: 'Greetings, human. My calibration is complete. I am ready to assist with your task.' },
    { title: 'Voicemail',
      text: 'Hey, it is me. Just wanted to check in — give me a call back when you have a minute. Talk soon.' },
  ],
  cinema: [
    { title: 'Samurai forest',
      text: 'A lone samurai walks through a misty bamboo forest at dawn, discovering an abandoned shrine where a mysterious light pulses from within.' },
    { title: 'Astronaut discovery',
      text: 'An astronaut steps out of a crashed pod onto an alien beach, finds glowing crystal formations, plants their flag as twin suns rise.' },
    { title: 'Wolf migration',
      text: 'A wolf pack moves through snowy mountain passes at golden hour, the leader catches a scent, they descend into a hidden valley where their kin wait.' },
    { title: 'Neon detective',
      text: 'A detective walks through neon-lit rainy streets of a cyberpunk city at night, follows a lead into an underground bar, confronts a mysterious figure.' },
    { title: 'Surfer story',
      text: 'A surfer paddles out at sunrise, catches the perfect wave through a barrel of spray, emerges into golden light, paddles back smiling.' },
  ],
  mesh: [
    { title: 'Low-poly fox',
      text: 'a low-poly fox, autumn colours, stylised' },
    { title: 'Marble chess knight',
      text: 'a chess knight, marble, polished' },
    { title: 'Gold dragon',
      text: 'a coiled dragon, gold scales, jade eyes' },
    { title: 'Oak treasure chest',
      text: 'a treasure chest, oak with brass corners' },
    { title: 'Crystal mushroom',
      text: 'a crystal mushroom, translucent purple, sculpted' },
    { title: 'Wooden boat',
      text: 'a small wooden boat, weathered planks, hand-carved' },
    { title: 'Robot toy',
      text: 'a tiny robot toy, matte ceramic, retro 1950s' },
    { title: 'Ceramic teapot',
      text: 'a stylised teapot, glossy ceramic, single curved spout' },
  ],
  video: [
    { title: 'Dancing cat',
      text: 'a fluffy orange cat dancing on hardwood floor, golden afternoon light, shallow depth of field, playful slow motion' },
    { title: 'Ocean waves',
      text: 'ocean waves crashing onto rocky shore at sunset, warm golden light, slow motion, cinematic drone shot' },
    { title: 'Cherry blossoms',
      text: 'pink cherry blossom petals drifting through still air, soft pastel light, shallow depth of field, gentle breeze' },
    { title: 'Spaceship liftoff',
      text: 'a sleek spaceship lifting off a desert launchpad at dawn, orange flame trails, dust kicking up, low-angle dramatic shot' },
    { title: 'Butterfly close-up',
      text: 'a blue butterfly landing on a wildflower, macro lens, slow wing flutter, soft morning light, blurred meadow background' },
    { title: 'Rainy window',
      text: 'rain droplets running down a window pane, blurred city lights behind, cozy shallow focus, evening mood' },
  ],
}

// ─── Component ────────────────────────────────────────────────────
// Drop-in modal. Open with `open`, fill via `onApply(text)`. Coach state
// is owned by the parent so it persists across open/close — pass
// `idea / setIdea / coachResult / setCoachResult / coachError / setCoachError`.
//
// A `family` without a FAMILY_TIPS entry has no tip and no ready prompts.
export default function PromptHelper({
  open, onClose, family = 'music', onApply, onAppend,
  currentPrompt = '',
  idea: parentIdea, setIdea: setParentIdea,
  coachResult: parentResult, setCoachResult: setParentResult,
  coachError: parentError, setCoachError: setParentError,
}) {
  const tip = FAMILY_TIPS[family] || ''
  const samples = PROMPT_SAMPLES[family] || []

  const [localIdea, setLocalIdea] = useState('')
  const [localResult, setLocalResult] = useState(null)
  const [localError, setLocalError] = useState('')
  const idea = setParentIdea ? parentIdea : localIdea
  const setIdea = setParentIdea || setLocalIdea
  const coachResult = setParentResult ? parentResult : localResult
  const setCoachResult = setParentResult || setLocalResult
  const coachError = setParentError ? parentError : localError
  const setCoachError = setParentError || setLocalError

  const [coachLoading, setCoachLoading] = useState(false)

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      notice.success('Copied')
    } catch { notice.error('Copy was blocked by the browser') }
  }

  const askCoach = async () => {
    if (!idea.trim() || idea.trim().length < 3) {
      setCoachError('Write a few more words'); return
    }
    setCoachLoading(true); setCoachError(''); setCoachResult(null)
    const { data, error: err } = await promptCoach({ idea: idea.trim(), family })
    setCoachLoading(false)
    if (err) { setCoachError(err); return }
    setCoachResult(data)
  }

  return (
    <StudioTheme>
    <Modal open={open} onCancel={onClose} footer={null} width={720} centered className={TOUCH}
      title={<span className="text-2xl font-semibold tracking-tight sm:text-3xl">Help with the <span className="serif-accent text-grad">prompt</span></span>}>
      <p className="max-w-[60ch] text-[15px] leading-relaxed text-ink-2">{tip}</p>

      <div className="-mx-1 mt-5 max-h-[66vh] overflow-y-auto px-1 pb-1" data-lenis-prevent>
        <section aria-label="Your idea" className="vs-panel">
          <div className="vs-part vs-write !rounded-[28px]">
            <Input.TextArea value={idea} aria-label="Your idea, in plain words" className="vs-prompt" variant="borderless"
              onChange={(e) => { setIdea(e.target.value); if (coachError) setCoachError('') }}
              autoSize={{ minRows: 2, maxRows: 5 }} placeholder={ASK[family] || 'Say what you want in plain words'}
              disabled={coachLoading} maxLength={500}
              onPressEnter={(e) => { if (!e.shiftKey) { e.preventDefault(); askCoach() } }}
            />
            {coachError && <p role="alert" className="mo-nudge mt-3 text-[15px] font-semibold text-accent">{coachError}</p>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm tabular-nums text-ink-2">{idea.length} / 500</span>
              <div className="flex gap-2">
                {(idea || coachResult) && <Button size="large" variant="subtle" onClick={() => { setIdea(''); setCoachResult(null); setCoachError('') }}>Clear</Button>}
                <Button size="large" variant="primary" loading={coachLoading} disabled={!idea.trim()} onClick={askCoach}>{coachLoading ? 'Writing' : 'Write the prompt'}</Button>
              </div>
            </div>
          </div>
        </section>

        {coachResult && (
          <section aria-label="The prompt" className="mo-unfold mt-3 rounded-[28px] bg-accent/10 p-5 sm:p-6">
            <Result on={coachResult.prompt} how="lines">
              <p className="whitespace-pre-wrap break-words text-[17px] leading-relaxed text-ink-1">{coachResult.prompt}</p>
            </Result>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="large" variant="primary" onClick={() => onApply(coachResult.prompt, coachResult.negative)} icon={<CheckOutlined />}>Use it</Button>
              <Button size="large" onClick={() => copy(coachResult.prompt)} icon={<CopyOutlined />}>Copy</Button>
            </div>
          </section>
        )}

        {samples.length > 0 && (
          <section aria-label="Ready prompts" className="mt-8">
            <h3 className="mb-2 text-xl font-semibold tracking-tight text-ink-1">Or take one of these</h3>
            <ul>
              {samples.map((s) => (
                <li key={s.title} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line py-4 sm:flex-nowrap">
                  <div className="min-w-0 flex-1 basis-full sm:basis-0">
                    <p className="text-base font-semibold text-ink-1">{s.title}</p>
                    <p className="mt-0.5 break-words text-[15px] leading-relaxed text-ink-2">{s.text}</p>
                  </div>
                  <div className="-ml-3 flex shrink-0 items-center gap-1 sm:ml-0">
                    <Button size="large" variant="subtle" onClick={() => copy(s.text)} title="Copy" aria-label={`Copy: ${s.title}`} icon={<CopyOutlined />} />
                    {onAppend && currentPrompt?.trim() && <Button size="large" variant="subtle" onClick={() => onAppend(s.text)} title="Add to what you wrote" aria-label={`Add: ${s.title}`} icon={<PlusOutlined />} />}
                    <Button size="large" onClick={() => onApply(s.text)} aria-label={`Use: ${s.title}`}>Use</Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Modal>
    </StudioTheme>
  )
}
