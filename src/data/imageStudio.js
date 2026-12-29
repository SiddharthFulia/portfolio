// What the image tool can do: its workflows, the checkpoints on the GPU, prompt
// templates and samples, and the presets of the cloud engine.

// Map a preset to a workflow `type` for the BE. Cloud engine uses prompts
// directly; type is informational on cloud but maps to a workflow on Atelier.
export const PRESET_TYPE = {
  'sharpen-deblur':        'fast',
  'cinematic-upscale':     'quality',
  'sony-a1-portrait':      'quality',
  '4k-detail-recovery':    'quality',
  'studio-cinematic-light': 'cinematic',
  'hong-kong-night':       'cinematic',
}

// Pre-made prompt templates — grouped by use-case. Each one drops into the
// Atelier prompt textarea on selection; the user can still freely edit.
// Add as many as you want — the dropdown auto-renders all of them.
export const PROMPT_TEMPLATES = [
  { group: 'Repair', id: 'sharpen-face',     label: 'Sharpen face',       text: 'sharpen the face, recover skin texture, defined eyes and lashes, natural pores, photorealistic detail. preserve identity.' },
  { group: 'Repair', id: 'remove-blur',      label: 'Remove blur',         text: 'remove motion blur and softness, restore sharp edges, recover fine detail, keep colors and composition unchanged.' },
  { group: 'Repair', id: 'denoise-clean',    label: 'Remove noise',     text: 'remove noise, jpeg artifacts, and grain. clean up the image without losing detail. natural skin tone, no plastic look.' },
  { group: 'Repair', id: 'detail-recovery',  label: 'Bring back detail',  text: 'recover micro-detail at 4K resolution, sharp eyes, individually defined hair strands, fabric weave, natural skin pores. zero stylization.' },

  { group: 'Look and light', id: 'cinematic',        label: 'Cinematic',           text: 'cinematic lighting, balanced studio quality, expanded dynamic range, soft directional light, warm highlights, cool shadows, film-grade color.' },
  { group: 'Look and light', id: 'sony-a1',          label: 'Sony A1 portrait',    text: 'shot on Sony A1, 85mm f/1.4 lens, ISO 100, cinematic shallow depth of field, perfect facial focus, editorial color profile.' },
  { group: 'Look and light', id: 'magazine-cover',   label: 'Magazine cover',      text: 'magazine editorial portrait, premium clarity, soft beauty light, glossy finish, fashion magazine grade, cover-ready.' },
  { group: 'Look and light', id: 'hong-kong-night',  label: 'Hong Kong night',     text: 'wong kar-wai 1990s hong kong cinema, deep emerald and crimson tones, neon reflections, soft bloom, film grain, moody atmosphere.' },
  { group: 'Look and light', id: 'bw-film',          label: 'B&W film',            text: 'black and white classic film, deep blacks, creamy mid-tones, film grain, ilford hp5 look, timeless portrait.' },

  { group: 'New picture', id: 't2i-portrait',     label: 'Portrait',      text: 'cinematic photo-realistic portrait of a person, soft window light, shallow depth of field, 85mm lens, neutral background, editorial style.' },
  { group: 'New picture', id: 't2i-landscape',    label: 'Landscape',     text: 'wide cinematic landscape, golden hour, dramatic clouds, ultra-detailed terrain, photo-realistic, 35mm anamorphic.' },
  { group: 'New picture', id: 't2i-product',      label: 'Product shot',  text: 'studio product photograph on white seamless background, three-point softbox lighting, ultra-sharp detail, commercial advertisement quality.' },

  { group: 'Edit', id: 'edit-color',     label: 'Change a colour',    text: 'change the [object] to [color]. keep everything else exactly the same — pose, identity, background, lighting unchanged.' },
  { group: 'Edit', id: 'edit-bg-remove', label: 'Remove background',  text: 'replace the background with a clean neutral grey studio backdrop. keep the subject identical — same pose, same lighting on subject.' },
  { group: 'Edit', id: 'edit-attire',    label: 'Change outfit',      text: 'change the outfit to a [describe]. preserve face, pose, body shape, and background. only change the clothing.' },
]

