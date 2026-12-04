// Customize & Export panel for the Morphing Blob demo (pure CSS).
// Live preview + generated React / HTML / CSS-only code from the
// current gradient colors, size and morph speed.

import { useMemo, useState } from 'react'
import { Slider } from '../ui'
import { CustomizerShell, Field, SwatchRow, hexToRgba } from './CodeExportPanel'

const COLOR_PAIRS = [
  { name: 'Aurora',  value: 'aurora',  a: '#f59e0b', b: '#ec4899' },
  { name: 'Ocean',   value: 'ocean',   a: '#22d3ee', b: '#6366f1' },
  { name: 'Orchid',  value: 'orchid',  a: '#d946ef', b: '#8b5cf6' },
  { name: 'Forest',  value: 'forest',  a: '#34d399', b: '#0ea5e9' },
  { name: 'Ember',   value: 'ember',   a: '#f97316', b: '#e11d48' },
]

const PAIR_OPTIONS = COLOR_PAIRS.map(p => ({
  name: p.name,
  value: p.value,
  swatch: `linear-gradient(135deg, ${p.a}, ${p.b})`,
}))

const genCss = ({ a, b, size, speed }) => `.blob {
  width: ${size}px;
  height: ${size}px;
  background: linear-gradient(135deg, ${a}, ${b});
  border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%;
  box-shadow: 0 0 ${Math.round(size * 0.35)}px ${hexToRgba(a, 0.35)};
  animation: blob-morph ${speed}s ease-in-out infinite;
}

@keyframes blob-morph {
  0%, 100% { border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%; }
  25% { border-radius: 70% 30% 46% 54% / 30% 29% 71% 70%; }
  50% { border-radius: 33% 67% 58% 42% / 63% 68% 32% 37%; }
  75% { border-radius: 55% 45% 32% 68% / 38% 52% 48% 62%; }
}`

const genHtml = (p) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Morphing Blob</title>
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
<div class="blob"></div>
</body>
</html>`

const genReact = (p) => `const BLOB_CSS = \`
${genCss(p)}
\`

export default function MorphingBlob() {
  return (
    <div style={{ minHeight: ${p.size + 80}, display: 'grid', placeItems: 'center', background: '#0a0a0e', borderRadius: 16 }}>
      <div className="blob" />
      <style>{BLOB_CSS}</style>
    </div>
  )
}`

const BlobCustomizer = () => {
  const [pairId, setPairId] = useState('aurora')
  const [size, setSize] = useState(180)
  const [speed, setSpeed] = useState(8)

  const pair = COLOR_PAIRS.find(p => p.value === pairId) || COLOR_PAIRS[0]
  const params = { a: pair.a, b: pair.b, size, speed }

  const files = useMemo(() => ([
    { id: 'react', label: 'React', filename: 'MorphingBlob.jsx', code: genReact(params) },
    { id: 'html',  label: 'HTML + CSS', filename: 'morphing-blob.html', code: genHtml(params) },
    { id: 'css',   label: 'CSS only', filename: 'morphing-blob.css', code: genCss(params) },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ]), [pairId, size, speed])

  const previewSize = Math.min(size, 200)

  return (
    <CustomizerShell
      preview={
        <div className='relative flex h-full min-h-[260px] items-center justify-center overflow-hidden rounded-[12px] border border-line bg-[#0a0a0e]'>
          <div
            className='lab-blob-preview'
            style={{
              width: previewSize,
              height: previewSize,
              background: `linear-gradient(135deg, ${pair.a}, ${pair.b})`,
              borderRadius: '42% 58% 70% 30% / 45% 45% 55% 55%',
              boxShadow: `0 0 ${Math.round(previewSize * 0.35)}px ${hexToRgba(pair.a, 0.35)}`,
              animation: `lab-blob-morph ${speed}s ease-in-out infinite`,
            }}
          />
          <style>{`
            @keyframes lab-blob-morph {
              0%, 100% { border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%; }
              25% { border-radius: 70% 30% 46% 54% / 30% 29% 71% 70%; }
              50% { border-radius: 33% 67% 58% 42% / 63% 68% 32% 37%; }
              75% { border-radius: 55% 45% 32% 68% / 38% 52% 48% 62%; }
            }
            @media (prefers-reduced-motion: reduce) {
              .lab-blob-preview { animation: none !important; }
            }
          `}</style>
        </div>
      }
      controls={
        <>
          <SwatchRow label='Gradient' options={PAIR_OPTIONS} value={pairId} onChange={setPairId} />
          <Field label='Size' value={`${size}px`}>
            <Slider accent='fuchsia' min={120} max={260} step={10} value={size} onChange={setSize} />
          </Field>
          <Field label='Morph cycle' value={`${speed}s`}>
            <Slider accent='violet' min={3} max={16} step={1} value={speed} onChange={setSpeed} />
          </Field>
        </>
      }
      files={files}
      note='Pure CSS — one element, four border-radius keyframes. Drop the CSS-only tab straight into any stylesheet.'
    />
  )
}

export default BlobCustomizer
