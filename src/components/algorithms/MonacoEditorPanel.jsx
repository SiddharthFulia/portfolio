// MonacoEditorPanel — lazy-loaded Monaco surface used only by
// MultiLangCode. Kept in its own module so React.lazy() can code-split
// Monaco's ~500KB gzipped bundle out of the main chunk. Only visitors
// to `/algorithms/*` pay for it.
//
// Props:
//   value        — current source (string)
//   language     — Monaco language id ('c'|'cpp'|'python'|'java'|'rust'|'plaintext')
//   theme        — Monaco theme id ('vs-dark'|'algo-monokai'|...)
//   onChange     — (nextValue) => void
//   height       — CSS height (defaults to '360px')
//   activeLine   — 0-indexed line to highlight, -1 for none
//   marks        — [{ line, column, kind, message }] from the last run, counted from 1:
//                  underlined, with the message under the pointer
//   turn         — another number for each press on Run: only then the first error is
//                  brought into sight, never while somebody types
//   spot         — { line, column, focus }: brought into sight and marked, with `focus` the
//                  editor takes the typing too. A new object does it again.
//   reducedMotion — bool. Disables cursor blink so the a11y contract holds.

import Editor from '@monaco-editor/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { registerAlgoThemes } from './monacoThemes'

// Sensible cross-language editor defaults tuned for algorithm reading:
//   - 13px font, JetBrains Mono if present (falls back to Menlo/Consolas)
//   - Word wrap on so long lines don't hide behind a scrollbar
//   - Minimap off (it's noise on a 360px-tall panel)
//   - Tab size 2 which matches the canonical algorithm strings we ship
//   - Bracket pair colourization so nested loops read well
const NONE = []
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** What to underline: the word at the column, or the whole line without its indent. */
function rangeOf(model, { line, column }) {
  const from = Math.min(line, model.getLineCount()), last = model.getLineMaxColumn(from)
  const at = { startLineNumber: from, endLineNumber: from }
  if (line > from) return { ...at, startColumn: Math.max(1, last - 1), endColumn: last } // the end of the code is meant
  if (!column) return { ...at, startColumn: model.getLineFirstNonWhitespaceColumn(from) || 1, endColumn: last }
  const col = Math.min(column, last), word = model.getWordAtPosition({ lineNumber: from, column: col })
  if (word) return { ...at, startColumn: col, endColumn: word.endColumn > col ? word.endColumn : col + 1 }
  return { ...at, startColumn: col === last ? Math.max(1, col - 1) : col, endColumn: Math.max(col === last ? col : col + 1, 2) }
}

const BASE_OPTIONS = {
  fontFamily: '"Geist Mono", "JetBrains Mono", Menlo, Consolas, monospace',
  fontSize: 14,
  lineHeight: 20,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  smoothScrolling: true,
  wordWrap: 'on',
  tabSize: 2,
  insertSpaces: true,
  padding: { top: 12, bottom: 12 },
  bracketPairColorization: { enabled: true },
  guides: { indentation: true, bracketPairs: true },
  automaticLayout: true,
  scrollbar: {
    verticalScrollbarSize: 8,
    horizontalScrollbarSize: 8,
    useShadows: false,
  },
  overviewRulerLanes: 0,
  overviewRulerBorder: false,
  hideCursorInOverviewRuler: true,
  renderLineHighlight: 'gutter',
}

