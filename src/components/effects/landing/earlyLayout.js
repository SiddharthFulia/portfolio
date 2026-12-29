// The long sections of the home page skip their layout until they come near
// (cv-auto in tokens.css), and until then their height is a guess. Scrolling up
// into one that turns out 300 px shorter would make the page jump, because the
// browser can't correct that while smooth scrolling moves the page. So a
// page that opens in the middle lays all of them out first; the browser
// remembers the heights.

export const deferred = () => [...document.querySelectorAll('#below [class*="cv-auto"]')]

export const layOut = (sections, done) => {
  sections.forEach((el) => { el.style.contentVisibility = 'visible' })
  requestAnimationFrame(() => requestAnimationFrame(() => {
    sections.forEach((el) => { el.style.contentVisibility = '' })
    done?.()
  }))
}
