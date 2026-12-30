type Options = { from?: string; seconds?: number; gap?: number; zoom?: number }

// How much is cut off at the top, right, bottom and left, in percent of the picture.
const WINDOW = [8, 10, 8, 10]
const SLOTS: Record<string, number[]> = {
  bottom: [89, 10, 8, 10],
  top: [8, 10, 89, 10],
  left: [8, 87, 8, 10],
  right: [8, 10, 8, 87],
  middle: [48, 48, 48, 48],
}

// Opens everything with data-reveal inside of the page, each when it comes into view:
//   data-reveal           a picture, from the side that `from` says
//   data-reveal="left"    a picture that has a side of its own
//   data-reveal="words"   words that rise out of a slot
// seconds: for one of them. gap: ms between two that arrive together.
// zoom: how much too large a picture is at first.
export function startReveal(page: HTMLElement, { from = 'bottom', seconds = 1.2, gap = 90, zoom = 1.25 }: Options = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const waiting = new Set(calm ? [] : page.querySelectorAll<HTMLElement>('[data-reveal]'))

  function open(element: HTMLElement, delay: number) {
    const timing = { duration: seconds * 1000, delay, fill: 'backwards' as const }
    const kind = element.getAttribute('data-reveal')!
    if (kind === 'words') {
      // Moved down as far as they are cut off at the bottom, so the slot itself stands still.
      element.animate([
        { translate: '0 100%', clipPath: 'inset(-0.3em -1em 100%)' },
        { translate: '0 0', clipPath: 'inset(-0.3em -1em -0.3em)' },
      ], { ...timing, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' })
      return
    }
    const corners = getComputedStyle(element).borderRadius
    const cut = (sides: number[]) => `inset(${sides.map((side) => `${side}%`).join(' ')} round ${corners})`
    // First the slot opens to a window, then the window grows to the whole picture.
    element.animate([
      { clipPath: cut(SLOTS[kind] ?? SLOTS[from]), easing: 'cubic-bezier(0.2, 1, 0.4, 1)' },
      { clipPath: cut(WINDOW), easing: 'cubic-bezier(0.7, 0, 0.2, 1)', offset: 0.45 },
      { clipPath: cut([0, 0, 0, 0]) },
    ], timing)
    element.firstElementChild?.animate([{ scale: zoom }, { scale: 1 }], { ...timing, easing: 'cubic-bezier(0.3, 0.6, 0.2, 1)' })
  }

  // A fifth of it has to be in view. That is measured on the element and not from the edge of the
  // screen: a last small line at the end of a page would never get far enough up.
  const eye = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.intersectionRatio >= 0.2).forEach(({ target }, i) => {
      show(target as HTMLElement)
      open(target as HTMLElement, i * gap)
    })
  }, { threshold: 0.2 })

  function show(element: HTMLElement) {
    eye.unobserve(element)
    waiting.delete(element)
    element.style.opacity = ''
  }

  // Hidden by the script and not by the style sheet: without the script all of it can be read.
  // Not cut off yet either, because what is cut off can't come into view.
  waiting.forEach((element) => {
    element.style.opacity = '0'
    eye.observe(element)
  })

  return { stop: () => waiting.forEach(show) }
}
