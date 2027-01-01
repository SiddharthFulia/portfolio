// What a result is called, for everybody who shows one.
//
//   verdictSaid('time')        "Time limit exceeded"
//   statusSaid('slow')         "Too slow"
//   faultSaid(what, lang)      a plain sentence or two; `what` is a test, or the fault of a whole run
import { languageOf } from '../code/languages.js'
import { LIMITS } from './limits.js'

export const VERDICTS = { accepted: 'Accepted', wrong: 'Wrong answer', time: 'Time limit exceeded', memory: 'Memory limit exceeded', error: 'Runtime error', compile: 'Compile error', output: 'Output limit exceeded', stopped: 'Stopped', unknown: 'It ran' }
export const verdictSaid = (verdict) => VERDICTS[verdict] ?? 'Not run'
const STATUS = { right: 'Right', wrong: 'Wrong', slow: 'Too slow', memory: 'Too much memory', error: 'Error', loud: 'Too much output', skipped: 'Not run', unknown: 'Ran' }
export const statusSaid = (status) => STATUS[status] ?? 'Not run'

const inA = (s) => { const [n, word] = s < 90 ? [Math.ceil(s), 'second'] : s < 5400 ? [Math.ceil(s / 60), 'minute'] : [Math.ceil(s / 3600), 'hour']; return `${n} ${word}${n === 1 ? '' : 's'}` }
const seconds = (ms) => { const s = Math.round(ms / 10) / 100; return `${s} ${s === 1 ? 'second' : 'seconds'}` }
const IN_BROWSER = 'JavaScript and Python also run in your browser, as often as you like.'

export function faultSaid({ fault, text, line, wait, limit, ms }, lang) {
  const at = line ? ` in line ${line}` : '', more = text ? ` ${text}` : '', name = languageOf(lang)?.name ?? lang
  switch (fault) {
    // slow came to its end, and its time is known. cut was stopped, and how long it would have taken nobody knows.
    case 'slow': case 'cut': {
      const allowed = limit ? `the ${seconds(limit)} it may take` : 'it may take'
      if (line) return `It took longer than ${allowed}, and was in line ${line} at that moment. Does this loop end?`
      return fault === 'cut' ? `It took longer than ${allowed}, so it was stopped. Is there a loop that never ends?` : `It took longer than ${allowed}${limit && ms > limit ? `: about ${seconds(ms)}` : ''}.`
    }
    case 'idle': return 'It waited for something that never came, so it was stopped.'
    case 'whole': return 'All tests together took longer than a minute, so it ended here.'
    case 'ended': return `It ended here without an answer.${more}`
    case 'loud': return 'It printed or returned too much, so it was stopped.'
    case 'deep': return `The calls went too deep${at}. Is the case missing that ends them?`
    case 'memory': return `It needed more memory than it may have${at}.`
    case 'unread': return 'The answer could not be read.'
    case 'spelling': return `This cannot be read${at}: ${text}`
    case 'compile': return `It does not compile${at}.` // what the compiler says is shown below it
    case 'compiler': return text // it gave up, and the code may still be right
    case 'missing': return 'The function from the task is not there, or takes something else. Keep its first line as it is in the empty solution.'
    case 'large': return `The code may have up to ${LIMITS.code / 1024} KB.`
    case 'unready': return 'Python could not be loaded. Check the connection and try again, or use JavaScript, which needs nothing.'
    // The server: what it says is a sentence for the visitor already.
    case 'refused': return `${text || 'Our server takes no more runs right now.'}${wait && !/\b(again|next|wait)\b/i.test(text ?? '') ? ` Try again in ${inA(wait)}.` : ''}`
    case 'away': return `Our server does not answer right now, and ${name} needs it. Try again in a few minutes. ${IN_BROWSER}`
    case 'later': return `${name} runs on our server, which is not ready for it yet. ${IN_BROWSER}`
    case 'offline': return `You are offline, and ${name} needs our server. ${IN_BROWSER}`
    // The public compiler service, as long as our own server has no judge.
    case 'full': return 'The code and the samples together are too long for the compiler service, which takes 20 KB.'
    case 'late': return 'The compiler service took all of its 3 seconds before the first test began. Press again.'
    case 'long': return 'The answer is too long: the compiler service has room for about 1,000 letters in all tests together.'
    case 'service': return `The compiler service does not answer right now. ${IN_BROWSER}`
    case 'crash': return `The program crashed.${more}`
    default: return `${text || 'Something went wrong'}${at}`
  }
}