export default function MonacoEditorPanel({
  value,
  language = 'plaintext',
  theme = 'vs-dark',
  onChange,
  height = '360px',
  activeLine = -1,
  marks = NONE,
  turn = 0,
  spot = null,
  reducedMotion = false,
}) {
  const [editor, setEditor] = useState(null)
  const markRef = useRef(null)
  const monacoRef = useRef(null)
  const badRef = useRef(null)
  const spotRef = useRef(null)
  const turnRef = useRef(turn)

  // Highlight the line the visualiser is on, and scroll the editor (not
  // the page) when it is out of view.
  useEffect(() => {
    if (!editor) return
    if (!markRef.current) markRef.current = editor.createDecorationsCollection()
    const line = activeLine + 1
    if (line < 1 || line > (editor.getModel()?.getLineCount() ?? 0)) { markRef.current.clear(); return }
    markRef.current.set([{
      range: { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 },
      options: { isWholeLine: true, className: 'algo-active-line' },
    }])
    editor.revealLineInCenterIfOutsideViewport(line, reducedMotion ? 1 : 0)
  }, [editor, activeLine, value, reducedMotion])

  // The errors of the last run, until the code changes.
  useEffect(() => {
    const model = editor?.getModel(), monaco = monacoRef.current
    if (!model) return
    badRef.current ??= editor.createDecorationsCollection()
    const { Error, Warning } = monaco.MarkerSeverity
    monaco.editor.setModelMarkers(model, 'run', marks.map((m) => ({ ...rangeOf(model, m), message: m.message, severity: m.kind === 'error' ? Error : Warning })))
    const bad = marks.filter((m) => m.kind === 'error')
    badRef.current.set(bad.map((m) => ({ range: rangeOf(model, m), options: { lineNumberClassName: 'algo-bad-number' } })))
    if (bad.length && turn && turn !== turnRef.current) editor.revealLineInCenterIfOutsideViewport(rangeOf(model, bad[0]).startLineNumber, 1)
    turnRef.current = turn
  }, [editor, marks, turn])

  // One of them was pressed: the line comes into the middle of the editor, and the
  // page moves only as far as it must to show it.
  useEffect(() => {
    const model = editor?.getModel()
    if (!model) return
    spotRef.current ??= editor.createDecorationsCollection()
    if (!spot) { spotRef.current.clear(); return }
    const range = rangeOf(model, spot), at = { lineNumber: range.startLineNumber, column: range.startColumn }
    spotRef.current.set([{ range, options: { isWholeLine: true, className: 'algo-spot-line' } }])
    editor.pushUndoStop() // else one undo takes back what was typed before and after
    editor.setPosition(at)
    editor.revealLineInCenterIfOutsideViewport(at.lineNumber, 1)
    const box = editor.getDomNode()
    // With a finger the focus would only bring up the keyboard, over the line. With the Tab
    // key nobody would get out of the editor again, so there it stays on the error. And a plain
    // editor.focus() makes the browser jump to a place of its own. Which element takes the
    // typing depends on the browser; the other textarea in there takes none.
    if (spot.focus && window.matchMedia('(pointer: fine)').matches) box.querySelector('.native-edit-context, textarea.inputarea')?.focus({ preventScroll: true })
    const y = box.getBoundingClientRect().top + (editor.getScrolledVisiblePosition(at)?.top ?? 0)
    const head = parseFloat(getComputedStyle(box).scrollMarginTop) || 0, room = window.innerHeight
    if (y < head + 24 || y > room - 64) window.scrollBy({ top: y - Math.max(head + 24, room * 0.3), behavior: still() ? 'auto' : 'smooth' })
  }, [editor, spot])

  const handleMount = useCallback((editor, monaco) => {
    monacoRef.current = monaco
    setEditor(editor)
    registerAlgoThemes(monaco)
    // Apply the theme after registering — passing an unknown theme via
    // the `theme` prop before defineTheme has fired causes Monaco to
    // fall back to vs-dark. Set it here to guarantee the picked theme
    // shows on the very first paint.
    try { monaco.editor.setTheme(theme) } catch { /* ignore */ }
  }, [theme])

  const handleBeforeMount = useCallback((monaco) => {
    // Register themes *before* the editor mounts so the initial paint
    // is already themed correctly (no flash-of-vs-dark).
    registerAlgoThemes(monaco)
  }, [])

  const options = {
    ...BASE_OPTIONS,
    cursorBlinking: reducedMotion ? 'solid' : 'smooth',
    cursorSmoothCaretAnimation: reducedMotion ? 'off' : 'on',
  }

  return (
    <>
    <style>{`.monaco-editor .algo-active-line{background:rgba(251,191,36,.2);box-shadow:inset 3px 0 0 #fbbf24}
.monaco-editor .algo-spot-line{background:rgba(251,113,133,.18);box-shadow:inset 3px 0 0 #fb7185}
.monaco-editor .line-numbers.algo-bad-number{color:#fb7185;font-weight:700}
[data-theme=light] .monaco-editor .line-numbers.algo-bad-number{color:#be123c}
.monaco-editor{scroll-margin-top:var(--nav-bottom)}`}</style>
    <Editor
      value={value}
      language={language}
      theme={theme}
      onChange={(v) => onChange?.(v ?? '')}
      onMount={handleMount}
      beforeMount={handleBeforeMount}
      height={height}
      options={options}
      // Opt the Monaco wrapper out of Lenis so it keeps its native
      // scroll + wheel semantics (code navigation, context menus, etc).
      wrapperProps={{ 'data-lenis-prevent': '' }}
      loading={
        <div className="w-full h-full flex items-center justify-center text-sm text-ink-2">
          Loading the editor
        </div>
      }
    />
    </>
  )
}
