// Everything the lists want to know of the visitor: what the browser knows, with what
// the server knows laid over it.
//
//   const { solved, solvedIn, tried, stars, counts, phase } = useWork()
//     solved    { slug: when }         solvedIn  { slug: ['python', …] }
//     tried, stars                     by slug; stars with the last press already in them
import { useMemo } from 'react'
import { useProgress } from '../ui/progress'
import { useMine } from './store.js'

export default function useWork() {
  const { solved } = useProgress(), { phase, stars, solved: theirs, tried, counts, pressed } = useMine()
  const solvedIn = useMemo(() => Object.fromEntries(Object.entries(theirs).map(([slug, s]) => [slug, s.langs ?? []])), [theirs])
  const starred = useMemo(() => {
    const now = { ...stars }
    for (const [slug, on] of Object.entries(pressed)) if (!on) delete now[slug]; else now[slug] ??= Date.now()
    return now
  }, [stars, pressed])
  return useMemo(() => ({ solved, solvedIn, tried, stars: starred, counts: counts.stars, phase }), [solved, solvedIn, tried, starred, counts, phase])
}
