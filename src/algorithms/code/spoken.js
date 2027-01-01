import { spell } from '../scene/words.js'
import { isClass } from './forms.js'

/** How a call reads for a person: nums = [3, 8], target = 11. For a class what it is made with, then the calls: room = 3: put(5), get(). */
export function spoken(problem, input) {
  const fields = Object.entries(problem.call.takes).filter(([, t]) => t.type !== 'calls').map(([k]) => `${k} = ${spell(input[k])}`).join(', ')
  if (!isClass(problem)) return fields
  return `${fields && `${fields}: `}${input[Object.keys(problem.call.takes).find((k) => problem.call.takes[k].type === 'calls')].map(([verb, ...args]) => `${verb}(${args.map(spell).join(', ')})`).join(', ')}`
}
