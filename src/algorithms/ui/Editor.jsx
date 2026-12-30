// A small code editor: a text field on top of the same text in colour. Both grow
// with the code and scroll together, because only the frame around them scrolls.
//
//   <Editor value lang label errorLine onChange onRun onRefuse />
//     onRun      Ctrl+Enter
//     onRefuse   a sentence, when more is typed or pasted than fits
import { useEffect, useMemo, useRef } from 'react'
import { languageOf } from '../code/languages.js'
import { LIMITS } from '../run/limits.js'
import { Tokens } from './CodeView'
import { highlight } from './highlight'

const PAIRS = { '(': ')', '[': ']', '{': '}' }
const FULL = `The code may have up to ${LIMITS.code / 1024} KB. Nothing was changed.`

// Writes like a keyboard does, so that undo keeps working.
function type(el, text, from = el.selectionStart, to = el.selectionEnd) {
  el.setSelectionRange(from, to)
  if (text ? document.execCommand('insertText', false, text) : from === to || document.execCommand('delete')) return
  el.setRangeText(text, from, to, 'end')
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

export default function Editor({ value, lang, label, errorLine, onChange, onRun, onRefuse }) {
  const area = useRef(null), free = useRef(false)
  const lines = useMemo(() => highlight(value, lang), [value, lang])
  const { note } = languageOf(lang), step = lang === 'python' ? '    ' : '  '

  useEffect(() => {
    if (!errorLine) return
    const box = area.current.closest('.alg-editor'), row = box.querySelector(`[data-n="${errorLine}"]`)
    if (row && (row.offsetTop < box.scrollTop || row.offsetTop > box.scrollTop + box.clientHeight - 40)) box.scrollTop = row.offsetTop - box.clientHeight / 2
  }, [errorLine])

  // Every line the selection touches, changed by f and written in one go.
  const eachLine = (el, f) => {
    const { selectionStart: a, selectionEnd: b, value: v } = el
    const from = v.lastIndexOf('\n', a - 1) + 1, end = v.indexOf('\n', b > a && v[b - 1] === '\n' ? b - 1 : b), to = end < 0 ? v.length : end
    const old = v.slice(from, to), next = f(old.split('\n')).join('\n')
    if (next === old) return
    type(el, next, from, to)
    if (old.includes('\n')) el.setSelectionRange(from, from + next.length)
    else { const at = Math.max(from, a + next.length - old.length); el.setSelectionRange(at, at) }
  }

  const onKeyDown = (e) => {
    const el = e.currentTarget, { selectionStart: a, selectionEnd: b, value: v } = el
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Escape') { free.current = true; return }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun(); return }
    if (e.key === '/' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      eachLine(el, (rows) => { const off = rows.every((r) => !r.trim() || r.trimStart().startsWith(note)); return rows.map((r) => (!r.trim() ? r : off ? r.replace(note === '#' ? /# ?/ : /\/\/ ?/, '') : r.replace(/^(\s*)/, `$1${note} `))) })
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Tab') {
      // Escape first, then Tab: on to the next control, for those who have no mouse.
      if (free.current) { free.current = false; return }
      e.preventDefault()
      if (e.shiftKey) eachLine(el, (rows) => rows.map((r) => r.replace(new RegExp(`^ {1,${step.length}}`), '')))
      else if (v.slice(a, b).includes('\n')) eachLine(el, (rows) => rows.map((r) => (r ? step + r : r)))
      else type(el, step)
      return
    }
    free.current = false
    if (e.key === 'Enter' && a === b) {
      e.preventDefault()
      const line = v.slice(v.lastIndexOf('\n', a - 1) + 1, a), lead = line.match(/^ */)[0], opens = /[{[(:]\s*$/.test(line) && (lang === 'python' || !/:\s*$/.test(line))
      const closes = opens && PAIRS[line.trimEnd().at(-1)] === v[a]
      type(el, `\n${lead}${opens ? step : ''}${closes ? `\n${lead}` : ''}`)
      if (closes) { const at = el.selectionStart - lead.length - 1; el.setSelectionRange(at, at) }
    } else if (PAIRS[e.key] && a === b && !/[\w"']/.test(v[a] ?? '')) {
      e.preventDefault()
      type(el, e.key + PAIRS[e.key])
      el.setSelectionRange(a + 1, a + 1)
    } else if (Object.values(PAIRS).includes(e.key) && a === b && v[a] === e.key) {
      e.preventDefault()
      el.setSelectionRange(a + 1, a + 1)
    } else if (e.key === 'Backspace' && a === b && a && PAIRS[v[a - 1]] && PAIRS[v[a - 1]] === v[a]) {
      e.preventDefault()
      type(el, '', a - 1, a + 1)
    }
  }
  const onPaste = (e) => {
    const more = e.clipboardData.getData('text').length
    if (value.length - (e.currentTarget.selectionEnd - e.currentTarget.selectionStart) + more > LIMITS.code) { e.preventDefault(); onRefuse(FULL) }
  }

  return (
    <div className="alg-code alg-editor" data-lenis-prevent>
      <div className="alg-sheet">
        <pre aria-hidden><code>{lines.map((of, i) => <span key={i} className="alg-row" data-n={i + 1} data-err={errorLine === i + 1 || undefined}><i>{i + 1}</i><span><Tokens of={of} />{'\n'}</span></span>)}</code></pre>
        <textarea
          ref={area} value={value} aria-label={label} aria-description="Tab indents. Press Escape, then Tab, to leave the editor. Control and Enter runs the code."
          spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" data-lang={lang}
          onChange={(e) => (e.target.value.length > LIMITS.code ? onRefuse(FULL) : onChange(e.target.value.replace(/\t/g, step)))}
          onKeyDown={onKeyDown} onPaste={onPaste}
        />
      </div>
    </div>
  )
}
