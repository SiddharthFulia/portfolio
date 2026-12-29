// Every way to play on the /chess board: one list for the picker, the rules
// text, the board effects and the PGN tag.
//
// `engine` says whether the engine can play it. King of the Hill and
// Three-check are searched under standard rules, the win conditions are
// enforced on our side; atomic, antichess and the others have different legal
// moves, so they are for two people. chessops (Lichess's rules library)
// enforces every variant.
import {
  Crown, Shuffle, Mountain, Zap, Bomb, Gift, Shield, Repeat2, Flag, Users,
} from 'lucide-react'

export const MODES = [
  { id: 'standard', label: 'Standard', name: 'Standard chess', Icon: Crown, engine: true, hue: 'var(--accent)',
    rules: 'The game as you know it.' },
  { id: 'chess960', label: '960', name: 'Chess960', Icon: Shuffle, engine: true, hue: 'var(--cat-sim)', pgn: 'Chess960',
    rules: 'The back rank is shuffled: bishops on opposite colours, king between the rooks. Castling still ends on the usual squares.' },
  { id: 'koth', label: 'King of the Hill', name: 'King of the Hill', Icon: Mountain, engine: true, hue: '#f5b93f', pgn: 'King of the Hill',
    rules: 'Bring your king to d4, e4, d5 or e5 and you win. Checkmate wins too.' },
  { id: 'threeCheck', label: 'Three-check', name: 'Three-check', Icon: Zap, engine: true, hue: 'var(--rose)', pgn: 'Three-check',
    rules: 'Give check three times and you win. Checkmate wins too.' },
  { id: 'atomic', label: 'Atomic', name: 'Atomic', Icon: Bomb, engine: false, hue: '#fb923c', pgn: 'Atomic',
    rules: 'Every capture blows up the squares around it, pawns excepted. Blow up the enemy king to win.' },
  { id: 'antichess', label: 'Antichess', name: 'Antichess', Icon: Gift, engine: false, hue: '#2dd4bf', pgn: 'Antichess',
    rules: 'If you can take, you must. There is no check. Lose all your pieces first and you win.' },
  { id: 'horde', label: 'Horde', name: 'Horde', Icon: Shield, engine: false, hue: '#38bdf8', pgn: 'Horde',
    rules: 'White has 36 pawns and nothing else. White wins by checkmate, Black by taking every pawn.' },
  { id: 'crazyhouse', label: 'Crazyhouse', name: 'Crazyhouse', Icon: Repeat2, engine: false, hue: 'var(--fuchsia)', pgn: 'Crazyhouse',
    rules: 'Pieces you take change sides and wait in your reserve. Drop one on an empty square instead of moving.' },
  { id: 'racingKings', label: 'Racing Kings', name: 'Racing Kings', Icon: Flag, engine: false, hue: 'var(--cat-game)', pgn: 'Racing Kings',
    rules: 'First king to the eighth rank wins. Checks are not allowed. If White arrives first, Black gets one more move.' },
  { id: 'offline', label: 'Two players', name: 'Two players, one device', Icon: Users, engine: false, hue: 'var(--cat-eng)',
    rules: 'Pass the device back and forth. Standard rules, no engine, no connection needed.' },
]

const BY_ID = Object.fromEntries(MODES.map(m => [m.id, m]))
export const modeOf = (id) => BY_ID[id] || MODES[0]
export const variantHue = (id) => modeOf(id).hue
