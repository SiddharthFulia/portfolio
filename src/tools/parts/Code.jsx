// Code in colours. `lang` is one of the languages of paint.js.
import { useMemo } from "react";
import { paint } from "./paint";

export const Painted = ({ code, lang }) => useMemo(() => paint(code, lang), [code, lang]).map(([kind, text], i) => (kind ? <span key={i} className={`tl-p-${kind}`}>{text}</span> : text));

export default function Code({ code, lang, label, className = "" }) {
  return <pre className={`tl-input tl-area tl-paint ${className}`} data-wrap={/[^\n]{160}/.test(code) || !code.trimEnd().includes("\n") || undefined} data-mono tabIndex={0} role="region" aria-label={label}><code><Painted code={code} lang={lang} /></code></pre>;
}
