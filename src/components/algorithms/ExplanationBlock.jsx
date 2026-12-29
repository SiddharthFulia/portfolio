// ExplanationBlock — how the topic works, in words. Two columns on wide
// screens, so the lines stay short enough to read.
//
//   <ExplanationBlock>
//     <p>An <b>array</b> is …</p>
//     <p>Trade-off: <TeX tex="O(n)" /> insert …</p>
//   </ExplanationBlock>

import { useMemo } from 'react'
import katex from 'katex'

export default function ExplanationBlock({ children }) {
  return (
    <section aria-labelledby="topic-how">
      <h2 id="topic-how" className="text-h2 font-semibold">How it <span className="serif-accent text-grad">works</span></h2>
      <div className="topic-prose mt-5 gap-x-12 text-body text-ink-2 xl:columns-2">
        {children}
      </div>
    </section>
  )
}

// <TeX tex="\sqrt{N}" />
export function TeX({ tex }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(String(tex ?? ''), { displayMode: false, throwOnError: false, output: 'html' })
    } catch {
      return String(tex ?? '')
    }
  }, [tex])
  return <span className="mx-0.5 text-ink-1" dangerouslySetInnerHTML={{ __html: html }} />
}
