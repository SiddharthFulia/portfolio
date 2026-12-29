// ExplanationBlock — long-form writeup, KaTeX-friendly.
//
//   <ExplanationBlock>
//     <p>An <b>array</b> is …</p>
//     <p>Trade-off: <TeX tex="O(n)" /> insert …</p>
//   </ExplanationBlock>
//
// `.algorithms-prose` styles <p>, <ul>, <b> and <code>, so the caller does
// not have to style every element.

import { useMemo } from 'react'
import katex from 'katex'

export default function ExplanationBlock({ children }) {
  return (
    <section
      className="luxe-card rounded-2xl border border-line bg-ink-1/[0.02] p-4 sm:p-5"
      aria-label="How it works"
    >
      <div className="flex items-baseline justify-between mb-4 pb-2 border-b border-ink-1/[0.06]">
        <p className="text-[11px] uppercase tracking-[0.18em] font-bold text-accent">Explanation</p>
        <span className="text-[10px] uppercase tracking-[0.2em] text-ink-3">How it works</span>
      </div>

      <div className="algorithms-prose text-ink-2 leading-relaxed space-y-3">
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
  return <span className="text-accent mx-0.5" dangerouslySetInnerHTML={{ __html: html }} />
}
