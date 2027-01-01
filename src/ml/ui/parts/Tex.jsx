// A formula. In a line by default, `block` on a line of its own, which then swipes
// where it is wider than the page. KaTeX comes when the first formula is on the page;
// until then the plain text keeps the place, unseen.
import { useMemo, useSyncExternalStore } from 'react'

let katex = null, coming = null
const ears = new Set(), made = new Map()
const listen = (ear) => {
  ears.add(ear)
  coming ??= import('katex').then((m) => { katex = m.default; ears.forEach((e) => e()) }).catch(() => { coming = null })
  return () => ears.delete(ear)
}
const draw = (tex, block) => {
  const key = (block ? 'b' : 'i') + tex
  if (!made.has(key)) made.set(key, katex.renderToString(tex, { throwOnError: false, displayMode: block, strict: 'ignore', output: 'htmlAndMathml' }))
  return made.get(key)
}
export default function Tex({ children, block = false, className = '' }) {
  const ready = useSyncExternalStore(listen, () => katex !== null, () => false)
  const tex = String(children ?? ''), html = useMemo(() => (ready ? draw(tex, block) : null), [ready, tex, block])
  const box = { className: `ml-tex ${className}`, 'data-block': block || undefined, tabIndex: block ? 0 : undefined }
  return html ? <span {...box} dangerouslySetInnerHTML={{ __html: html }} /> : <span {...box} style={{ visibility: 'hidden' }}>{block ? '\u00a0' : tex.replace(/\\[a-z]+|[{}^_\\]/gi, '').slice(0, 24) || 'x'}</span>
}
