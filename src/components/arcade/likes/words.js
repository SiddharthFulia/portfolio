// Plays and time in words. Rounded down, so they never say more than there was.
const some = (n, one) => `${n.toLocaleString('en')} ${one}${n === 1 ? '' : 's'}`

/** 10800 -> '3 hours' */
export const timeInWords = (seconds) => (seconds < 60 ? some(Math.floor(seconds), 'second') : seconds < 3600 ? some(Math.floor(seconds / 60), 'minute') : some(Math.floor(seconds / 3600), 'hour'))

// Before that a number of plays says more about the day a game came than about the game.
const WORTH = 10
/** 'Played 42 times, 3 hours in all', '' below ten plays */
export const playedInWords = ({ plays, seconds }) => (plays < WORTH ? '' : `Played ${plays.toLocaleString('en')} times, ${timeInWords(seconds)} in all`)

const SHORT = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1, roundingMode: 'trunc' })
/** 12640 -> '12.6K' */
export const short = (n) => (n < 10_000 ? n.toLocaleString('en') : SHORT.format(n))
/** '42 plays', '' below ten */
export const playsInWords = (n) => (n < WORTH ? '' : `${short(n)} plays`)