// Group templates by their `group` field for the Antd Select grouped dropdown
// `first`: the groups that fit what is open, on top of the list.
export function groupedTemplates(first = []) {
  const groups = Object.fromEntries(first.map(g => [g, []]))
  for (const t of PROMPT_TEMPLATES) {
    if (!groups[t.group]) groups[t.group] = []
    groups[t.group].push(t)
  }
  return Object.entries(groups).map(([label, options]) => ({
    label,
    options: options.map(t => ({ value: t.id, label: t.label, _text: t.text })),
  }))
}

// Curated checkpoint catalog. This is the SOLE source of truth the Atelier
// dropdown shows — no free typing. Each entry knows:
//   • the on-disk filename (what the worker tells ComfyUI to load)
//   • short human label + descriptive blurb shown as helper text
//   • family ('sdxl' | 'sdxl-hyper' | 'pony' | 'flux') — drives prompt hints
//   • defaults block (steps/cfg/denoise) — applied when user picks it
//   • a `note` shown under the dropdown so the user knows why each model
//     needs different tuning. Hyper/Lightning need CFG 1.5; Pony needs CFG 6-7
//     and the score_9 prefix; SDXL photo-real lives around CFG 5.
export const CHECKPOINTS = [
  {
    value: 'Juggernaut-XL_v9_RunDiffusionPhoto_v2.safetensors',
    label: 'JuggernautXL v9',
    blurb: 'The default. Portraits, products and scenes.',
    family: 'sdxl',
    defaults: { steps: 25, cfg: 5.0, denoise: 0.25 },
    note: '',
  },
  {
    value: 'cyberrealisticXL_v100.safetensors',
    label: 'CyberRealistic XL v1',
    blurb: 'Photo-real. Works best when you avoid cartoon, painting, anime.',
    family: 'sdxl',
    defaults: { steps: 30, cfg: 5.5, denoise: 0.30 },
    note: 'Works best when you avoid "cartoon, painting, anime".',
  },
  {
    value: 'realisticVisionV60B1_v51HyperVAE.safetensors',
    label: 'Realistic Vision v6 Hyper',
    blurb: 'Much faster: 8 steps are enough.',
    family: 'sdxl-hyper',
    defaults: { steps: 8, cfg: 1.5, denoise: 0.30 },
    note: 'Made for 8 steps and a guidance of 1.5.',
  },
  {
    value: 'ponyDiffusionV6XL_v6StartWithThisOne.safetensors',
    label: 'Pony Diffusion v6 XL',
    blurb: 'Drawn and stylised. Start the prompt with score_9, score_8_up, score_7_up.',
    family: 'pony',
    defaults: { steps: 28, cfg: 7.0, denoise: 0.35 },
    note: 'Start the prompt with "score_9, score_8_up, score_7_up".',
  },
  {
    value: 'autismmixSDXL_autismmixPony.safetensors',
    label: 'AutismMix Pony',
    blurb: 'Like Pony, softer. The same score tags at the start.',
    family: 'pony',
    defaults: { steps: 28, cfg: 6.0, denoise: 0.35 },
    note: 'Start the prompt with "score_9, score_8_up, score_7_up".',
  },
  {
    value: 'flux1-dev-kontext_fp8_scaled.safetensors',
    label: 'Flux Kontext',
    blurb: 'Edits by instruction, the rest of the picture stays.',
    family: 'flux',
    defaults: { steps: 20, cfg: 2.5 },
    note: 'Say what to change and what must stay, like "make the shirt red, keep the face".',
  },
]

// Lookup the catalog row for a checkpoint value (with or without extension).
export function checkpointMeta(value) {
  if (!value) return null
  const base = value.replace(/\.safetensors$|\.ckpt$/i, '')
  return CHECKPOINTS.find(c =>
    c.value === value || c.value.replace(/\.safetensors$|\.ckpt$/i, '') === base
  ) || null
}

