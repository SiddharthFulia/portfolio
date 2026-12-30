// What a game puts beside its board, into the place the frame keeps for it: the list
// of moves in chess.
import { createContext, useContext } from 'react'
import { createPortal } from 'react-dom'

export const AsideAt = createContext(null)
export default function Aside({ children }) {
  const at = useContext(AsideAt)
  return at && createPortal(children, at)
}
