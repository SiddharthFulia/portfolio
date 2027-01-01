// Browsers and JSON parsers have words of their own for what went wrong. They
// mean nothing to a visitor, so they become a sentence here:
//
//   plain("Upload failed: Unexpected token '<', \"<!DOCTYPE \"... is not valid JSON")
//     → 'Upload failed: The answer could not be read. Try again in a minute.'
//
// Every other text stays as it is. Toasts, notices and job logs pass through
// here by themselves; what a page shows on its own comes from readAnswer().

export const UNREADABLE = 'The answer could not be read. Try again in a minute.'

const PARSERS = [
  // Chrome and Node
  /(?:\b(?:Unexpected|Expected|Unterminated|Bad|No number|Exponent part)\b.*?|"[^"]*" )(?:\b(?:in|after) JSON at position \d+(?: \(line \d+ column \d+\))?|\bJSON input|\bis not valid JSON)/s,
  /JSON\.parse: .*?of the JSON data/s, // Firefox
  /JSON Parse error: .*/s, /^The string did not match the expected pattern\.$/, // Safari
  /\b(?:Expecting|Extra data|Unterminated string|Invalid)\b[^\n]*?\(char \d+\)/, // Python on the server
]

/** Nobody answered. The connection is only named when the browser knows that there is none. */
export const noAnswer = () => (globalThis.navigator?.onLine === false ? 'No answer came back. Check your connection, then try again.' : 'The server did not answer. Try again in a moment.')

const BROWSER = [
  [/(^|: )(?:Failed to fetch|NetworkError when attempting to fetch resource|Load failed|network error)\.?$/, noAnswer],
  [/(^|: )(?:signal timed out|The operation timed out|The operation was aborted due to timeout)\.?$/, () => 'That took too long. Try again in a minute.'],
]

// What request.js and some pages say when the server gave no reason of its own.
const STATUS = {
  401: 'This part is locked for visitors.', 403: 'This part is locked for visitors.', 404: 'It is no longer there.',
  413: 'That file is too large.', 429: 'Too many requests just now. Wait a minute, then try again.',
}

/** Only the words of a parser are replaced, for texts that come from the server. */
export function unparsed(text) {
  if (typeof text !== 'string') return text
  const said = PARSERS.reduce((s, words) => s.replace(words, UNREADABLE), text)
  if (said !== text) console.warn('[not shown to the visitor]', text)
  return said
}

/** For everything that is shown as an error. */
export function plain(text) {
  if (typeof text !== 'string') return text
  const said = BROWSER.reduce((s, [words, sentence]) => s.replace(words, (_, before) => before + sentence()), unparsed(text))
  return said.replace(/\b(?:Request failed:|HTTP|Server returned) (\d{3})$/, (_, status) => STATUS[status] || (/50[234]/.test(status) && noAnswer()) || 'The server did not answer properly. Try again in a minute.')
}

/** res.json() for people: a web page or half an answer fails with a sentence. */
export async function readAnswer(res) {
  try { return await res.json() } catch (err) {
    if (err?.name !== 'SyntaxError') throw err // stopped, or the connection broke
    console.warn('[not shown to the visitor]', res.url, res.status, err.message)
    throw new Error(UNREADABLE, { cause: err })
  }
}