// Back-compat: GenerateSection still reads `defaults` per filename.
export function checkpointDefaults(filename) {
  const m = checkpointMeta(filename)
  return m ? { ...m.defaults, note: m.note } : null
}

// Sample prompts for the "Help me write" dialog. Keyed by the
// resolved family (matches CHECKPOINTS.family + 'flux' for Flux Kontext).
// Each sample is one click → copies to clipboard or replaces the textarea.
// Pony samples include their required `neg` because that's part of why Pony
// trips up first-time users — without the score_4/score_3 negative the
// outputs look noisy.
export const PROMPT_SAMPLES = {
  sdxl: [
    {
      title: 'Cinematic portrait',
      tags: ['portrait', 'golden hour'],
      text: 'cinematic photo of a person near a tall window at golden hour, soft directional light, shallow depth of field on the eyes, 85mm portrait lens, neutral cream wall background, editorial color grade, natural skin texture',
    },
    {
      title: 'Product shot, studio',
      tags: ['product', 'studio'],
      text: 'studio product photograph on a seamless white background, three-point softbox lighting, ultra-sharp macro detail, commercial advertisement quality, 50mm lens, crisp shadow falloff',
    },
    {
      title: 'Wide landscape, golden hour',
      tags: ['landscape'],
      text: 'wide cinematic landscape, golden hour, dramatic clouds, ultra-detailed terrain, photo-realistic, 35mm anamorphic, deep emerald and amber color grade, atmospheric haze',
    },
    {
      title: 'Black & white film portrait',
      tags: ['B&W'],
      text: 'black and white classic film portrait, deep blacks, creamy mid-tones, film grain, ilford hp5 look, timeless 85mm shot, soft window light, neutral background',
    },
    {
      title: 'Hong Kong night cinema',
      tags: ['cinematic'],
      text: 'wong kar-wai 1990s hong kong cinema, deep emerald and crimson tones, neon reflections on wet street, soft bloom, 35mm film grain, moody atmosphere, melancholy mood',
    },
  ],
  pony: [
    {
      title: 'Realistic portrait',
      tags: ['score_9', 'source_realistic'],
      neg: 'score_4, score_3, score_2, score_1, worst quality, low quality, blurry, deformed, bad anatomy, watermark, text',
      text: 'score_9, score_8_up, score_7_up, score_6_up, source_realistic, photorealistic portrait of a person, soft window light, shallow depth of field, 85mm lens, natural skin texture, neutral background, sharp eyes',
    },
    {
      title: 'Anime character',
      tags: ['source_anime'],
      neg: 'score_4, score_3, score_2, score_1, worst quality, low quality, blurry, deformed, bad anatomy, watermark, text',
      text: 'score_9, score_8_up, score_7_up, score_6_up, source_anime, 1girl, solo, long flowing hair, looking at viewer, detailed background, soft lighting, vibrant colors, sharp lineart, expressive eyes',
    },
    {
      title: 'Cinematic scene',
      tags: ['cinematic'],
      neg: 'score_4, score_3, score_2, score_1, worst quality, low quality, blurry, deformed, watermark, text',
      text: 'score_9, score_8_up, score_7_up, source_realistic, cinematic wide shot, neon-lit rainy city street, hong kong cinema, deep emerald and crimson tones, soft bloom, film grain, atmospheric haze',
    },
    {
      title: 'Fantasy illustration',
      tags: ['source_anime'],
      neg: 'score_4, score_3, score_2, score_1, worst quality, low quality, blurry, deformed, watermark, text',
      text: 'score_9, score_8_up, score_7_up, source_anime, fantasy castle on a cliff at sunset, dramatic clouds, glowing windows, detailed stonework, painterly style, rich color palette, atmospheric depth',
    },
  ],
  'sdxl-hyper': [
    {
      title: 'Fast portrait',
      tags: ['8 steps', 'CFG 1.5'],
      text: 'photoreal portrait, soft window light, 85mm lens, shallow depth of field, natural skin, neutral background',
    },
    {
      title: 'Quick landscape',
      tags: ['8 steps'],
      text: 'wide landscape, golden hour, dramatic clouds, 35mm film, cinematic color',
    },
    {
      title: 'Product on white',
      tags: ['8 steps'],
      text: 'product photo on white background, three-point lighting, sharp detail, commercial quality',
    },
    {
      title: 'Street scene',
      tags: ['8 steps'],
      text: 'rainy neon street at night, cinematic, 35mm, soft bloom, atmospheric',
    },
  ],
  flux: [
    {
      title: 'Change a colour',
      tags: ['recolor'],
      text: 'change the shirt to red, keep the face, pose, lighting, and background exactly the same',
    },
    {
      title: 'Remove background',
      tags: ['background'],
      text: 'replace the background with a clean neutral grey studio backdrop, keep the subject identical — same pose, same lighting on subject',
    },
    {
      title: 'Change outfit',
      tags: ['outfit'],
      text: 'change the outfit to a black tailored suit, preserve face, pose, body shape, and background, only change the clothing',
    },
    {
      title: 'Add element',
      tags: ['add'],
      text: 'add a vase of white flowers on the table next to the subject, keep lighting and composition unchanged',
    },
    {
      title: 'Change lighting',
      tags: ['lighting'],
      text: 'change the lighting to warm golden hour from camera-left, keep subject identity, pose, and background composition exactly the same',
    },
  ],
}

