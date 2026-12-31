// May more live rooms run at once? The answer from the hardest ten seconds of each hour
// (GET /api/admin/rooms/days, `hard`) and from what is allowed now (`limits`).
const THINKING = 'The computers of the board games are not in these figures: first look at the whole process on the server (top) while somebody plays chess against the strongest one.'
const ENOUGH = 4 // with fewer live rooms the figures say nothing about more
const isTooMuch = (h) => h.load > 0.45 || h.late99 > 20, isEasy = (h) => h.rate >= 64 && h.late99 < 10 && h.load < 0.3
const strain = (h) => Math.max(h.load / 0.45, h.late99 / 20)
const hardest = (list) => list.reduce((a, b) => (strain(b) > strain(a) ? b : a))

/** -> { answer, why, hour }   hour: the one the answer rests on */
export function moreRooms(hard, limits) {
  if (!hard.length) return { answer: 'Not known yet', why: 'No live match has run in these days.', hour: null }
  const over = hard.filter(isTooMuch), told = hard.filter((h) => h.live >= ENOUGH), most = Math.max(...hard.map((h) => h.live)), now = limits?.live
  if (over.length) {
    const hour = hardest(over), look = `Look at that hour before ROOMS_LIVE${now ? `, now ${now},` : ''} is raised.`
    if (hour.load >= 0.3) return { answer: 'No, it was too much already', why: look, hour }
    return { answer: 'No, the steps came too late', why: `The rooms themselves needed little, so something else on the server held them up. ${look}`, hour }
  }
  if (!told.length) return { answer: 'Not known yet', why: `At most ${most} live ${most === 1 ? 'room' : 'rooms'} ran at once. From ${ENOUGH} on the figures say whether there is room for more.`, hour: hardest(hard) }
  const hour = hardest(told)
  if (!told.every(isEasy)) return { answer: now ? `Leave it at ${now}` : 'Leave it as it is', why: 'The server keeps up, but has too little to spare for more.', hour }
  if (!now) return { answer: 'Yes', why: `At most twice as many as have run: ${most * 2}. ${THINKING}`, hour }
  if (most * 2 <= now) return { answer: 'There is no need', why: `At most ${most} of ${now} live rooms ran at once, and they ran well.`, hour }
  const to = most * 2
  return { answer: `Yes, up to ${to}`, why: `${most} live rooms at once ran well. ROOMS_LIVE may go from ${now} to at most ${to}, and ROOMS_LIVE_PEOPLE from ${limits.people} to ${Math.round((limits.people * to) / now)}. ${THINKING}`, hour }
}
