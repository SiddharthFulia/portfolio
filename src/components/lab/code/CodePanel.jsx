// The code of a lab demo for one framework: its files, coloured, with numbers that
// are not copied. The texts of a demo load with the first look at them (labCode).
//
// A part can be taken too: mark it as usual, press a line number (Shift for a
// range), or Shift and the arrow keys. The copy button then takes that part.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DownloadOutlined } from '@ant-design/icons'
import { WrapText } from 'lucide-react'
import { Button } from '../../ui'
import CategoryRail from '../../redesign/ui/CategoryRail'
import CopyButton from '../CopyButton'
import { countCopy } from '../../../api/lab'
import { KITS, LICENCE, kitsOf } from '../../../data/labKits'
import { compose } from '../../../data/labCode/fill'
import { saveBlob } from '../../../lib/saveFile'
import { still } from '../../redesign/motion'
import { colour } from './colour'
import { placeOf } from './place'
import { useChosen } from './settings'
import './code.css'

const PACKS = import.meta.glob('../../../data/labCode/*/index.js')
const loaded = new Map()
const load = (id) => {
  if (!loaded.has(id)) loaded.set(id, PACKS[`../../../data/labCode/${id}/index.js`]().catch((e) => { loaded.delete(id); throw e }))
  return loaded.get(id)
}

function usePack(id) {
  const [state, setState] = useState({})
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    let here = true
    load(id).then((pack) => here && setState({ id, pack }), () => here && setState({ id, failed: true }))
    return () => { here = false }
  }, [id, turn])
  return { ...(state.id === id ? state : {}), again: () => { setState({}); setTurn((t) => t + 1) } }
}

const Line = memo(function Line({ tokens, fresh }) {
  const lead = tokens[0]?.[1].match(/^ */)[0].length ?? 0
  return (
    <span className='lc-line' data-fresh={fresh || undefined} style={lead ? { '--lead': lead } : undefined}>
      {tokens.map(([kind, text], i) => (kind ? <span key={i} data-t={kind}>{text}</span> : text))}{'\n'}
    </span>
  )
}, (a, b) => a.fresh === b.fresh && a.tokens.length === b.tokens.length && a.tokens.every(([kind, text], i) => kind === b.tokens[i][0] && text === b.tokens[i][1]))

const linesOf = (box) => box.firstElementChild.children
const lineAt = (node) => (node.nodeType === 1 ? node : node.parentElement)?.closest('.lc-line')
/** What is marked inside the box, without the numbers. */
const markedIn = (box) => {
  const s = window.getSelection()
  if (!s.rangeCount || s.isCollapsed || !box?.contains(s.anchorNode) || !box.contains(s.focusNode)) return ''
  return s.getRangeAt(0).cloneContents().textContent
}
const markLines = (box, from, to) => {
  const lines = linesOf(box)
  const [first, last] = [lines[Math.min(from, to)], lines[Math.max(from, to)]]
  if (!first || !last) return
  // The start stays where it was: Shift goes on from there.
  if (from <= to) window.getSelection().setBaseAndExtent(first, 0, last, last.childNodes.length)
  else window.getSelection().setBaseAndExtent(last, last.childNodes.length, first, 0)
}

