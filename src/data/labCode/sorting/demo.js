const METHODS = ['bubble', 'selection', 'insertion', 'quick', 'merge']
const Name = (method) => method[0].toUpperCase() + method.slice(1)

export default {
  values: { method: 'bubble' },
  choices: { method: METHODS },
  files: ({ method }) => ({
    javascript: [`javascript/${method}Sort.js`],
    typescript: [`typescript/${method}Sort.ts`],
    python: [`python/${method}_sort.py`],
    java: [`java/${Name(method)}Sort.java`],
    cpp: [`cpp/${method}_sort.cpp`],
  }),
}
