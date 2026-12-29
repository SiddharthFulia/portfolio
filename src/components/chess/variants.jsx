// The icons of the chess modes. Their names, rules and colours: data/chessModes.js,
// which plain scripts and the search can read without loading this page.
import {
  Crown, Shuffle, Mountain, Zap, Bomb, Gift, Shield, Repeat2, Flag, Users,
} from 'lucide-react'
import { CHESS_MODES } from '../../data/chessModes'

const ICONS = {
  standard: Crown, chess960: Shuffle, koth: Mountain, threeCheck: Zap, atomic: Bomb,
  antichess: Gift, horde: Shield, crazyhouse: Repeat2, racingKings: Flag, offline: Users,
}

export const MODES = CHESS_MODES.map((m) => ({ ...m, Icon: ICONS[m.id] }))

const BY_ID = Object.fromEntries(MODES.map(m => [m.id, m]))
export const modeOf = (id) => BY_ID[id] || MODES[0]
export const variantHue = (id) => modeOf(id).hue
