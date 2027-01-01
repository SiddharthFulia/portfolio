// A row of numbers as the small picture it stands for.
import { useEffect, useRef } from 'react'
import { readTheme } from '../../../stage/theme.js'

/** Paints `values` (w × h, 0 to most) into a canvas with one dot for each of them. */
export function paintGlyph(el, values, [w, h], most, from = 0) {
  const g = el.getContext('2d'), theme = readTheme(el), [r, v, b] = theme.ink1, img = (el.width = w, el.height = h, g.createImageData(w, h))
  for (let i = 0; i < w * h; i++) { const a = Math.min(1, Math.max(0, values[from + i] / most)); img.data.set([r, v, b, Math.round(a * 255)], i * 4) }
  g.putImageData(img, 0, 0)
}
export default function Glyph({ values, size, most, label }) {
  const box = useRef(null)
  useEffect(() => {
    if (!values) return undefined
    const put = () => box.current && paintGlyph(box.current, values, size, most)
    put(); window.addEventListener('themechange', put)
    return () => window.removeEventListener('themechange', put)
  }, [values, size, most])
  return <canvas ref={box} className="mlm-glyph" role="img" aria-label={label} style={{ aspectRatio: `${size[0]} / ${size[1]}` }} />
}
