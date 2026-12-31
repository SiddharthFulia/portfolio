import { useEffect, useState } from 'react'

/** For a dialog that is taken away at once when it closes: the focus goes back to where it was before. */
export default function useFocusBack() {
  const [from] = useState(() => document.activeElement)
  useEffect(() => () => from?.focus({ preventScroll: true }), [from])
}
