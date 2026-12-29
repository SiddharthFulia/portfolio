import { useState, useEffect } from 'react'
import { Modal, Input, Tooltip } from 'antd'
import { notice } from '../lib/notice'
import { BulbOutlined, CopyOutlined, CheckOutlined, ReloadOutlined } from '@ant-design/icons'
import { promptCoach } from '../api/ai'

// ─── Family catalog ───────────────────────────────────────────────
// Each family maps to a BE system prompt (services/controllers/v1/ai.js
// PROMPT_COACH_SYSTEMS). FE adds: label, blurb, optional CFG hint, and
// sample prompts the user can click-to-copy.
//
// Image families (sdxl / pony / sdxl-hyper / flux) live in ImageEnhancer's
// PROMPT_SAMPLES — kept there for back-compat with that page's existing
// flow. THIS catalog covers the NEW studio tabs (audio + cinema).
export const FAMILY_TIPS = {
  music: {
    label: 'Music · MusicGen',
    blurb: 'Describe genre, tempo, instruments, mood. 1-2 sentences. Up to 30s output.',
    cfg: '',
  },
  sfx: {
    label: 'SFX · Stable Audio',
    blurb: 'One-shot sound or ambience. Be sensory ("thunderclap echoing in cathedral, low rumble fade-out"). Up to 47s.',
    cfg: '',
  },
  tts: {
    label: 'TTS · Bark',
    blurb: 'Plain text Bark will read aloud. Punctuation matters — Bark respects ! ? , and pauses.',
    cfg: '',
  },
  cinema: {
    label: 'Cinema · Master prompt',
    blurb: 'A single sentence describing the WHOLE story. Groq will split this into N shot prompts. Mention the subject, the setting, and one clear arc.',
    cfg: '',
  },
  video: {
    label: 'Video · AI clip',
    blurb: 'One short clip — subject, motion, lighting, camera. Keep it sensory and short (15-40 words). Avoid abstract words.',
    cfg: '',
  },
  mesh: {
    label: '3D mesh · Shap-E / TripoSR / TRELLIS / Hunyuan3D',
    blurb: 'A single OBJECT, 5-15 words. Mention material + style ("marble", "low-poly", "gold"). No lighting / camera / scene chatter — meshes are static geometry, not photos.',
    cfg: '',
  },
}

