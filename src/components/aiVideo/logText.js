import { unparsed } from '../../lib/plainError'

// Worker log lines start with a sign for their kind. The sign sets the colour
// and is not shown.
const TONES = [
  [/^✗/, 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]'],
  [/^(🎬|✓|✅)/u, 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]'],
  [/^(⚡|→|↑)/u, 'text-accent'],
  [/^(⏱|sampler)/u, 'text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]'],
]
export const logTone = (text) => TONES.find(([sign]) => sign.test(text))?.[1] || 'text-ink-2'

const SIGNS = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]|[✓✗✔✘]|^\s*[→↑↓]/gu
export const plainLog = (text) => unparsed(String(text || '')).replace(SIGNS, '').replace(/\s{2,}/g, ' ').trim()
