// Can this visitor have anything in the library? So light that a page can ask it before it loads the rest.
import { hasKey } from '../../lib/browserKey'
import { who } from '../../lib/player/card'

/** Is there anything on the server that could belong to them? A new guest causes no request about themselves. */
export const known = () => who().kind === 'player' || hasKey()
/** ... or in this browser, from before the server kept it. */
export const begun = () => { try { return known() || localStorage.getItem('algo-progress') !== null } catch { return known() } }