export const PROMPT_SAMPLES = {
  music: [
    { title: '🎹 Synthwave', tags: ['retro', '120bpm'],
      text: 'upbeat synthwave with driving analog bass, shimmering pads, gated reverb snares, 120 BPM, nostalgic 80s mood' },
    { title: '🎻 Cinematic strings', tags: ['epic'],
      text: 'soaring cinematic strings with deep brass swells, slow build, emotional crescendo, film-score quality, hopeful tone' },
    { title: '🥁 Lofi hip hop', tags: ['chill'],
      text: 'mellow lofi hip hop beat with dusty vinyl crackle, soft Rhodes piano, jazzy chords, late-night studying vibe' },
    { title: '🎸 Indie rock', tags: ['guitar'],
      text: 'energetic indie rock with chiming reverb-soaked guitars, driving drums, anthemic hooks, summer festival mood' },
    { title: '🌊 Ambient drone', tags: ['cinematic'],
      text: 'slow evolving ambient drone, warm pad textures, distant bell chimes, contemplative cinematic atmosphere' },
  ],
  sfx: [
    { title: '⚡ Thunderclap', tags: ['nature'],
      text: 'thunderclap echoing in a cathedral, deep low-end rumble, long reverb tail fading to silence' },
    { title: '🚪 Heavy door', tags: ['foley'],
      text: 'heavy iron door creaking open then slamming shut, dungeon ambience, dust settling' },
    { title: '🌧️ Rainy street', tags: ['ambience'],
      text: 'gentle rain falling on a quiet city street at night, distant traffic, occasional puddle splash, melancholy mood' },
    { title: '🔥 Crackling fire', tags: ['ambience'],
      text: 'fireplace crackling, wood popping, soft warm whoosh, intimate living-room atmosphere' },
    { title: '🚀 Sci-fi engine', tags: ['cinematic'],
      text: 'massive sci-fi spaceship engine powering up, low hum building to thrumming bass, mechanical clicks, ready-for-launch' },
  ],
  tts: [
    { title: '📢 Trailer voice', tags: ['narration'],
      text: 'In a world where pixels became dreams... one developer dared to build the impossible.' },
    { title: '🎓 Tutorial intro', tags: ['friendly'],
      text: 'Hey everyone, welcome back to the channel! Today we are diving into something really fun — let me show you.' },
    { title: '🤖 Robot dialogue', tags: ['character'],
      text: 'Greetings, human. My calibration is complete. I am ready to assist with your task.' },
    { title: '📞 Voicemail', tags: ['casual'],
      text: 'Hey, it is me. Just wanted to check in — give me a call back when you have a minute. Talk soon.' },
  ],
  cinema: [
    { title: '🥷 Samurai forest', tags: ['narrative'],
      text: 'A lone samurai walks through a misty bamboo forest at dawn, discovering an abandoned shrine where a mysterious light pulses from within.' },
    { title: '🚀 Astronaut discovery', tags: ['sci-fi'],
      text: 'An astronaut steps out of a crashed pod onto an alien beach, finds glowing crystal formations, plants their flag as twin suns rise.' },
    { title: '🐺 Wolf migration', tags: ['nature'],
      text: 'A wolf pack moves through snowy mountain passes at golden hour, the leader catches a scent, they descend into a hidden valley where their kin wait.' },
    { title: '🏙️ Neon detective', tags: ['noir'],
      text: 'A detective walks through neon-lit rainy streets of a cyberpunk city at night, follows a lead into an underground bar, confronts a mysterious figure.' },
    { title: '🌅 Surfer story', tags: ['cinematic'],
      text: 'A surfer paddles out at sunrise, catches the perfect wave through a barrel of spray, emerges into golden light, paddles back smiling.' },
  ],
  mesh: [
    { title: 'Low-poly fox', tags: ['stylised'],
      text: 'a low-poly fox, autumn colours, stylised' },
    { title: 'Marble chess knight', tags: ['realistic'],
      text: 'a chess knight, marble, polished' },
    { title: 'Gold dragon', tags: ['ornate'],
      text: 'a coiled dragon, gold scales, jade eyes' },
    { title: 'Oak treasure chest', tags: ['game-asset'],
      text: 'a treasure chest, oak with brass corners' },
    { title: 'Crystal mushroom', tags: ['fantasy'],
      text: 'a crystal mushroom, translucent purple, sculpted' },
    { title: 'Wooden boat', tags: ['simple'],
      text: 'a small wooden boat, weathered planks, hand-carved' },
    { title: 'Robot toy', tags: ['tinker'],
      text: 'a tiny robot toy, matte ceramic, retro 1950s' },
    { title: 'Ceramic teapot', tags: ['minimal'],
      text: 'a stylised teapot, glossy ceramic, single curved spout' },
  ],
  video: [
    { title: '🐱 Dancing cat', tags: ['cute'],
      text: 'a fluffy orange cat dancing on hardwood floor, golden afternoon light, shallow depth of field, playful slow motion' },
    { title: '🌊 Ocean waves', tags: ['nature'],
      text: 'ocean waves crashing onto rocky shore at sunset, warm golden light, slow motion, cinematic drone shot' },
    { title: '🌸 Cherry blossoms', tags: ['serene'],
      text: 'pink cherry blossom petals drifting through still air, soft pastel light, shallow depth of field, gentle breeze' },
    { title: '🚀 Spaceship liftoff', tags: ['sci-fi'],
      text: 'a sleek spaceship lifting off a desert launchpad at dawn, orange flame trails, dust kicking up, low-angle dramatic shot' },
    { title: '🦋 Butterfly close-up', tags: ['macro'],
      text: 'a blue butterfly landing on a wildflower, macro lens, slow wing flutter, soft morning light, blurred meadow background' },
    { title: '🌧️ Rainy window', tags: ['atmospheric'],
      text: 'rain droplets running down a window pane, blurred city lights behind, cozy shallow focus, evening mood' },
  ],
}

