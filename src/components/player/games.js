// Name, picture and address of whatever gameOf() in lib/player/saves.js can answer.
import { cardFrame } from '../arcade/cardFrames'
import { GAMES } from '../arcade/gameRegistry'

const OTHERS = {
  chess: { title: 'Chess', to: '/chess', picture: 'chess' },
  runner: { title: 'Hand Runner', to: '/runner', picture: 'runner' },
  algorithms: { title: 'Algorithms', to: '/algorithms', picture: 'algorithms' },
}
OTHERS['hand-runner'] = OTHERS.runner

export function gameBySlug(slug) {
  const g = OTHERS[slug] ?? GAMES.find((one) => one.slug === slug)
  return g && { title: g.title, to: g.to ?? `/codex/${slug}`, picture: g.picture ?? `codex-${slug}`, frame: g.to ? undefined : cardFrame(slug) }
}
