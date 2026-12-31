import { useEffect, useMemo, useRef, useState } from 'react'
import { Link2, Play, X } from 'lucide-react'
import { Button } from '../../../components/ui'
import Mini from './Mini'
import { encode, fault, parse } from './engine'

const SIGNS = [['#', 'wall'], ['.', 'place'], ['$', 'crate'], ['@', 'worker'], ['*', 'crate on a place'], ['+', 'worker on a place'], ['space', 'floor']]
const linkTo = (text) => { const u = new URL(window.location.href); u.searchParams.set('lvl', encode(text)); return u.toString() }

// A level written with signs, with its picture beside it. `text` belongs to the
// page, so nothing is lost when the editor closes.
export default function Editor({ text, onText, onPlay, onClose }) {
  const [says, setSays] = useState(null) // { text, link }
  const level = useMemo(() => parse(text), [text]), wrong = fault(level)
  const field = useRef(null)
  useEffect(() => { field.current.focus({ preventScroll: true }) }, [])
  const write = (e) => { onText(e.target.value); setSays(null) }
  const play = () => (wrong ? setSays({ text: wrong }) : onPlay(text))
  const copy = async () => {
    if (wrong) { setSays({ text: wrong }); return }
    const link = linkTo(text)
    try { await navigator.clipboard.writeText(link); setSays({ text: 'The link is copied. It opens this level for anyone.' }) } catch { setSays({ text: 'The browser did not allow copying. This is the link:', link }) }
  }
  return (
    <div className="sk-editor" role="group" aria-label="Make a level" data-lenis-prevent onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }}>
      <div className="sk-editor-in">
        <div className="sk-editor-head">
          <h2>Make a level</h2>
          <Button variant="ghost" icon={<X size={20} />} aria-label="Close the editor" className="sk-close" onClick={onClose} />
        </div>
        <ul className="sk-signs">{SIGNS.map(([sign, what]) => <li key={sign}><kbd>{sign}</kbd> {what}</li>)}</ul>
        <div className="sk-draft">
          <textarea ref={field} value={text} onChange={write} spellCheck={false} aria-label="The level, one line for each row" wrap="off" />
          <div className="sk-preview"><Mini level={level} hall={0} /></div>
        </div>
        <p className="sk-says" role="status">{says?.text ?? (wrong || 'Ready to play. Whether it can be solved is up to you.')}</p>
        {says?.link && <input className="sk-link" readOnly value={says.link} aria-label="Link to this level" onFocus={(e) => e.target.select()} />}
        <div className="sk-do">
          <Button variant="primary" size="large" icon={<Play size={17} aria-hidden="true" />} onClick={play}>Play it</Button>
          <Button size="large" icon={<Link2 size={17} aria-hidden="true" />} onClick={copy}>Copy link</Button>
        </div>
      </div>
    </div>
  )
}
