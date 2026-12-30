// The colours of the site for a canvas, which cannot read CSS variables.
import { useEffect, useRef } from 'react'
import { cssVar, onThemeChange } from '../../redesign/theme'

const read = () => ({
  joint: cssVar('--accent'), bone: cssVar('--cat-game'), pinch: cssVar('--rose'),
  tips: ['--cat-ai', '--cat-eng', '--cat-sim', '--cat-tool', '--cat-game'].map((n) => cssVar(n)),
})
export function usePalette() {
  const pal = useRef(null)
  pal.current ??= read()
  useEffect(() => onThemeChange(() => { pal.current = read() }), [])
  return pal
}
