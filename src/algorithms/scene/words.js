// How a value is written in a cell, a variable or a sentence.
export const word = (v) => {
  if (v === null || v === undefined) return ''
  if (v === Infinity) return '∞'
  if (v === -Infinity) return '-∞'
  if (typeof v === 'number') return String(Number.isInteger(v) ? v : +v.toFixed(3))
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (Array.isArray(v)) return `[${v.map((x) => (x === null ? 'null' : word(x))).join(', ')}]`
  if (Array.isArray(v.cells)) return `${word(v.cells)}${v.back === null ? '' : ` back to place ${v.back}`}`
  if (typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k}: ${word(x)}`).join(', ')
  return String(v)
}

// A sentence with a real minus sign, as wide as a plus, wherever the short stroke of the keyboard means one.
export const signs = (text) => text.replace(/ - /g, ' − ').replace(/(^|[\s([{=+·−:,<>])-(?=[\d∞])/g, '$1−')

// The same as an answer: strings keep their quotes, nothing is left blank.
export const spell = (v) => {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'string') return JSON.stringify(v)
  if (Array.isArray(v)) return `[${v.map(spell).join(', ')}]`
  return word(v)
}