/** The code itself, with everything about marking a part of it. was: the text before a slider changed it. */
function CodeBox({ file, was, wrap, label, onPart, tabs, ...rest }) {
  const box = useRef(null)
  const from = useRef(null) // the line a range of lines began at
  const lines = useMemo(() => colour(file.text, file.ext), [file.text, file.ext])

  // Lines that a slider has just changed light up, and come into view.
  const before = useRef({})
  const fresh = useMemo(() => {
    const { path, lines, turn = 0 } = before.current
    const old = path === file.path ? lines : was?.split('\n')
    const now = file.text.split('\n')
    before.current = { path: file.path, lines: now, turn: turn + 1 }
    if (old?.length !== now.length) return new Set()
    return new Set(now.flatMap((l, i) => (l === old[i] ? [] : [i])))
  }, [file.path, file.text, was])
  useLayoutEffect(() => { box.current.scrollTo(0, 0) }, [file.path])
  useLayoutEffect(() => {
    const [first] = fresh
    const el = first !== undefined && linesOf(box.current)[first]
    if (!el) return
    const { scrollTop, clientHeight } = box.current
    if (el.offsetTop < scrollTop || el.offsetTop > scrollTop + clientHeight - 48) box.current.scrollTo({ top: el.offsetTop - clientHeight / 2, behavior: still() ? 'auto' : 'smooth' })
  }, [fresh])

  useEffect(() => {
    const look = () => onPart(markedIn(box.current))
    document.addEventListener('selectionchange', look)
    return () => { document.removeEventListener('selectionchange', look); onPart('') }
  }, [onPart])

  const onPointerDown = (e) => {
    const line = lineAt(e.target)
    const gutter = parseFloat(getComputedStyle(box.current).getPropertyValue('--gutter'))
    if (!line || e.clientX - box.current.getBoundingClientRect().left > gutter) { from.current = null; return }
    e.preventDefault()
    const at = [...linesOf(box.current)].indexOf(line)
    // A finger has no Shift: the second number it presses ends the range.
    const goesOn = from.current !== null && (e.shiftKey || e.pointerType === 'touch') && markedIn(box.current)
    if (!goesOn) from.current = at
    markLines(box.current, from.current, at)
    box.current.focus({ preventScroll: true })
  }

  const onKeyDown = (e) => {
    const all = linesOf(box.current)
    if ((e.ctrlKey || e.metaKey) && e.key === 'a') { e.preventDefault(); from.current = 0; markLines(box.current, 0, all.length - 1); return }
    if (e.key === 'Escape' && markedIn(box.current)) { e.stopPropagation(); window.getSelection().removeAllRanges(); return }
    if (!e.shiftKey || !/^Arrow(Up|Down)$/.test(e.key)) return
    e.preventDefault()
    const index = (el) => [...all].indexOf(el)
    const s = window.getSelection()
    let to
    if (markedIn(box.current) && from.current !== null) to = index(lineAt(s.focusNode)) + (e.key === 'ArrowDown' ? 1 : -1)
    else to = from.current = [...all].findIndex((el) => el.offsetTop >= box.current.scrollTop)
    to = Math.max(0, Math.min(all.length - 1, to))
    markLines(box.current, from.current, to)
    all[to].scrollIntoView({ block: 'nearest' })
  }

  return (
    <pre
      {...rest}
      ref={box} tabIndex={0} role={tabs ? 'tabpanel' : 'region'} aria-label={label} data-lenis-prevent
      data-wrap={wrap || undefined} className='lc-code' style={{ '--digits': String(lines.length).length }}
      onPointerDown={onPointerDown} onKeyDown={onKeyDown}
      onCopy={(e) => { const part = markedIn(box.current); if (part) { e.preventDefault(); e.clipboardData.setData('text/plain', part) } }}
    >
      <code>{lines.map((tokens, i) => <Line key={fresh.has(i) ? `${i} ${before.current.turn}` : i} tokens={tokens} fresh={fresh.has(i)} />)}</code>
    </pre>
  )
}

