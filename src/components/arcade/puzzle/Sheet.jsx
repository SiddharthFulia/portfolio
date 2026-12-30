import { useLayoutEffect, useRef } from 'react'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

// The sheet a puzzle is printed on, on top of its pile. When `of` changes, a new
// puzzle, the next sheet is laid down over the last one.
export default function Sheet({ of, className = '', children, ...rest }) {
  const ref = useRef(null), last = useRef(of)
  useLayoutEffect(() => {
    if (last.current === of) return
    last.current = of
    if (calm.matches) return
    ref.current.animate([
      { transform: 'translate(52%, -10%) rotate(10deg)', opacity: 0 },
      { opacity: 1, offset: 0.35 },
      { transform: 'translate(-0.7%, 0.4%) rotate(-0.7deg)', offset: 0.76 },
      { transform: 'none' },
    ], { duration: 480, easing: 'cubic-bezier(0.25, 0.8, 0.35, 1)' })
  }, [of])
  return <div className="sheets"><i /><i /><div ref={ref} className={`sheet ${className}`} {...rest}>{children}</div></div>
}
