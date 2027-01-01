// The language, and its version where there are several. Small lists that open, because
// there are more languages than fit beside each other.
//
// They are heavy for what they do, so they are fetched when their place is on the screen: on a
// phone not before somebody opens the editor. Until then a box of the same size says the language.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'

// Without the lists (no connection) the browser's own do the same.
function Plain({ lang, langs, onLang, label, version, versions, onVersion }) {
  return (
    <>
      <select className="alg-lang alg-box" aria-label={label} value={lang} onChange={(e) => onLang(e.target.value)}>{langs.map((l) => <option key={l.id} value={l.id} disabled={!!l.soon}>{l.name}</option>)}</select>
      {versions.length > 1 && <select className="alg-version alg-box" aria-label="Version" value={version} onChange={(e) => onVersion(e.target.value)}>{versions.map((v) => <option key={v.id} value={v.id}>{[v.standard, v.name].filter(Boolean).join(', ')}</option>)}</select>}
    </>
  )
}
const Lists = lazy(() => import('./LangLists').catch(() => ({ default: Plain })))

export default function LangPicker({ label = 'Language', versions = [], ...rest }) {
  const box = useRef(null), [seen, setSeen] = useState(false)
  useEffect(() => {
    if (!box.current) return undefined
    const look = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { look.disconnect(); setSeen(true) } }, { rootMargin: '400px' })
    look.observe(box.current)
    return () => look.disconnect()
  }, [])
  const stand = <span ref={box} className="alg-lang alg-box">{rest.langs.find((l) => l.id === rest.lang)?.name}</span>
  return seen ? <Suspense fallback={stand}><Lists label={label} versions={versions} {...rest} /></Suspense> : stand
}