// Family-specific tips shown at the top of the helper modal. Same knowledge as
// the BE coach system prompts — surfaced to the user so they understand why
// the output looks the way it does.
export const FAMILY_TIPS = {
  sdxl: {
    label: 'SDXL',
    blurb: 'Write it like a photo brief: the subject, the lens, the light, the colours.',
    cfg: 'Best at guidance 5 to 6 and 25 to 30 steps',
  },
  pony: {
    label: 'Pony',
    blurb: 'Start with the score tags, then source_realistic or source_anime. Tags like 1girl or solo work too.',
    cfg: 'Best at guidance 6 to 7 and 28 steps',
  },
  'sdxl-hyper': {
    label: 'SDXL Hyper',
    blurb: 'Keep it short, 15 to 30 words.',
    cfg: 'Best at guidance 1.5 and 8 steps',
  },
  flux: {
    label: 'Flux Kontext',
    blurb: 'Start with a verb (change, replace, remove) and say what has to stay.',
    cfg: 'Best at guidance 2.5 and 20 steps',
  },
}

// Resolve which "family" the prompt coach should target. Honors the user's
// checkpoint override first (so picking Pony in the dropdown switches the
// coach to Pony tags even on a generic sdxl-* workflow); falls back to the
// workflow's own family otherwise.
export function resolvePromptFamily(workflow, customModelValue) {
  const meta = checkpointMeta(customModelValue)
  if (meta?.family) return meta.family
  if (workflow?.family === 'edit') return 'flux'
  return 'sdxl'
}