export default function CodePanel({ demo, kit, onKit, settings, className = '' }) {
  const { pack, failed, again } = usePack(demo.id)
  const chosen = useChosen(settings)
  const [open, setOpen] = useState(0)
  const [part, setPart] = useState('')
  const [wrap, setWrap] = useState(() => window.matchMedia('(max-width: 639px)').matches)
  useEffect(() => { setOpen(0) }, [kit])

  const files = useMemo(() => pack && compose(pack.demo, (path) => pack.texts[`./${path}`], kit, chosen), [pack, kit, chosen])
  const file = files?.[open] ?? files?.[0]

  // A setting that stands in another file than the open one brings that file up.
  const before = useRef({})
  const [was, setWas] = useState(null)
  useEffect(() => {
    const old = before.current
    before.current = { kit, files }
    if (!files || !old.files || old.kit !== kit || old.files === files) return
    const changed = files.map((f, i) => f.path === old.files[i]?.path && f.text !== old.files[i].text)
    const i = changed.indexOf(true)
    if (i >= 0 && !changed[open]) { setWas(old.files[i]); setOpen(i) }
  }, [files, kit, open])
  const { name: kitName } = KITS.find((k) => k.id === kit)
  const kits = KITS.filter((k) => kitsOf(demo.id).includes(k.id)).map((k) => ({ key: k.id, label: k.short ?? k.name, name: k.name }))
  const taken = () => countCopy(demo.id, kit)

  const download = async () => {
    if (files.length === 1) saveBlob(new Blob([file.text], { type: 'text/plain;charset=utf-8' }), file.name)
    else {
      const { strToU8, zipSync } = await import('fflate')
      saveBlob(new Blob([zipSync(Object.fromEntries(files.map((f) => [f.name, strToU8(f.text)])))], { type: 'application/zip' }), `${demo.id}-${kit}.zip`)
    }
    taken()
  }

  const rows = part.replace(/\n$/, '').split('\n').length
  const place = files && placeOf(kit, pack.demo, files)
  const needs = files && (pack.demo.needs?.[kit] ?? (kit === 'tailwind' ? 'Tailwind CSS 3.4 or 4' : null))
  const own = files && Object.keys(pack.demo.values ?? {}).some((name) => name in chosen && JSON.stringify(chosen[name]) !== JSON.stringify(pack.demo.values[name]))

  return (
    <section aria-label={`Code of ${demo.title}`} className={`lc ${className}`}>
      <CategoryRail small label='Framework' value={kit} onChange={onKit} options={kits} />
      <div className='lc-bar'>
        {files?.length > 1
          ? <CategoryRail small kind='tabs' panelId='lab-code-file' label='Files' value={file.name} onChange={(name) => { setWas(null); setOpen(files.findIndex((f) => f.name === name)) }} options={files.map((f) => ({ key: f.name, label: f.name }))} className='min-w-0' />
          : <p className='min-w-0 break-all font-mono text-sm text-ink-2'>{file?.name}</p>}
        <div className='lc-acts'>
          <Button variant='subtle' className='!min-h-[44px] !w-11 !px-0' aria-pressed={wrap} aria-label='Wrap long lines' title='Wrap long lines' icon={<WrapText size={18} aria-hidden />} onClick={() => setWrap((w) => !w)} />
          <Button variant='subtle' className='!min-h-[44px] !w-11 !px-0' disabled={!files} aria-label={files?.length > 1 ? 'Download all files as a zip' : 'Download the file'} title={files?.length > 1 ? 'Download all files as a zip' : 'Download the file'} icon={<DownloadOutlined aria-hidden />} onClick={download} />
          <CopyButton
            variant='primary' className='lc-copy !min-h-[44px]' disabled={!files}
            label={!part ? 'Copy code' : rows > 1 ? `Copy ${rows} lines` : 'Copy this part'}
            getText={() => part.replace(/\n$/, '') || file.text}
            onMouseDown={(e) => e.preventDefault()} onCopied={taken}
          />
        </div>
      </div>

      {failed ? (
        <div role='alert' className='lc-code grid place-content-center gap-4 text-center font-sans'>
          <p className='text-ink-1'>The code did not load.</p>
          <Button className='!min-h-[44px]' onClick={again}>Try again</Button>
        </div>
      ) : file ? (
        <CodeBox id='lab-code-file' tabs={files.length > 1} file={file} was={was?.path === file.path ? was.text : undefined} wrap={wrap} label={`${file.name}, ${kitName}`} onPart={setPart} />
      ) : <div role='status' aria-label='Loading the code' className='lc-code lc-wait' />}

      {place && (
        <div className='lc-foot'>
          <p>{place.say}{own && <span className='text-ink-1'> Your settings from the demo are in it.</span>}</p>
          {place.lines.length > 0 && <pre tabIndex={0} aria-label='How to use it' data-lenis-prevent className='lc-use'>{place.lines.join('\n')}</pre>}
          {needs && <p>Needs {needs}.</p>}
          {LICENCE && <p>{LICENCE}</p>}
        </div>
      )}
    </section>
  )
}
