// Draw a picture and see what the model takes it for, while you draw.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Eraser, Shuffle } from 'lucide-react'
import { Button } from '../../../../components/ui'
import { toRow } from '../../../models/convolutional-network/pad.js'
import { readTheme } from '../../../stage/theme.js'
import View from '../../../stage/View.jsx'
import Glyph from './Glyph'

const SIZE = 168, PEN = 21, HAND = 112 // points: the square, the pen, and how large a digit is before it is read
// A three, for the first look.
const THREE = [[[56, 44], [76, 32], [100, 34], [112, 50], [104, 70], [80, 80], [106, 88], [118, 108], [108, 130], [80, 138], [54, 126]]]

const ink = (g, lines, pen) => {
  g.clearRect(0, 0, SIZE, SIZE); g.strokeStyle = pen; g.lineWidth = PEN; g.lineCap = g.lineJoin = 'round'
  for (const line of lines) { g.beginPath(); line.forEach(([x, y]) => g.lineTo(x, y)); if (line.length === 1) g.lineTo(line[0][0] + 0.1, line[0][1]); g.stroke() }
}
// Small writing is enlarged for the model. The pen must not grow with it, or the holes of a 6 and an 8 close.
function even(lines) {
  const all = lines.flat(), xs = all.map(([x]) => x), ys = all.map(([, y]) => y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const by = Math.min(3, HAND / Math.max(x1 - x0, y1 - y0, 1))
  return lines.map((line) => line.map(([x, y]) => [SIZE / 2 + (x - (x0 + x1) / 2) * by, SIZE / 2 + (y - (y0 + y1) / 2) * by]))
}

export default function Pad({ model, got, data, names }) {
  const pad = useRef(null), lines = useRef(THREE), sample = useRef(true), pen = useRef(null), taken = useRef(null), hidden = useRef(null), busy = useRef(false), again = useRef(false)
  const [row, setRow] = useState(null), [answer, setAnswer] = useState(null), classes = data.classes

  const ask = useCallback(async (values) => {
    if (busy.current) { again.current = values; return }
    busy.current = true
    try {
      const { proba } = await got.run.predict(values, 1, { proba: true }), why = model.decided ? await got.run.decided(values) : null
      setAnswer({ proba: Array.from(proba), why })
    } catch { /* the next stroke asks again */ }
    busy.current = false
    if (again.current) { const next = again.current; again.current = null; ask(next) }
  }, [got, model])

  const paint = useCallback(() => {
    const el = pad.current
    if (!el) return
    const g = el.getContext('2d'), theme = readTheme(el), values = taken.current
    ink(g, lines.current, theme.css('ink1'))
    if (!values) return
    const [w, h] = data.picture, s = SIZE / Math.max(w, h)
    for (let i = 0; i < w * h; i++) { g.fillStyle = theme.css('ink1', values[i] / (data.most ?? 1)); g.fillRect((i % w) * s, Math.floor(i / w) * s, s + 0.5, s + 0.5) }
  }, [data])
  const read = useCallback(() => {
    if (taken.current) { setRow(taken.current); ask(taken.current); return }
    hidden.current ??= Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE })
    const g = hidden.current.getContext('2d', { willReadFrequently: true })
    ink(g, even(lines.current), '#000')
    const { data: px } = g.getImageData(0, 0, SIZE, SIZE), values = toRow(Float32Array.from({ length: SIZE * SIZE }, (_, i) => px[i * 4 + 3] / 255), SIZE, data.picture, data.most ?? 1)
    setRow(values)
    if (values) ask(values); else setAnswer(null)
  }, [ask, data])
  useEffect(() => { paint(); read(); window.addEventListener('themechange', paint); return () => window.removeEventListener('themechange', paint) }, [paint, read])

  const at = (e) => { const r = pad.current.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * SIZE, ((e.clientY - r.top) / r.height) * SIZE] }
  const down = (e) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    if (sample.current) { lines.current = []; taken.current = null; sample.current = false }
    pen.current = [at(e)]; lines.current = [...lines.current, pen.current]; paint(); read()
  }
  const move = (e) => { if (!pen.current) return; pen.current.push(at(e)); paint(); read() }
  const up = () => { pen.current = null }
  const wipe = () => { lines.current = []; taken.current = null; sample.current = false; paint(); setRow(null); setAnswer(null) }
  const take = () => { // a written one from the data: also the way for those who don't draw
    const r = Math.floor(Math.random() * data.n), values = Float64Array.from(data.X.subarray(r * data.d, r * data.d + data.d))
    lines.current = []; taken.current = values; sample.current = true; paint(); setRow(values); ask(values)
  }

  const best = answer?.proba.reduce((b, p, i, all) => (p > all[b] ? i : b), 0), sure = answer && answer.proba[best]
  return (
    <section className="ml-panel mlm-box mlm-pad" aria-label="Draw a digit">
      <div className="mlm-box-top"><h3 className="text-h3">Draw a digit</h3><p>Draw it upright, higher than it is wide. The model answers while you draw, and sees only {data.picture[0]} × {data.picture[1]} points.</p></div>
      <div className="mlm-pad-row">
        <div>
          <canvas ref={pad} width={SIZE} height={SIZE} className="mlm-pad-ink" role="img" aria-label="Your drawing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
          <div className="mlm-hands"><Button size="large" icon={<Eraser size={18} aria-hidden />} onClick={wipe}>Wipe</Button><Button size="large" variant="subtle" icon={<Shuffle size={17} aria-hidden />} onClick={take}>From the data</Button></div>
        </div>
        <div className="mlm-pad-seen">
          <figure><figcaption className="ml-small">What the model gets</figcaption>{row ? <Glyph values={row} size={data.picture} most={data.most ?? 1} label={`The drawing as ${data.picture[0]} × ${data.picture[1]} points`} /> : <i className="mlm-glyph" />}</figure>
          {model.decided && <figure><figcaption className="ml-small">What speaks for and against</figcaption><div className="mlm-glyph">{answer?.why && <View id="matrix" small view={{ rows: data.picture[1], cols: data.picture[0], values: Float32Array.from(answer.why), tone: 'two-sided' }} />}</div></figure>}
        </div>
        <div className="mlm-pad-says">
          <p role="status">{answer ? <>It reads <b>{classes[best]}</b>{sure > 0.995 ? ', and is sure.' : `, with ${Math.round(sure * 100)}% certainty.`}</> : 'Draw in the square.'}</p>
          <View id="bars" high="auto" names={names} view={{ items: classes.map((label, i) => ({ label, value: Math.round((answer?.proba[i] ?? 0) * 1000) / 1000, tone: answer && i === best ? 'main' : 'quiet' })), limit: 1 }} />
        </div>
      </div>
    </section>
  )
}
