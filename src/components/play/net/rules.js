// The rules of a game, loaded when somebody plays it.
const files = import.meta.glob('../shared/games/*.js')
const loaded = {}
export const rulesOf = (id) => (loaded[id] ??= files[`../shared/games/${id}.js`]().then((m) => m.default))
