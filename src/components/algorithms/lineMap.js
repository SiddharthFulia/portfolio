// lineMap — which source line each animation phase highlights.
//
// Lines are found by their text, not by a hand-counted number, so the
// highlight can't drift when a snippet is edited.
//
//   const activeLinesFor = lineMap(CODE, {
//     pop:  { pseudo: 'lower.pop()', c: 'k--;' },
//     pop2: { pseudo: 'upper.pop()', c: ['k--;', 2] },   // second match
//   })
//   <MultiLangCode activeLines={activeLinesFor(frame.phase)} />
//
// Returns 0-indexed lines per language, -1 where the phase has none.

export default function lineMap(code, phases) {
  const none = Object.fromEntries(Object.keys(code).map(lang => [lang, -1]))
  const map = {}
  for (const [phase, wanted] of Object.entries(phases)) {
    map[phase] = { ...none }
    for (const [lang, entry] of Object.entries(wanted)) {
      const [text, nth] = Array.isArray(entry) ? entry : [entry, 1]
      const hits = code[lang].split('\n').flatMap((line, i) => (line.includes(text) ? [i] : []))
      map[phase][lang] = hits[nth - 1] ?? -1
    }
  }
  return (phase) => map[phase] || none
}
