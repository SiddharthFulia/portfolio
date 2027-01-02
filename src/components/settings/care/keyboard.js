// A question with fields on a phone. The keyboard covers the lower half of the screen without
// telling the page's layout, so the window of the question is fitted into what is left.
import { useEffect } from 'react'
import './keyboard.css'

/** For a field in which every letter counts: no capital at the start, nothing corrected, nothing underlined. */
export const plain = { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false }
/** With a finger the keyboard only comes when a field is touched. Until then the whole question can be read. */
export const byTouch = () => matchMedia('(hover: none) and (pointer: coarse)').matches
/** onFocus of a form. A tap less than half a second after scrolling gives a field the focus in Chrome, but leaves the
    caret in the field before, and then no letter arrives anywhere. So the caret is put where the focus is. */
export const withCaret = ({ target: field }) => {
  if (typeof field.selectionStart !== 'number') return // a button, a choice
  requestAnimationFrame(() => { if (document.activeElement === field && !getSelection()?.anchorNode?.contains(field)) field.setSelectionRange(field.value.length, field.value.length) })
}
/** Enter goes on to the field that is still empty. A form whose button is asleep doesn't react to it by itself. */
export const onward = (ready) => (e) => {
  if (e.key !== 'Enter' || ready || e.target.tagName !== 'INPUT') return
  e.preventDefault()
  const fields = [...e.currentTarget.querySelectorAll('input')]
  ;(fields.find((f) => !f.value.trim()) ?? fields.at(-1)).focus()
}

const KEYBOARD = 120 // px. Less is the address bar of the browser
export default function useAboveKeyboard(open) {
  useEffect(() => {
    const view = window.visualViewport, root = document.documentElement
    if (!open || !view) return undefined
    let was = false
    const fit = () => {
      const typing = view.scale < 1.05 && root.clientHeight - view.height > KEYBOARD
      root.toggleAttribute('data-typing', typing)
      root.style.setProperty('--kb-top', `${view.offsetTop}px`); root.style.setProperty('--kb-room', `${view.height}px`)
      if (typing && !was) document.activeElement?.closest('.cr-field')?.scrollIntoView({ block: 'nearest' })
      was = typing
    }
    fit()
    view.addEventListener('resize', fit); view.addEventListener('scroll', fit)
    return () => {
      view.removeEventListener('resize', fit); view.removeEventListener('scroll', fit)
      root.removeAttribute('data-typing'); root.style.removeProperty('--kb-top'); root.style.removeProperty('--kb-room')
    }
  }, [open])
}
