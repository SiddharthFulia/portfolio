// Meme Generator: the editor first, all templates below it.
//
// Rendering is client-side via <canvas>: we paint the template image
// onto a <canvas>, stroke Impact-style text with a black outline for
// legibility, then export as a PNG data-URL. No server round-trip, so
// custom captions are private — nothing hits imgflip.
//
// The template list comes from api.imgflip.com/get_memes via the sid-be
// proxy; 100 stable slugs, sorted by popularity.

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { message } from 'antd'
import { AutoLoad, Bone, Button, OutsidePicture, useAutoLoad, useReveal } from '../ui'
import { play } from '../redesign/motion'
import { Field, Notice, SearchField, SectionHeader, Stage, StageWait, fieldClass } from '../science/ModuleShell'
import Tile from './Tile'
import { DrawnMeme, rayHue } from './drawn'
import { fetchMemes } from '../../api/nasa'

// Render a captioned meme onto a <canvas> at native resolution.
// - Impact-style font with strong black stroke → readable on any bg.
// - Auto-wrap: split words, greedily fill lines, cap at 4 lines.
// - Font size scales to canvas width so short templates read the same
//   as tall ones.
// - Without a picture (img is null) the words stand on rays, in its shape.
function drawMeme(canvas, img, template, top, bottom) {
  const ctx = canvas.getContext('2d')
  canvas.width = img?.naturalWidth || template.width || 600
  canvas.height = img?.naturalHeight || template.height || 450
  if (img) ctx.drawImage(img, 0, 0)
  else {
    const hue = rayHue(template.name)
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = `hsl(${hue} 54% ${i % 2 ? 34 : 42}%)`
      ctx.beginPath()
      ctx.moveTo(canvas.width / 2, canvas.height * 0.54)
      ctx.arc(canvas.width / 2, canvas.height * 0.54, canvas.width + canvas.height, (i * Math.PI) / 12, ((i + 1.02) * Math.PI) / 12)
      ctx.fill()
    }
  }

  const fontSize = Math.max(28, Math.round(canvas.width * 0.075))
  ctx.font = `900 ${fontSize}px Impact, "Anton", "Arial Black", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#000'
  ctx.lineWidth = Math.max(3, Math.round(fontSize * 0.16))
  ctx.lineJoin = 'round'

  const wrap = (text, maxWidth) => {
    if (!text) return []
    const words = text.split(/\s+/)
    const lines = []
    let cur = ''
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur); cur = w
      } else {
        cur = test
      }
    }
    if (cur) lines.push(cur)
    return lines.slice(0, 4)
  }

  const maxWidth = canvas.width * 0.9
  const paint = (text, yStart) => {
    const lines = wrap((text || '').toUpperCase(), maxWidth)
    lines.forEach((line, i) => {
      const y = yStart + i * fontSize * 1.05
      ctx.strokeText(line, canvas.width / 2, y)
      ctx.fillText(line, canvas.width / 2, y)
    })
  }

  paint(top, canvas.height * 0.03)
  const bottomLines = wrap((bottom || '').toUpperCase(), maxWidth)
  const bottomY = canvas.height - bottomLines.length * fontSize * 1.05 - canvas.height * 0.03
  paint(bottom, bottomY)
}

const loadMemes = async ({ signal }) => {
  const { data, error } = await fetchMemes({}, { signal })
  return data?.data?.memes ? { items: data.data.memes, done: true } : { error: error || 'No templates' }
}

const MemeGenerator = () => {
  const feed = useAutoLoad({ key: 'templates', load: loadMemes })
  const memes = feed.items
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState(null)
  const selected = picked || memes[0]
  const [topText, setTopText] = useState('')
  const [bottomText, setBottomText] = useState('')
  const [pic, setPic] = useState({}) // { url, up } once it is here, or once it is clear that it will not come soon
  const came = pic.url === selected?.url ? pic.up : null

  const stage = useRef(null)
  const imgRef = useRef(null)
  const canvasRef = useRef(null)

  const filtered = useMemo(() => (search
    ? memes.filter(m => m.name.toLowerCase().includes(search.toLowerCase()))
    : memes), [memes, search])
  const shown = useReveal(filtered, { key: search, from: feed })

  // Re-render the meme canvas whenever text or template changes.
  const render = useCallback(() => {
    if (!selected || !imgRef.current || !canvasRef.current) return
    drawMeme(canvasRef.current, came ? imgRef.current : null, selected, topText, bottomText)
  }, [selected, came, topText, bottomText])

  useEffect(() => { render() }, [render])
  const url = selected?.url
  useEffect(() => {
    const late = setTimeout(() => setPic((now) => (now.url === url ? now : { url, up: false })), 5000)
    return () => clearTimeout(late)
  }, [url])

  const choose = (m) => {
    setPicked(m)
    stage.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  const download = () => {
    if (!canvasRef.current) return
    // The picture is taken: a short flash on the finished meme.
    play(canvasRef.current, [{ filter: 'brightness(2.4)' }, { filter: 'brightness(1)' }], { duration: 420, easing: 'ease-out' })
    canvasRef.current.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${(selected?.name || 'meme').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(selected.url)
      message.success('Link copied')
    } catch {
      message.error('Could not copy')
    }
  }

  const guide = 'pointer-events-none absolute inset-x-0 text-center text-[clamp(1.25rem,4vw,2.25rem)] font-black uppercase tracking-tight text-white/60 [text-shadow:0_2px_8px_#000]'

  return (
    <div className="space-y-10">
      {(selected || feed.busy) && (
        <div ref={stage} className="scroll-mt-24">
          <Stage label="Your meme" className={selected ? '' : 'min-h-[26rem]'}>
            {selected ? (
              <div className="grid lg:grid-cols-[minmax(0,1.35fr)_minmax(20rem,1fr)]">
                <div className="flex min-h-[18rem] items-center justify-center bg-black/60 p-4 sm:min-h-[26rem] sm:p-8">
                  {/* Hidden source image, drawn onto the canvas; crossOrigin so
                      the result can be saved. */}
                  <img key={url} ref={imgRef} src={url} alt="" crossOrigin="anonymous" onLoad={() => setPic({ url, up: true })} onError={() => setPic({ url, up: false })} className="hidden" />
                  <div className="relative">
                    <canvas ref={canvasRef} role="img" aria-label={[selected.name, topText, bottomText].filter(Boolean).join('. ')} className="block h-auto max-h-[62dvh] max-w-full rounded-lg" />
                    {!topText && <span aria-hidden className={`${guide} top-[5%]`}>Your top line</span>}
                    {!bottomText && <span aria-hidden className={`${guide} bottom-[5%]`}>Your bottom line</span>}
                    {came === false && !topText && !bottomText && <p role="status" className="absolute left-1/2 top-1/2 w-[min(86%,20rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-black/75 px-5 py-3 text-center text-body text-white">The picture does not come through. Your words work without it.</p>}
                  </div>
                </div>
                <div className="flex flex-col justify-center gap-5 p-6 sm:p-10">
                  <h2 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-ink-1 sm:text-[2rem]">{selected.name}</h2>
                  <Field label="Top"><input className={fieldClass} value={topText} onChange={(e) => setTopText(e.target.value)} maxLength={120} placeholder="So you tested it" /></Field>
                  <Field label="Bottom"><input className={fieldClass} value={bottomText} onChange={(e) => setBottomText(e.target.value)} maxLength={120} placeholder="On your machine?" /></Field>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Button variant="primary" className="min-h-[48px] !rounded-full !px-6 !font-semibold" disabled={came === null} onClick={download}>Download the picture</Button>
                    <Button variant="secondary" className="min-h-[48px] !rounded-full !px-6" onClick={copyLink}>Copy template link</Button>
                  </div>
                </div>
              </div>
            ) : <StageWait>Fetching the templates</StageWait>}
          </Stage>
        </div>
      )}

      <section>
        <SectionHeader>Pick a picture</SectionHeader>
        <SearchField value={search} onChange={setSearch} label="Search templates" placeholder="Drake, cat, button" className="mb-5" />
        <AutoLoad
          feed={shown} how="photo" unit={['template', 'templates']}
          layout="masonry" className="gap-3 [--cols:2] sm:gap-4 sm:[--cols:3] lg:[--cols:4]"
          skeleton={<><Bone className="aspect-[4/3] w-full !rounded-none" /><div className="p-4"><Bone className="h-4 w-3/4" /></div></>}
          empty={<Notice title={`No template called "${search}"`} action="Show all templates" onAction={() => setSearch('')} />}
        >
          {shown.items.map(m => (
            <Tile key={m.id} onClick={() => choose(m)} aria-pressed={selected?.id === m.id} className={selected?.id === m.id ? 'outline outline-2 -outline-offset-2 outline-accent' : ''}>
              <span className="block overflow-hidden"><OutsidePicture src={m.url} width={m.width} height={m.height} loading="lazy" className="w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105" fallback={<DrawnMeme name={m.name} />} /></span>
              <span className="block break-words px-4 py-3 text-body font-medium leading-snug text-ink-1">{m.name}</span>
            </Tile>
          ))}
        </AutoLoad>
      </section>
    </div>
  )
}

export default MemeGenerator
