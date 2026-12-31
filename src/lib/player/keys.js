// What the accounts themselves keep in this browser. None of it is progress.
export const GUEST = 'sid-guest'       // the name of the guest
export const FIGURE = 'sid-guest-figure' // and their figure
export const PLAYER = 'sid-player'     // who is logged in: { id, name, figure, createdAt }, `owes`: the account doesn't know the figure yet
export const MOVING = 'sid-moving'     // somebody else is about to play here (moves.js)
export const LEAVING = 'sid-leaving'   // logged out here without a connection: the server still has to hear it
export const SYNC = 'sid-sync'         // what the account had last (sync.js)
export const RESULTS = 'sid-results'   // results on their way to the account
export const OFFERED = 'sid-offered'   // the day a guest was last asked whether to keep the progress
export const ASIDE = 'sid-aside:'          // + whose: progress that waits here for them (moves.js)
export const LIKES = 'codex.likes'         // the hearts that are full in this browser, whoever plays (likes/store.js)
