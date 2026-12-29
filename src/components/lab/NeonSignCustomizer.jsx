// Customize & Export panel for the Neon Sign demo (pure CSS).
// Live preview + generated React / HTML / CSS-only code from the
// current text, color, glow and flicker values.

import { useMemo, useState } from 'react'
import { Slider } from '../ui'
import { CustomizerShell, Field, SwatchRow, hexToRgba } from './CodeExportPanel'

const COLORS = [
  { name: 'Cyan',    value: '#22d3ee' },
  { name: 'Pink',    value: '#ff32a0' },
  { name: 'Amber',   value: '#f59e0b' },
  { name: 'Violet',  value: '#a78bfa' },
  { name: 'Emerald', value: '#34d399' },
]

const sanitize = (s) => s.replace(/[`$\\<>{}]/g, '').slice(0, 24)

const glowShadow = (color, g) => [
  `0 0 ${Math.round(7 * g)}px ${color}`,
  `0 0 ${Math.round(12 * g)}px ${color}`,
  `0 0 ${Math.round(24 * g)}px ${color}`,
  `0 0 ${Math.round(48 * g)}px ${hexToRgba(color, 0.8)}`,
  `0 0 ${Math.round(90 * g)}px ${hexToRgba(color, 0.55)}`,
].join(', ')

const genCss = ({ color, glow, flicker }) => `.neon-sign {
  display: inline-block;
  font-family: 'Pacifico', cursive;
  font-size: 64px;
  line-height: 1.2;
  color: #fffdfa;
  text-shadow: ${glowShadow(color, glow)};
  animation: neon-flicker ${flicker}s linear infinite;
}

@keyframes neon-flicker {
  0%, 18%, 21%, 24%, 55%, 57%, 100% {
    opacity: 1;
    text-shadow: ${glowShadow(color, glow)};
  }
  19%, 22%, 56% {
    opacity: 0.4;
    text-shadow: none;
  }
}`

const genHtml = (p) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Neon Sign</title>
<link href="https://fonts.googleapis.com/css2?family=Pacifico&display=swap" rel="stylesheet" />
<style>
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #0a0a0e;
}
${genCss(p)}
</style>
</head>
<body>
<span class="neon-sign">${p.text}</span>
</body>
</html>`

const genReact = (p) => `const NEON_CSS = \`
${genCss(p)}
\`

export default function NeonSign() {
  return (
    <div style={{ minHeight: 320, display: 'grid', placeItems: 'center', background: '#0a0a0e', borderRadius: 16 }}>
      <link href="https://fonts.googleapis.com/css2?family=Pacifico&display=swap" rel="stylesheet" />
      <span className="neon-sign">${p.text}</span>
      <style>{NEON_CSS}</style>
    </div>
  )
}`

const NeonSignCustomizer = () => {
  const [text, setText] = useState('OPEN LATE')
  const [color, setColor] = useState('#22d3ee')
  const [glow, setGlow] = useState(1)
  const [flicker, setFlicker] = useState(3)

  const params = { text: sanitize(text) || 'NEON', color, glow, flicker }

  const files = useMemo(() => ([
    { id: 'react', label: 'React', filename: 'NeonSign.jsx', code: genReact(params) },
    { id: 'html',  label: 'HTML + CSS', filename: 'neon-sign.html', code: genHtml(params) },
    { id: 'css',   label: 'CSS only', filename: 'neon-sign.css', code: genCss(params) },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ]), [params.text, color, glow, flicker])

  return (
    <CustomizerShell
      preview={
        <div className='relative flex h-full min-h-[240px] items-center justify-center overflow-hidden rounded-[12px] border border-line bg-[#0a0a0e] px-4'>
          <span
            className='text-center'
            style={{
              fontFamily: "'Pacifico', 'Segoe Script', cursive",
              fontSize: 'clamp(26px, 6vw, 44px)',
              lineHeight: 1.3,
              color: '#fffdfa',
              textShadow: glowShadow(color, glow),
              animation: `lab-neon-flicker ${flicker}s linear infinite`,
            }}
          >
            {params.text}
          </span>
          <style>{`
            @import url('https://fonts.googleapis.com/css2?family=Pacifico&display=swap');
            @keyframes lab-neon-flicker {
              0%, 18%, 21%, 24%, 55%, 57%, 100% { opacity: 1; text-shadow: ${glowShadow(color, glow)}; }
              19%, 22%, 56% { opacity: 0.4; text-shadow: none; }
            }
            @media (prefers-reduced-motion: reduce) {
              .lab-neon-preview, [style*="lab-neon-flicker"] { animation: none !important; }
            }
          `}</style>
        </div>
      }
      controls={
        <>
          <Field label='Sign text' value={`${params.text.length}/24`}>
            <input
              type='text'
              value={text}
              maxLength={24}
              onChange={(e) => setText(e.target.value)}
              placeholder='OPEN LATE'
              className='w-full min-h-[44px] px-4 rounded-full bg-surface-2 border border-line text-ink-1 placeholder:text-ink-3 focus:outline-none focus:border-accent/60 transition-colors text-sm font-mono'
            />
          </Field>
          <SwatchRow label='Neon color' options={COLORS} value={color} onChange={setColor} />
          <Field label='Glow intensity' value={`${glow.toFixed(1)}×`}>
            <Slider accent='amber' min={0.4} max={2} step={0.1} value={glow} onChange={setGlow} />
          </Field>
          <Field label='Flicker cycle' value={`${flicker}s`}>
            <Slider accent='rose' min={1} max={8} step={1} value={flicker} onChange={setFlicker} />
          </Field>
        </>
      }
      files={files}
      note='Zero-JS effect — the CSS-only tab is all you need. The flicker is a single keyframe animation.'
    />
  )
}

export default NeonSignCustomizer
