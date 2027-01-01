// A formula. In a line by default, `block` on a line of its own, which then swipes
// where it is wider than the page.
import { useMemo } from 'react'
import katex from 'katex'

const made = new Map()
const draw = (tex, block) => {
  const key = (block ? 'b' : 'i') + tex
  if (!made.has(key)) made.set(key, katex.renderToString(tex, { throwOnError: false, displayMode: block, strict: 'ignore', output: 'htmlAndMathml' }))
  return made.get(key)
}
export default function Tex({ children, block = false, className = '' }) {
  const tex = String(children ?? ''), html = useMemo(() => draw(tex, block), [tex, block])
  return <span className={`ml-tex ${className}`} data-block={block || undefined} tabIndex={block ? 0 : undefined} dangerouslySetInnerHTML={{ __html: html }} />
}
