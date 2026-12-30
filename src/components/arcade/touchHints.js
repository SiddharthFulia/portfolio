// The hints under a game name keys. A phone has none, so there the hints about
// fingers stay, "Click" becomes "Tap", and everything for a keyboard or a
// second mouse button goes. A control can say it itself with `touch`: other
// words for the key, or false to leave it out; `only: 'touch'` is for phones alone.
const FINGER = /^(tap|swipe|drag|touch|hold|release|tilt|slider|draw|erase|play|skip|goal)\b/i

export function touchHints(controls) {
  const out = []
  for (const { key, label, touch } of controls) {
    if (touch === false) continue
    const parts = String(key).split(' / ').map((k) => k.replace(/^(l-)?click\b.*/i, 'Tap'))
    const name = touch || parts.find((k) => FINGER.test(k))
    const says = label.replace(/\s*(\((mobile|device)\)|on mobile|\(or Space[^)]*\))/gi, '')
    if (name && !out.some((c) => c.key === name && c.label === says)) out.push({ key: name[0].toUpperCase() + name.slice(1), label: says })
  }
  return out
}