// Atelier workflow catalog. Each entry knows what inputs it needs (image /
// prompt / fine-tunes), what model file ComfyUI will load, and reasonable
// defaults. The FE shows/hides the right input fields based on `family`.
export const ATELIER_WORKFLOWS = [
  // ─── Upscalers — pure GAN, no diffusion. Fast, no prompt, no safety filter.
  {
    id: 'realesrgan-x4', family: 'upscale', label: 'Real-ESRGAN x4',
    name: 'Any photo', say: 'A good first try for everything.',
    model: 'RealESRGAN_x4.pth', needsImage: true, needsPrompt: false,
    eta: '10s',
  },
  {
    id: 'ultrasharp-x4', family: 'upscale', label: '4x-UltraSharp',
    name: 'Sharper edges', say: 'For portraits and products.',
    model: '4x-UltraSharp.pth', needsImage: true, needsPrompt: false,
    eta: '12s',
  },
  {
    id: 'nmkd-siax', family: 'upscale', label: 'NMKD-Siax',
    name: 'Faces', say: 'Brings back the texture of skin.',
    model: '4x_NMKD-Siax_200k.pth', needsImage: true, needsPrompt: false,
    eta: '12s',
  },
  // ─── Img2img polish — diffusion with low denoise, identity-preserving
  {
    id: 'sdxl-polish', family: 'img2img', label: 'SDXL Polish',
    name: 'A gentle polish', say: 'Cleaner and sharper. People stay who they are.',
    checkpoint: 'Juggernaut-XL_v9_RunDiffusionPhoto_v2.safetensors',
    needsImage: true, needsPrompt: true,
    defaults: { steps: 20, denoise: 0.20, cfg: 5.0 },
    eta: '30s',
  },
  // ─── Text to image — no source needed
  {
    id: 'sdxl-t2i', family: 't2i', label: 'SDXL',
    name: 'Photo', say: 'Realistic people, places and products.',
    checkpoint: 'Juggernaut-XL_v9_RunDiffusionPhoto_v2.safetensors',
    needsImage: false, needsPrompt: true,
    defaults: { steps: 25, cfg: 5.0, width: 1024, height: 1024 },
    eta: '30s',
  },
  // ─── Flux Kontext — prompt edit
  {
    id: 'flux-kontext-edit', family: 'edit', label: 'Flux Kontext',
    name: 'Change one thing', say: 'Say what should be different. The rest stays as it is.',
    checkpoint: 'flux1-dev-kontext_fp8_scaled.safetensors',
    needsImage: true, needsPrompt: true,
    defaults: { steps: 20, cfg: 2.5 },
    eta: '45s',
  },
  // ─── Tier 1: quality upscale + relight (models on disk)
  {
    id: 'supir-upscale', family: 'upscale', label: 'SUPIR',
    name: 'Old or damaged', say: 'Rebuilds blurry photos, scans and squeezed JPEGs.',
    checkpoint: 'SUPIR-v0F.ckpt (+ JuggernautXL base)',
    needsImage: true, needsPrompt: false,  // prompt optional but improves results
    defaults: { steps: 25, cfg: 5.0 },
    eta: '60s',
  },
  {
    id: 'iclight-relight', family: 'edit', label: 'IC-Light',
    name: 'New light', say: 'Describe the light, like golden hour from the left. The subject stays.',
    checkpoint: 'iclight_sd15_fc + RealisticVision Hyper',
    needsImage: true, needsPrompt: true,
    defaults: { steps: 25, cfg: 2.0 },
    eta: '25s',
  },
  // ─── Tier 2: Flux family (require download — see HOW_IT_WORKS.md flux2 set)
  {
    id: 'flux-dev-t2i', family: 't2i', label: 'Flux Dev',
    name: 'Finest detail', say: 'The most faithful to a long description. Needs its 24 GB model on the machine.',
    checkpoint: 'flux1-dev.safetensors',
    needsImage: false, needsPrompt: true,
    defaults: { steps: 28, cfg: 3.5, width: 1024, height: 1024 },
    eta: '40s',
  },
  {
    id: 'flux-schnell', family: 't2i', label: 'Flux Schnell',
    name: 'Fastest', say: 'Four steps instead of 28. Needs its 12 GB model on the machine.',
    checkpoint: 'flux1-schnell.safetensors',
    needsImage: false, needsPrompt: true,
    defaults: { steps: 4, cfg: 1.0, width: 1024, height: 1024 },
    eta: '8s',
  },
  {
    id: 'flux-fill', family: 'edit', label: 'Flux Fill',
    name: 'Fill a gap', say: 'Paints the see-through part of a PNG. Needs its own model on the machine.',
    checkpoint: 'flux1-fill-dev.safetensors',
    needsImage: true, needsPrompt: true,
    defaults: { steps: 25, cfg: 30.0 },
    eta: '45s',
  },
  // ─── Custom — bring your own checkpoint, full control on every knob
  {
    id: 'custom-sdxl', family: 'img2img', label: 'Custom SDXL',
    name: 'Your own mix', say: 'Any installed model, from a light touch to a full repaint.',
    checkpoint: 'Juggernaut-XL_v9_RunDiffusionPhoto_v2.safetensors',
    needsImage: true, needsPrompt: true,
    // Denoise 0.55 by default — visible variation on first run instead of
    // "looks identical, did anything happen?". Slide left for polish, right for transform.
    defaults: { steps: 30, denoise: 0.55, cfg: 6.0 },
    eta: '30s',
  },
  {
    id: 'custom-t2i', family: 't2i', label: 'Custom',
    name: 'Any model', say: 'Choose one of the installed checkpoints, drawn styles too.',
    checkpoint: 'Juggernaut-XL_v9_RunDiffusionPhoto_v2.safetensors',
    needsImage: false, needsPrompt: true,
    defaults: { steps: 28, cfg: 6.0, width: 1024, height: 1024 },
    eta: '30s',
  },
]

