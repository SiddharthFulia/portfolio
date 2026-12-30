// A click breaks the page like a pane of glass; the next page stands behind it.
//
//   <Link to="/chess" data-shatter>            ViewTransitionNav.jsx does the rest
//   shatter(button, event, () => navigate(…))  for a button that changes the page
//
// Returns false when nothing broke (reduced motion, a weak device, a page that
// takes too long to copy, code not here yet): the caller then goes its usual way.
import { still } from '../../redesign/motion'

let breakPane = null
let loading = null

/** Fetched once the browser is idle or the pointer comes near, so that the first click finds it ready. */
export function loadShatter() {
  if (still() || navigator.connection?.saveData) return
  loading ??= import('./breakPane').then((m) => { breakPane = m.breakPane }, () => { loading = null })
}

export const shatter = (from, event, go) => !still() && !!breakPane?.(from, event, go)
