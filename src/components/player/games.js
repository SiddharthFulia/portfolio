// Name, picture and address of whatever gameOf() in lib/player/saves.js can answer.
import { cardFrame } from '../arcade/cardFrames'
import { GAMES } from '../arcade/gameRegistry'
import { GAMES as TABLES } from '../play/shared/games/list'

const OTHERS = {
  chess: { title: 'Chess', to: '/chess', picture: 'chess' },
  runner: { title: 'Hand Runner', to: '/runner', picture: 'runner' },
  algorithms: { title: 'Algorithms', to: '/algorithms', picture: 'algorithms' },
}
OTHERS['hand-runner'] = OTHERS.runner

export function gameBySlug(slug) {
  const id = slug.replace(/^play-/, '') // play-chess is Chess with other people
  if (id !== slug) return TABLES[id] && { title: TABLES[id].name, to: `/play?game=${id}`, picture: slug, played: 'With other people' }
  const g = OTHERS[slug] ?? GAMES.find((one) => one.slug === slug)
  return g && { title: g.title, to: g.to ?? `/codex/${slug}`, picture: g.picture ?? `codex-${slug}`, frame: g.to ? undefined : cardFrame(slug) }
}