// ─── Preset prompts ─────────────────────────────────────────────
// Each card on the page is one of these. The full text (the actual prompt
// sent to Gemini) shows up in the Modal when the user clicks Expand.
// Tone/accent drives the gradient colour on the card and modal header.
export const PRESETS = [
  {
    id: 'sharpen-deblur',
    name: 'Sharpen & Deblur',
    short: 'Removes motion blur and softness. Best for blurry faces and details.',
    accent: 'from-accent-emerald to-accent-cyan',
    border: 'border-accent-emerald/40',
    glow: 'shadow-accent-emerald/20',
    // Worded as a generic "fix blur" task — avoids identity-preservation
    // trigger words that make Gemini refuse with IMAGE_OTHER.
    prompt: `Sharpen and deblur this photo. Remove motion blur, focus blur, and softness. Improve clarity, edges, and fine details. Keep the same colors, composition, and scene. Do not stylize or change the look — just make it sharper and clearer.`,
  },
  {
    id: 'cinematic-upscale',
    name: 'Cinematic Upscale',
    short: 'Pristine ultra-HD cinematic version. Identity, pose, environment unchanged.',
    accent: 'from-accent-cyan via-sky-400 to-accent-cyan',
    border: 'border-accent-cyan/40',
    glow: 'shadow-accent-cyan/20',
    prompt: `Upgrade the uploaded image into a pristine, ultra-high-definition cinematic version while preserving the subject with absolute fidelity. The person's identity, facial anatomy, expression, body posture, clothing, accessories, environment, framing, and overall composition must remain completely unchanged. Do not modify, reinterpret, replace, or introduce any new visual elements. Reconstruct and refine micro-level details including precise facial contours, authentic skin texture with naturally visible pores, individually defined hair strands, sharp and lifelike eyes, and clean, well-resolved edges throughout the image. Enhance dynamic range, contrast, and dimensional depth using balanced, studio-quality cinematic lighting.`,
  },
  {
    id: 'sony-a1-portrait',
    name: 'Sony A1 Editorial',
    short: 'Re-renders as if shot on a Sony A1 + 85mm f/1.4. Background untouched.',
    accent: 'from-accent via-accent-rose to-accent-fuchsia',
    border: 'border-accent/40',
    glow: 'shadow-accent/20',
    prompt: `Enhance the portrait while strictly preserving the subject's identity with accurate facial geometry. Do not change their expression or face shape. Only allow subtle feature cleanup without altering who they are. Keep the exact same background from the reference image. No replacements, no changes, no new objects, no layout shifts. The environment must look identical. The image must be recreated as if it was shot on a Sony A1, using an 85mm f1.4 lens, at f1.6, ISO 100, 1/200 shutter speed, cinematic shallow depth of field, perfect facial focus, and an editorial-neutral color profile. This Sony A1 + 85mm f1.4 setup is mandatory. The final image must clearly look like premium full-frame Sony A1 quality.
Lighting must match the exact direction, angle, and mood of the reference photo. Upgrade the lighting into a cinematic, subject-focused style: soft directional light, warm highlights, cool shadows, deeper contrast, expanded dynamic range, micro-contrast boost, smooth gradations, and zero harsh shadows.
Maintain neutral premium color tone, cinematic contrast curve, natural saturation, real skin texture (not plastic), and subtle film grain. No fake glow, no runway lighting, no over smoothing. Render in 4K resolution, 10-bit color, cinematic editorial style, premium clarity, portrait crop, and keep the original environmental vibe untouched.
Re-render the subject with improved realism, depth, texture, and lighting while keeping identity and background fully preserved.
NEGATIVE INSTRUCTIONS:
No new background.
No background change.
No overly dramatic lighting.
No face morphing.
No fake glow.
No flat lighting.
No over-smooth skin.`,
  },
  {
    id: '4k-detail-recovery',
    name: '4K Detail Recovery',
    short: 'Recovers pores, hair, fabric weave at true-to-life realism. Zero stylization.',
    accent: 'from-accent-emerald via-teal-400 to-accent-cyan',
    border: 'border-accent-emerald/40',
    glow: 'shadow-accent-emerald/20',
    prompt: `Ultra-high-resolution 4K enhancement based strictly on the provided reference image. Absolute fidelity to original facial anatomy, proportions, and identity. Preserve expression, gaze, pose, camera angle, framing, and perspective with zero deviation. Clothing, hair, skin, and background elements must remain unchanged in structure, placement, and design.
Recover fine-grain detail with natural realism. Enhance pores, fine lines, hair strands, eyelashes, fabric weave, seams, and material edges without introducing stylization. Maintain original color science, white balance, and tonal relationships exactly as captured. Lighting direction, intensity, contrast, and shadow behavior must match the source image precisely, with only improved clarity and expanded dynamic range. No relighting, no reshaping. Remove any grain. Apply controlled sharpening and high-frequency detail reconstruction. Remove compression artifacts and noise while retaining authentic texture. No smoothing, no plastic skin, no artificial gloss. Facial features must remain consistent across the entire image with coherent anatomy and clean, stable edges.
Negative constraints: no warping, no facial drift, no added or missing anatomy, no altered hands, no distortions, no perspective shift, no text or graphics, no hallucinated detail, no stylized rendering. Output must read as a true-to-life, photorealistic upscale that matches the reference exactly, only clearer, sharper, and higher resolution.`,
  },
  {
    id: 'studio-cinematic-light',
    name: 'Studio Cinematic Light',
    short: 'Same composition. Adds balanced studio-quality cinematic lighting.',
    accent: 'from-accent-fuchsia via-pink-400 to-accent-rose',
    border: 'border-accent-fuchsia/40',
    glow: 'shadow-accent-fuchsia/20',
    prompt: `Upgrade the uploaded image into a pristine, ultra-high-definition cinematic version while preserving the subject with absolute fidelity. The person's identity, facial anatomy, expression, body posture, clothing, accessories, environment, framing, and overall composition must remain completely unchanged. Do not modify, reinterpret, replace, or introduce any new visual elements. Reconstruct and refine micro-level details including precise facial contours, authentic skin texture with naturally visible pores, individually defined hair strands, sharp and lifelike eyes, and clean, well-resolved edges throughout the image. Enhance dynamic range, contrast, and dimensional depth using balanced, studio-quality cinematic lighting.`,
  },
  {
    id: 'hong-kong-night',
    name: 'Hong Kong Night Cinema',
    short: 'Wong Kar-wai 1990s neon film aesthetic. Subject + composition unchanged.',
    accent: 'from-accent-rose via-accent-fuchsia to-indigo-500',
    border: 'border-accent-rose/40',
    glow: 'shadow-accent-rose/20',
    prompt: `Apply a Hong Kong movie aesthetic to the user uploaded image. Keep the subject exactly the same, unchanged identity, pose, proportions, and outfit. Add a cinematic Hong Kong film look inspired by 1990s Wong Kar-wai and modern HK street cinema: deep emerald and crimson color tones, strong neon reflections, lights, high contrast shadows, soft bloom around lights, slight motion blur on background edges, rich film grain, and subtle chromatic aberration. Lighting becomes moody and atmospheric with cool teal ambient mixed with warm-yellow practical lights. Keep composition and background structure the same but stylize it with the HK-film palette and texture. Add gentle haze, vignette, and a nostalgic melancholy mood. Ultra high resolution, cinematic, realistic.`,
  },
]