// ─── Component ────────────────────────────────────────────────────
// Drop-in modal. Open with `open`, fill via `onApply(text)`. Coach state
// is owned by the parent so it persists across open/close — pass
// `idea / setIdea / coachResult / setCoachResult / coachError / setCoachError`.
//
// If `family` doesn't match a known FAMILY_TIPS entry, the helper falls
// back to a generic sdxl-like prompt set.
export default function PromptHelper({
  open, onClose, family = 'music', onApply, onAppend, onApplyNegative,
  currentPrompt = '',
  idea: parentIdea, setIdea: setParentIdea,
  coachResult: parentResult, setCoachResult: setParentResult,
  coachError: parentError, setCoachError: setParentError,
}) {
  const tip = FAMILY_TIPS[family] || { label: family, blurb: '', cfg: '' }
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

  const copy = async (text, label = 'Prompt') => {
    try {
      await navigator.clipboard.writeText(text)
      notice.success(`${label} copied`)
    } catch { notice.error('Could not copy — browser blocked clipboard') }
  }

  const askCoach = async () => {
    if (!idea.trim() || idea.trim().length < 3) {
      setCoachError('Tell the coach what you want (at least 3 chars)'); return
    }
    setCoachLoading(true); setCoachError(''); setCoachResult(null)
    const { data, error: err } = await promptCoach({ idea: idea.trim(), family })
    setCoachLoading(false)
    if (err) { setCoachError(err); return }
    setCoachResult(data)
  }

  return (
    <Modal open={open} onCancel={onClose} footer={null} width={760} centered closeIcon={null}
      styles={{
        content: { padding: 0, borderRadius: 16, overflow: 'hidden', maxWidth: '95vw' },
        body: { padding: 0 },
        mask: { backdropFilter: 'blur(6px)' },
      }}>
      <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-line/80 bg-accent/[0.08]">
        <div className="flex items-center gap-2 min-w-0">
          <BulbOutlined className="text-accent shrink-0" />
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-semibold text-ink-1 tracking-wide">
              Prompt helper
              <span className="ml-2 text-[10px] font-mono text-accent/80">{tip.label}</span>
            </h3>
            <p className="text-[10px] text-ink-3 leading-snug mt-0.5">{tip.blurb}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {(idea || coachResult) && (
            <button onClick={() => { setIdea(''); setCoachResult(null); setCoachError('') }}
              className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-ink-3 hover:text-accent px-2 py-1 rounded border border-line hover:border-accent/50">
              <ReloadOutlined /> Reset
            </button>
          )}
          <button onClick={onClose}
            className="text-[10px] uppercase tracking-wider text-ink-3 hover:text-ink-2 px-2 py-1 rounded border border-line hover:border-line-strong">
            esc
          </button>
        </div>
      </div>

      <div className="max-h-[70vh] overflow-y-auto p-4 sm:p-5 space-y-5">
        {/* Ask AI */}
        <section>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">
              Describe what you want
            </span>
            <span className="text-[9px] font-mono text-ink-3">powered by Groq · llama-3.3-70b</span>
          </div>
          <Input.TextArea value={idea}
            onChange={(e) => { setIdea(e.target.value); if (coachError) setCoachError('') }}
            autoSize={{ minRows: 2, maxRows: 5 }}
            placeholder={
              family === 'music' ? 'e.g. "high-energy synthwave for a coding montage"'
              : family === 'sfx' ? 'e.g. "rainy cyberpunk alley at 3 AM"'
              : family === 'tts' ? 'e.g. "calm explainer voice intro"'
              : family === 'cinema' ? 'e.g. "samurai finds an abandoned shrine in misty bamboo"'
              : family === 'video' ? 'e.g. "a cat dancing on a wooden floor at sunset"'
              : family === 'mesh' ? 'e.g. "low-poly fox" or "marble chess knight"'
              : 'describe what you want in plain English'
            }
            disabled={coachLoading} maxLength={500} showCount
            onPressEnter={(e) => { if (!e.shiftKey) { e.preventDefault(); askCoach() } }}
          />
          {coachError && <p className="mo-nudge text-rose-brand text-xs mt-2">{coachError}</p>}
          <div className="flex items-center justify-between gap-2 mt-2">
            <p className="text-[10px] text-ink-3">
              Press <span className="font-mono text-ink-2">Enter</span> to ask · Shift+Enter for newline
            </p>
            <button onClick={askCoach} disabled={coachLoading || !idea.trim()}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                coachLoading || !idea.trim()
                  ? 'bg-surface-2 text-ink-3 cursor-not-allowed'
                  : 'bg-accent text-accent-ink hover:bg-accent/90'
              }`}>
              {coachLoading ? (
                <><span className="w-3 h-3 rounded-full border-2 border-accent-ink/30 border-t-accent-ink animate-spin" />Thinking…</>
              ) : <>Generate prompt</>}
            </button>
          </div>

          {coachResult && (
            <div className="mo-unfold mt-3 rounded-xl border border-accent/40 bg-accent/[0.08] p-3 space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">Tuned prompt</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => copy(coachResult.prompt)}
                      className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-surface-2 hover:bg-surface-1 text-ink-2 border border-line-strong">
                      <CopyOutlined /> Copy
                    </button>
                    <button onClick={() => onApply(coachResult.prompt, coachResult.negative)}
                      className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-accent/15 hover:bg-accent/25 text-accent border border-accent/50 font-semibold">
                      <CheckOutlined /> Use {coachResult.negative ? 'both' : 'this'}
                    </button>
                  </div>
                </div>
                <p className="text-[12px] text-ink-1 font-mono leading-relaxed whitespace-pre-wrap break-words">
                  {coachResult.prompt}
                </p>
              </div>
              {coachResult.negative && onApplyNegative && (
                <div className="pt-2 border-t border-accent/20">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase tracking-wider text-rose-brand font-semibold">Negative prompt (suggested)</span>
                    <button onClick={() => { onApplyNegative(coachResult.negative); notice.success('Negative prompt applied') }}
                      className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-accent-rose/10 hover:bg-accent-rose/20 text-rose-brand border border-accent-rose/40 font-semibold">
                      <CheckOutlined /> Apply
                    </button>
                  </div>
                  <p className="text-[11px] text-ink-2 font-mono leading-relaxed whitespace-pre-wrap break-words">{coachResult.negative}</p>
                </div>
              )}
            </div>
          )}
        </section>

        {samples.length > 0 && (
          <>
            <div className="relative">
              <div className="absolute inset-0 flex items-center" aria-hidden><div className="w-full border-t border-line" /></div>
              <div className="relative flex justify-center">
                <span className="px-2 bg-surface-base text-[9px] uppercase tracking-widest text-ink-3">or pick a starter</span>
              </div>
            </div>

            <section>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-wider text-accent-cyan font-semibold">
                  {samples.length} {tip.label} starters
                </span>
              </div>
              <ul className="space-y-2">
                {samples.map((s, i) => (
                  <li key={i} className="rounded-xl border border-line bg-surface-1/40 hover:border-accent-cyan/40 transition-colors p-3 group">
                    <div className="flex items-center justify-between mb-1.5 gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[12px] font-semibold text-ink-1 line-clamp-2 leading-tight" title={s.title}>{s.title}</span>
                        <div className="flex gap-1 shrink-0">
                          {(s.tags || []).map(t => (
                            <span key={t} className="text-[8px] font-mono px-1.5 py-0.5 rounded bg-surface-2 text-ink-3">{t}</span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Tooltip title="Copy">
                          <button onClick={() => copy(s.text)}
                            className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-full bg-surface-2/70 hover:bg-surface-1 text-ink-2 hover:text-ink-1 border border-line-strong">
                            <CopyOutlined />
                          </button>
                        </Tooltip>
                        {onAppend && currentPrompt?.trim() && (
                          <Tooltip title="Append to current">
                            <button onClick={() => onAppend(s.text)}
                              className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-full bg-surface-2/70 hover:bg-surface-1 text-ink-2 hover:text-ink-1 border border-line-strong">
                              + add
                            </button>
                          </Tooltip>
                        )}
                        <button onClick={() => onApply(s.text)}
                          className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-full bg-accent-cyan/20 hover:bg-accent-cyan/30 text-accent-cyan border border-accent-cyan/40 font-semibold">
                          <CheckOutlined /> Use
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-ink-2 font-mono leading-relaxed break-words">{s.text}</p>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </Modal>
  )
}
