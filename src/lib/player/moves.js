// Whose progress lies in this browser. The games know only one place for it, the
// keys they have always had. So when somebody else plays from now on, the progress
// of the one before is put aside as a whole, or leaves, and comes back the same,
// byte for byte.
//
//   sid-aside:guest    the guest's, while somebody is logged in who didn't bring it along
//   sid-aside:<id>     a player's, when a logout couldn't send the last of it
//
// `box` is localStorage, or a stand-in in a test: keys(), get(key), set(key, v), drop(key).
// What is about to happen is written down first ('sid-moving'). A tab that is
// closed in the middle leaves nothing halfway: finish() can run any number of times.
import { ASIDE, LIKES, MOVING, PLAYER, RESULTS, SYNC } from './keys.js'

const aside = (whose) => ASIDE + whose
const read = (raw) => { try { return JSON.parse(raw) } catch { return null } }

export function makeMoves({ box, isSave, mergeSave }) {
  // What sync.js knows about the account goes with its progress, and so do results on their way.
  const ALSO = [SYNC, RESULTS]
  const own = () => box.keys().filter((key) => isSave(key) || ALSO.includes(key))
  const drop = (key) => { try { box.drop(key) } catch { /* it wasn't there */ } }

  function finish() {
    const plan = read(box.get(MOVING))
    if (!plan) return false
    const back = read(box.get(aside(plan.bring))) ?? {}
    for (const key of own()) if (!Object.hasOwn(back, key)) box.drop(key)
    for (const [key, value] of Object.entries(back)) if (box.get(key) !== value) box.set(key, value)
    if (plan.player) box.set(PLAYER, JSON.stringify(plan.player)); else box.drop(PLAYER)
    drop(LIKES) // the server says which are theirs
    box.drop(MOVING) // from here on it is done, and what lay aside is only a copy
    drop(aside(plan.bring))
    return true
  }

  function putAside(whose) {
    const all = JSON.stringify(Object.fromEntries(own().map((key) => [key, box.get(key)])))
    try { box.set(aside(whose), all) } catch { /* full */ }
    if (box.get(aside(whose)) === all) return true
    drop(aside(whose))
    return false
  }

  return {
    has: () => box.keys().some(isSave),
    unfinished: () => box.get(MOVING) !== null,
    finish,

    /** `keep`: under which name the progress here is put aside, null when it is safe in the account.
        `bring`: whose progress comes back, if there is some. False: there was no room, nothing has changed. */
    swap({ leaves, keep, bring, player }) {
      if (keep) { if (!putAside(keep)) return false } else drop(aside(leaves)) // an old copy would come back as something new one day
      try { box.set(MOVING, JSON.stringify({ bring, player })) } catch { if (keep) drop(aside(keep)); return false }
      try { finish() } catch { /* full: the next page finishes it */ }
      return true
    },

    /** What is here stays and belongs to this player now, together with what they once left here.
        It was the guest's. Or that of `before`, who was logged out and whose account may be gone:
        then a copy waits for them, and the guest's stays where it is. False: there was no room for it. */
    join(id, before) {
      if (before && !putAside(before)) return false
      const left = read(box.get(aside(id)))
      for (const [key, value] of Object.entries(left ?? {})) box.set(key, ALSO.includes(key) ? value : mergeSave(key, box.get(key), value))
      drop(aside(id))
      if (!before) drop(aside('guest'))
      return true
    },
  }
}