// What the photo side offers. Each goal is a family of workflows; its sample is
// a real job from the library.
export const GOALS = [
  { key: 'upscale', label: 'Upscale', button: 'Upscale photo',
    sample: { before: '/cards/image/bear.webp', after: '/cards/image/bear-x4.webp', tags: ['204 × 192', '816 × 768'], alt: 'A pink teddy bear, first blurry, then sharp', by: 'Real-ESRGAN' } },
  { key: 'img2img', label: 'Polish', button: 'Polish photo', ask: 'What should look better?', templates: ['Repair', 'Look and light'] },
  { key: 'edit', label: 'Edit', button: 'Edit photo', ask: 'What should change?', templates: ['Edit', 'Look and light'],
    sample: { before: '/cards/image/bear.webp', after: '/cards/image/bear-purple.webp', tags: ['Before', '"Change the bear to purple"'], alt: 'A pink teddy bear that turns purple', by: 'Flux Kontext' } },
]

// Real jobs from the library; their words are a little shorter here.
export const MADE = [
  { id: 'samurai', name: 'Samurai', w: 1344, h: 768, by: 'Flux Dev',
    text: 'lone samurai, mid-30s, weathered face, traditional samurai armor, katana at side, misty bamboo forest, abandoned shrine in distance, soft dawn light filtering through mist, 35mm anamorphic, subtle lens flare, muted green, misty grey, worn wood, golden light' },
  { id: 'surfer', name: 'Surfer', w: 1344, h: 768, by: 'Flux Dev',
    text: 'male surfer mid thirties, sun-bleached hair, bright blue short wetsuit, surfboard underfoot, calm ocean waters, large wave forming, sunny shore ahead, warm sunny light from the east, 70mm filmic, soft focus, warm grade, ocean blue, sunny yellow, sea foam white, sandy beige' },
  { id: 'mountain', name: 'Mountains', w: 1344, h: 768, by: 'SDXL',
    text: 'snowy mountain pass, slow moving mist, warm golden hour from the west, wolf pack, pine trees, rocky outcroppings, filmic grain, 70mm lens, slight lens flare, natural colors' },
  { id: 'runner', name: 'Runner', w: 1024, h: 1024, by: 'Flux Dev',
    text: 'a ninja street-runner character in a running pose, black tactical hood and mask, red sash belt, sleek dark uniform, twin daggers strapped to the back, low-poly 3D render, vibrant saturated colors, solid pure black background, soft rim lighting, single subject, sharp focus' },
]

// What the quick tab shows before the first picture. Made for this page with Flux
// Dev from exactly these words, not by the hosted models the tab itself asks.
export const QUICK = [
  { id: 'dragon', text: 'A majestic dragon in space' },
  { id: 'robot', text: 'Cute robot reading a book' },
  { id: 'fluid', text: 'Abstract colorful fluid art' },
  { id: 'tokyo', text: 'Cyberpunk Tokyo street' },
  { id: 'watercolor', text: 'Watercolor mountain landscape' },
].map((q) => ({ ...q, name: q.text, by: 'Flux Dev' }))

export const SHAPES = [
  { key: '1024x1024', label: 'Square', w: 1024, h: 1024 },
  { key: '1344x768', label: 'Wide', w: 1344, h: 768 },
  { key: '768x1344', label: 'Tall', w: 768, h: 1344 },
]
