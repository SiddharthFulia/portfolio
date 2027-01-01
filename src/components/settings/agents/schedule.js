// A cron schedule in words: '35 * * * *' -> 'every hour at :35'. What it can't say stays as it is.
const two = (n) => String(n).padStart(2, '0'), one = (v) => /^\d+$/.test(v)
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const nth = (n) => `${n}${n > 10 && n < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`

export function inWords(schedule) {
  const [min, hour, day, month, week, more] = String(schedule ?? '').trim().split(/\s+/)
  if (week === undefined || more !== undefined || month !== '*') return String(schedule ?? '')
  const every = /^\*\/(\d+)$/.exec(min)?.[1], always = day === '*' && week === '*'
  if (always && hour === '*') { if (min === '*') return 'every minute'; if (every) return `every ${every} minutes`; if (one(min)) return `every hour at :${two(min)}` }
  if (always && one(min) && /^\*\/\d+$/.test(hour)) return `every ${hour.slice(2)} hours at :${two(min)}`
  if (!one(min) || !one(hour)) return String(schedule)
  const at = `at ${two(hour)}:${two(min)}`
  if (always) return `every day ${at}`
  if (week === '*' && one(day)) return `on the ${nth(Number(day))} of every month ${at}`
  if (day === '*' && one(week) && DAYS[week]) return `every ${DAYS[week]} ${at}`
  return String(schedule)
}
